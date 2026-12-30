import { test, expect, vi, beforeAll, afterAll } from 'vitest'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { hashPassword } from '../../src/utils/passwordUtils'
import { prisma } from '../../src/config/database'
import { redisClient } from '../../src/config/redis'
import { LeaveTypes } from '../../src/constants/leaveTypes'
import { LeaveStatuses } from '../../src/constants/leaveStatus'
import createApp from '../../src/app'

// Vitest instruments TS. The stock loader uses require(dist/*), so mount the same TS routers here.
// The separate pair and browser suites exercise the built application with its own loader.
vi.mock('../../src/utils/loadRoutes', async () => {
    const { toKebabCase } = await import('../../src/utils/stringUtils')
    return { default: async app => {
        const routes = import.meta.glob('../../src/modules/*/routes.ts')
        for (const [file, load] of Object.entries(routes)) {
            const router = (await load()).default
            if (router?.stack?.length) app.use('/' + toKebabCase(file.split('/').at(-2)), router)
        }
    } }
})
const sendEmail = vi.hoisted(() => vi.fn())
vi.mock('../../src/modules/notification/services/EmailService', () => ({ EmailService: { sendEmail } }))
vi.mock('node-statsd', () => ({ StatsD: class { socket = { on() {} }; timing() {} } }))
const tag = 'api' + Date.now().toString(36)
const password = 'Test!' + tag + 'A1'
const people = {}
let admin, requester, viewer, guest, server, url, department, job, entry, exit, seq = 0
function client() {
    let cookie
    return async (path, status = 200, body, method = body ? 'POST' : 'GET') => {
        const headers = { 'content-type': 'application/json' }
        if (cookie) headers.cookie = cookie
        const res = await fetch(url + path, { method, headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(90000) })
        if (res.headers.get('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0]
        expect(res.status, method + ' ' + path.split('?')[0]).toBe(status)
        if (status === 204) return
        if (res.headers.get('content-disposition')) return Buffer.from(await res.arrayBuffer())
        if (res.headers.get('content-type')?.includes('application/json')) return res.json()
        return res.text()
    }
}
const login = async (role, pass = password) => {
    const call = client()
    const { user } = await call('/auth/login', 200, { email: people[role].email, password: pass })
    expect(user.id).toBe(people[role].id)
    return call
}
beforeAll(async () => {
    await redisClient.connect()
    server = createServer(await createApp())
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    url = 'http://127.0.0.1:' + server.address().port
    for (const name of ['admin', 'leavesRequester', 'leavesViewer', 'user']) {
        const role = await prisma.role.upsert({ where: { name }, update: {}, create: { name } })
        const username = name + tag
        people[name] = await prisma.user.create({ data: {
            roleId: role.id, email: username + '@example.invalid', username,
            isActive: true, passwords: { create: await hashPassword(password) },
        } })
    }
    admin = await login('admin')
    requester = await login('leavesRequester')
    viewer = await login('leavesViewer')
    guest = client()
    department = await prisma.department.create({ data: { name: tag } })
    job = await prisma.employmentType.create({ data: { name: tag, workingHours: 8, breakTimeMinutes: 15 } })
    const reader = type => prisma.cardReader.create({ data: {
        type, name: tag + type, departmentId: department.id,
    } })
    entry = await reader('ENTRY')
    exit = await reader('EXIT')
})
afterAll(async () => {
    server?.closeAllConnections()
    server?.close()
    if (redisClient.isOpen) await redisClient.quit()
    await prisma.$disconnect()
})
const workerData = () => ({ firstName: 'Ada', middleName: null, lastName: tag + ++seq, departmentId: department.id })
const worker = async () => {
    const person = await admin('/employee', 201, workerData())
    const employeeId = person.id
    const cardKey = tag + seq
    await admin('/employment/assign-employment', 201, { employeeId, employmentTypeId: job.id, startDate: '2026-01-01', endDate: null })
    const card = await admin('/card/assign', 201, { employeeId, cardKey })
    const read = (reader, time) => admin('/attendance/read', 201, { readerId: reader.id, cardKey, dateTimeRead: Date.parse('2026-02-11T' + time + ':00Z') })
    return { employeeId, cardKey, card, read }
}
test('I-DB: expire session on logout and do not expose private profile to a guest', async () => {
    const own = await login('admin')
    const me = await own('/user/me')
    expect(me.id).toBe(people.admin.id)
    expect(me).not.toHaveProperty('passwords')
    await own('/auth/logout', 200, {})
    await own('/user/me', 401)
    await guest('/employee', 401)
    await guest('/not-a-route', 404)
})
test('I-DB: read-only leave viewer cannot create staff, approve requests or apply bulk edits', async () => {
    await viewer('/leave/for-month/2026/2')
    await viewer('/employee', 403, workerData())
    await viewer('/leave/' + department.id, 403, {}, 'PATCH')
    await viewer('/attendance/bulk-fill', 403, {})
    await guest('/attendance/empty-days?from=2026-01-01&to=2026-01-02', 401)
})
test('I-DB: roles, profile rename and employee validation', async () => {
    const own = await login('admin')
    await own('/role')
    await own('/user?role=leavesRequester')
    await own('/user/me/update', 200, { username: 'admin2' + tag }, 'PUT')
    expect((await own('/user/me')).username).toBe('admin2' + tag)
    await admin('/employee', 422, { ...workerData(), firstName: '' })
    await admin('/employee/invalid', 422)
})
test('I-DB: invitation is unique, rotation invalidates old link and acceptance creates one active account', async () => {
    const input = { email: tag + 'accepted@example.invalid', roleId: people.user.roleId }
    const created = await admin('/auth/invite', 200, input)
    await admin('/auth/invite', 409, input)
    const { id } = await prisma.invite.findFirst({ where: { email: input.email } })
    await admin('/auth/invite/list')
    await admin('/auth/invite/' + id)
    const resent = await admin('/auth/invite/resend', 200, { id })
    expect(Boolean(resent.token && created.token !== resent.token)).toBe(true)
    const accept = (token, status) => guest('/auth/invite/accept', status, { token, username: tag + 'accepted', password, rePassword: password })
    await accept(created.token, 400)
    await accept(resent.token, 200)
    await accept(resent.token, 403)
    expect(await prisma.user.count({ where: { email: input.email, isActive: true } })).toBe(1)
    expect(sendEmail).toHaveBeenCalled()
})
test('I-DB: admin can withdraw an unused invitation', async () => {
    const email = tag + 'cancel@example.invalid'
    await admin('/auth/invite', 200, { email, roleId: people.user.roleId })
    const { id } = await prisma.invite.findFirst({ where: { email } })
    await admin('/auth/invite/remove', 204, { id }, 'DELETE')
    await admin('/auth/invite/' + id, 404)
})
test('I-DB: change password checks confirmation, history and login with new value', async () => {
    const own = await login('user')
    const next = password + '2'
    const change = (newPassword, oldPassword, reOldPassword, status) => own('/auth/change-password', status, { newPassword, oldPassword, reOldPassword })
    await change(next, password, next, 422)
    await change(password, password, password, 400)
    await change(next, password, password, 200)
    await login('user', next)
    await guest('/auth/login', 401, { email: people.user.email, password })
})
test('I-DB: reset cooldown and single-use link with mail delivery stubbed', async () => {
    const email = people.leavesViewer.email
    sendEmail.mockClear()
    await guest('/auth/request-password-reset', 200, { email })
    await guest('/auth/request-password-reset', 429, { email })
    const link = sendEmail.mock.calls[0][3].resetLink
    const token = new URL(link, 'http://127.0.0.1').searchParams.get('token')
    const next = password + '3'
    const payload = { token, newPassword: next, reNewPassword: next }
    await guest('/auth/reset-password', 200, payload)
    await guest('/auth/reset-password', 400, payload)
    await login('leavesViewer', next)
})
test('I-DB: assign department owner, remove ownership, rename and retire unit', async () => {
    const data = { name: tag + 'dept', userId: people.leavesRequester.id }
    const row = await admin('/department', 201, data)
    const path = '/department/' + row.id
    expect((await admin(path)).name).toBe(data.name)
    await admin(path, 200, { name: tag + 'other', userId: null }, 'PATCH')
    expect((await admin('/department')).departments.some(d => d.name === tag + 'other')).toBe(true)
    await admin(path, 200, undefined, 'DELETE')
    await admin(path, 404)
})
test('I-DB: employee CRUD, scoped department list and pagination', async () => {
    const data = workerData()
    const { id } = await admin('/employee', 201, data)
    const path = '/employee/' + id
    await admin(path, 200, { ...data, firstName: 'Anna' }, 'PATCH')
    expect((await admin(path)).firstName).toBe('Anna')
    const inDep = await admin('/employee/by-department/' + department.id)
    expect(inDep.employees.some(p => p.id === id)).toBe(true)
    expect((await admin('/employee?limit=50&offset=0')).employees.length).toBeLessThanOrEqual(50)
    await admin(path, 204, undefined, 'DELETE')
    await admin(path, 404)
})
test('I-DB: create, edit, list and retire a reader with one active department', async () => {
    const other = await prisma.department.create({ data: { name: tag + 'other' } })
    const data = { name: tag + 'reader', type: 'BOTH', readerIp: '127.0.0.1', departmentId: department.id }
    await admin('/card-reader/create', 422, { ...data, readerIp: 'bad' })
    for (const departmentId of [undefined, null, [department.id], job.id]) {
        await admin('/card-reader/create', 422, { ...data, departmentId })
    }
    const reader = await admin('/card-reader/create', 201, data)
    expect(reader.department.id).toBe(department.id)
    const path = '/card-reader/' + reader.id
    await admin(path, 422, { ...data, departmentId: null }, 'PATCH')
    const updated = await admin(path, 200, { ...data, name: tag + 'updated', type: 'EXIT', departmentId: other.id }, 'PATCH')
    const assigned = { id: other.id, name: other.name }
    expect(updated.department).toEqual(assigned)
    expect(await admin(path)).toMatchObject({ type: 'EXIT', department: assigned })
    expect((await admin('/card-reader/list')).readers.find(r => r.id === reader.id).department).toEqual(assigned)
    await admin('/department/' + other.id, 409, undefined, 'DELETE')
    await admin(path, 200, undefined, 'DELETE')
    await admin(path, 404)
    await admin('/department/' + other.id, 200, undefined, 'DELETE')
    await admin('/card-reader/create', 422, { ...data, departmentId: other.id })
})
test('I-DB: one travel time per pair, admin only, validate changes before saving', async () => {
    const path = '/department/travel-times'
    const other = await prisma.department.create({ data: { name: tag + 'route' } })
    const pair = { departmentAId: department.id, departmentBId: other.id, minutes: 15 }
    const reverse = { departmentAId: other.id, departmentBId: department.id, minutes: 0 }
    const patch = (travelTimes, status = 204) => admin(path, status, { travelTimes }, 'PATCH')
    const times = async () => (await admin(path)).travelTimes.filter(t =>
        t.departmentAId === other.id || t.departmentBId === other.id)
    await viewer(path, 403)
    await viewer(path, 403, { travelTimes: [pair] }, 'PATCH')
    await patch([pair])
    expect((await times()).map(t => t.minutes)).toEqual([15])
    await patch([reverse])
    expect((await times()).map(t => t.minutes)).toEqual([0])
    await patch([pair, reverse], 422)
    await patch([{ ...pair, departmentBId: department.id }], 422)
    await patch([{ ...pair, minutes: -1 }], 422)
    await patch([{ ...pair, minutes: 1.5 }], 422)
    await patch([pair, { ...pair, departmentBId: job.id }], 422)
    expect((await times()).map(t => t.minutes)).toEqual([0])
    await patch([{ ...pair, minutes: null }])
    expect(await times()).toEqual([])
    await admin('/department/' + other.id, 200, undefined, 'DELETE')
    await patch([pair], 422)
})
test('I-DB: employment type CRUD, assignment, schedule and card revocation', async () => {
    const kind = await admin('/employment/employment-type', 201, { name: tag + 'type', workingHours: 4, breakTimeMinutes: 5 })
    expect((await admin('/employment/employment-types/' + kind.id)).workingHours).toBe(4)
    await admin('/employment/employment-types')
    await admin('/employment/employment-type/' + kind.id, 200, undefined, 'DELETE')
    const { employeeId, card } = await worker()
    await admin('/employment/employee-employment/' + employeeId)
    await admin('/employment/preferred-working-hours', 201, { employeeId, startTime: '07:00', startDate: '2026-01-01', endDate: null })
    expect((await admin('/employment/preferred-working-hours/' + employeeId)).startTime).toBe('07:00')
    expect((await admin('/card/employee/' + employeeId)).count).toBe(1)
    await admin('/card')
    await admin('/card/' + card.id)
    await admin('/card/' + card.id, 200, undefined, 'DELETE')
    await admin('/card/' + card.id, 404)
})
async function deviceRead(readerId, cardKey, time) {
    const response = await fetch(url + '/attendance/read', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-reader-id': readerId },
        body: JSON.stringify({ readerId, cardKey, dateTimeRead: Date.parse(time) }),
    })
    return { status: response.status, body: await response.json() }
}
const setTravelTime = (other, minutes) => admin('/department/travel-times', 204, {
    travelTimes: [{ departmentAId: other.id, departmentBId: department.id, minutes }],
}, 'PATCH')
test('I-DB: each outside scan deducts the travel time configured at registration', async () => {
    const { employeeId, cardKey, read } = await worker()
    const other = await prisma.department.create({ data: { name: tag + 'remote' } })
    const remote = type => admin('/card-reader/create', 201, {
        name: tag + 'remote' + type, type, departmentId: other.id,
    })
    const entrance = await remote('ENTRY')
    const outsideExit = await remote('EXIT')
    await setTravelTime(other, 15)
    const start = '2026-02-11T05:00:00.000Z'
    const first = await deviceRead(entrance.id, cardKey, start)
    expect(first).toMatchObject({ status: 201, body: {
        outsideDepartment: true, travelMinutes: 15, timestamp: start, adjustedTimestamp: '2026-02-11T05:15:00.000Z',
    } })
    const last = await deviceRead(outsideExit.id, cardKey, '2026-02-11T13:00:00Z')
    expect(last).toMatchObject({ status: 201, body: {
        outsideDepartment: true, travelMinutes: 15, adjustedTimestamp: '2026-02-11T12:45:00.000Z',
    } })
    await setTravelTime(other, 20)
    const retry = await deviceRead(entrance.id, cardKey, start)
    expect(retry.body).toMatchObject({ id: first.body.id, travelMinutes: 15 })
    expect(await prisma.attendance.count({ where: { employeeId } })).toBe(2)
    const day = await admin('/attendance/work-hours/' + employeeId + '/2026-02-11')
    expect(day).toMatchObject({
        entry: '06:15', exit: '13:45', hoursWorked: 7, minutesWorked: 30, travelMinutes: 30, missingMinutes: 30,
    })
    const report = await admin('/attendance/monthly-report/' + employeeId + '/2026/02')
    expect(report.reportData.find(row => row.date === '11.02.2026')).toMatchObject({
        startTime: '06:15', endTime: '13:45', workedHours: 7, workedMinutes: 30, travelMinutes: 30,
    })
    const third = await deviceRead(entrance.id, cardKey, '2026-02-12T05:00:00Z')
    expect(third).toMatchObject({ status: 201, body: { travelMinutes: 20 } })
    const home = await deviceRead(exit.id, cardKey, '2026-02-12T13:00:00Z')
    expect(home.body).toMatchObject({ outsideDepartment: false, travelMinutes: null })
    expect(await read(entrance, '15:00')).toMatchObject({ outsideDepartment: false, travelMinutes: null })
})
test('I-DB: missing route, simultaneous retries and explicit zero travel time', async () => {
    const { employeeId, cardKey } = await worker()
    const other = await prisma.department.create({ data: { name: tag + 'visitor' } })
    await prisma.employee.update({ where: { id: employeeId }, data: { departmentId: other.id } })
    const start = '2026-06-01T07:00:00.000Z'
    const scan = () => deviceRead(entry.id, cardKey, start)
    const [first, retry] = await Promise.all([scan(), scan()])
    expect(first).toMatchObject({ status: 201, body: {
        outsideDepartment: true, travelMinutes: null, adjustedTimestamp: start,
    } })
    expect(retry).toMatchObject({ status: 201, body: { id: first.body.id } })
    expect(await prisma.attendance.count({ where: { employeeId } })).toBe(1)
    await setTravelTime(other, 0)
    expect((await scan()).body.travelMinutes).toBeNull()
    const last = await deviceRead(exit.id, cardKey, '2026-06-01T15:00:00Z')
    expect(last).toMatchObject({ status: 201, body: { outsideDepartment: true, travelMinutes: 0 } })
})
test('I-DB: clock readings, monthly totals, exports and annulment agree', async () => {
    const { employeeId: id, read } = await worker()
    await read(entry, '06:00')
    const end = await read(exit, '14:00')
    const a = '/attendance/'
    const suffix = id + '/2026/02'
    expect((await admin(a + id)).count).toBe(2)
    expect((await admin(a + 'monthly/' + suffix)).count).toBe(2)
    await admin(a + 'daily?date=2026-02-11')
    await admin(a + 'unregistered')
    await admin(a + 'daily-norm/' + id + '/2026-02-11')
    await admin(a + 'monthly-norm/' + suffix)
    expect((await admin(a + 'work-hours/' + id + '/2026-02-11')).hoursWorked).toBe(8)
    const report = a + 'monthly-report/'
    expect((await admin(report + suffix)).totalWorkedHours).toBe(8)
    for (const [prefix, contains] of [['csv/', 'Rozpoczęcie pracy'], ['pdf/', '%PDF-'], ['attendance-list/pdf/', '%PDF-'], ['summary/json/', id]]) {
        const data = await admin(report + prefix + suffix)
        expect(data.toString().includes(contains)).toBe(true)
    }
    await admin(a + end.id, 200, undefined, 'DELETE')
    expect((await admin(report + suffix)).totalWorkedHours).toBe(0)
    await admin('/statistics/summary')
    await admin('/statistics/attendance-chart-data')
})
test('I-DB: bulk endpoint reports gaps, validates input and protects stale previews', async () => {
    const { employeeId, read } = await worker()
    const body = { employeeIds: [employeeId], from: '2026-02-11', to: '2026-02-11', extendExit: false }
    await read(entry, '05:30')
    await admin('/attendance/empty-days?from=2026-02-11&to=2026-02-11')
    const url = '/attendance/bulk-fill'
    await admin(url, 422, { ...body, minutes: -1 })
    const preview = await admin(url, 200, body)
    expect(preview.added).toBe(1)
    const confirmed = { ...body, previewId: preview.previewId }
    await admin(url, 200, confirmed)
    await admin(url, 409, confirmed)
})
test('I-DB: leave request, approval, DOCX and XLSX, status edit and rejection', async () => {
    const { employeeId } = await worker()
    const body = { employeeId, startDate: '2026-02-12', endDate: '2026-02-12', type: LeaveTypes.VACATION }
    const item = await requester('/leave/request', 201, body)
    const path = '/leave/' + item.id
    expect((await admin(path)).isApproved).toBe(false)
    await admin('/leave')
    await admin(path, 200, {}, 'PATCH')
    expect((await admin(path)).isApproved).toBe(true)
    const month = await admin('/leave/for-month/2026/2')
    expect(month.leaves.some(x => x.id === item.id)).toBe(true)
    for (const url of ['/leave/request/pdf/' + item.id, '/leave/report/xlsx/2026/02']) {
        const contents = await admin(url)
        expect(contents.subarray(0, 2).toString()).toBe('PK')
    }
    await admin('/leave/admin/' + item.id, 200, { startDate: body.startDate, endDate: body.endDate, newType: body.type, newStatus: LeaveStatuses.APPROVED }, 'PATCH')
    const extra = await admin('/leave', 201, { ...body, startDate: '2026-02-13', endDate: '2026-02-13' })
    expect(extra.isApproved).toBe(true)
    const pending = await requester('/leave/request', 201, { ...body, startDate: '2026-02-16', endDate: '2026-02-16' })
    await admin('/leave/' + pending.id, 200, undefined, 'DELETE')
})
test('I-DB: added holiday appears in its year and can be removed', async () => {
    const holiday = await admin('/holiday/add', 201, { name: tag, date: '2026-05-22', isFixed: false })
    const ids = async () => (await admin('/holiday/2026')).map(item => item.id)
    try {
        expect(await ids()).toContain(holiday.id)
    } finally { await admin('/holiday/' + holiday.id, 204, undefined, 'DELETE') }
    expect(await ids()).not.toContain(holiday.id)
})
test('I-DB: malformed contract hours should never create an employment type', async () => {
    const data = { name: tag + 'negative', workingHours: -1, breakTimeMinutes: -20 }
    try {
        await admin('/employment/employment-type', 422, data)
    } finally {
        const saved = await prisma.employmentType.findFirst({ where: { name: data.name } })
        if (saved) await admin('/employment/employment-type/' + saved.id, 200, undefined, 'DELETE')
        expect.soft(Boolean(saved)).toBe(false)
    }
})
test('I-DB: summary for all employees includes new worker and accounts for actual shift', async () => {
    const { employeeId, read } = await worker()
    await read(entry, '06:00')
    await read(exit, '14:00')
    const body = await admin('/attendance/monthly-report/summary/everyone/json/2026/02')
    const list = JSON.parse(body.toString())
    expect(list.find(x => x.uuid === employeeId)).toMatchObject({ workedHours: 8, workedMinutes: 0 })
}, 60000)
test('I-DB: combined timesheet and attendance PDFs have complete output and include multiple staff pages', async () => {
    const active = await prisma.employee.count({ where: { deletedAt: null } })
    for (const prefix of ['everyone/pdf', 'attendance-list/everyone/pdf']) {
        const doc = await admin('/attendance/monthly-report/' + prefix + '/2026/02')
        expect(doc.subarray(0, 5).toString()).toBe('%PDF-')
        expect(doc.subarray(-10).toString()).toContain('%%EOF')
        const pages = doc.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []
        expect(pages.length).toBeGreaterThanOrEqual(active)
    }
}, 180000)
test('I-DB: invalid report intervals do not start an export or a bulk write', async () => {
    const { employeeId } = await worker()
    const base = '/attendance/'
    for (const suffix of ['monthly/', 'monthly-norm/', 'monthly-report/', 'monthly-report/csv/', 'monthly-report/pdf/', 'monthly-report/attendance-list/pdf/', 'monthly-report/summary/json/'])
        await admin(base + suffix + employeeId + '/2026/13', 422)
    await admin(base + 'empty-days?from=2026-03-01&to=2026-02-01', 422)
    await admin(base + 'daily?date=2026-02-30', 422)
    await admin(base + 'work-hours/' + employeeId + '/2026-02-30', 422)
    await admin(base + 'daily-norm/' + employeeId + '/2026-02-30', 422)
    expect(await prisma.attendance.count({ where: { employeeId } })).toBe(0)
})
test('I-DB: unknown entities, invalid reader address and malformed card events return client errors', async () => {
    const missing = '824cee1a-81ac-4a14-9dae-4df326372782'
    for (const prefix of ['/card-reader/', '/card/', '/department/', '/employee/', '/leave/', '/auth/invite/'])
        await admin(prefix + missing, 404)
    await admin('/attendance/read', 422, { cardKey: 'fixture' })
    await admin('/card-reader/restart', 422, { readerIp: 'invalid' })
    await admin('/card/assign', 404, { cardKey: tag + 'ghost', employeeId: missing })
    await admin('/auth/invite/resend', 404, { id: missing })
    await admin('/auth/invite/remove', 404, { id: missing }, 'DELETE')
})
test('I-DB: working-hours record removal and duplicate retire attempts', async () => {
    const { employeeId } = await worker()
    const path = '/employment/unassign-employment/' + employeeId + '/' + job.id
    await admin(path, 201, undefined, 'DELETE')
    await admin(path, 404, undefined, 'DELETE')
})
test('I-DB: leave editing conflicts with another approved period, rejecting removes it from the monthly balance', async () => {
    const { employeeId } = await worker()
    const add = date => admin('/leave', 201, { employeeId, startDate: date, endDate: date, type: LeaveTypes.VACATION })
    const a = await add('2026-02-05')
    const b = await add('2026-02-06')
    const path = '/leave/admin/' + b.id
    const change = { newStatus: LeaveStatuses.APPROVED, newType: LeaveTypes.VACATION, startDate: '2026-02-05', endDate: '2026-02-06' }
    await admin(path, 409, change, 'PATCH')
    await admin(path, 200, { ...change, startDate: '2026-02-06', newStatus: LeaveStatuses.DISAPPROVED }, 'PATCH')
    expect((await admin('/leave/' + a.id)).isApproved).toBe(true)
    const summary = await admin('/attendance/monthly-report/' + employeeId + '/2026/02')
    expect(summary.totalLeaveHours).toBe(8)
})
test('I-DB: update of a missing reader returns a resource error', async () => {
    await admin('/card-reader/824cee1a-81ac-4a14-9dae-4df326372782', 404, { name: tag, type: 'EXIT', departmentId: department.id }, 'PATCH')
})
