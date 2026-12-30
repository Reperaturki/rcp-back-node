import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { writeFile } from 'node:fs/promises'

if (process.env.TEST_ISOLATED !== '1' || process.env.REDIS_URL !== 'redis://127.0.0.1:6379' || process.env.DATABASE_URL !== 'postgresql://tester@127.0.0.1:5432/wed') throw Error('Disposable database required')
if (!/^\d+$/.test(process.env.RUN_ID ?? '')) throw Error('Missing numeric test run ID')
const require = createRequire(import.meta.url)
const { prisma } = require('../../dist/src/config/database.js')
const { redisClient } = require('../../dist/src/config/redis.js')
const { hashPassword } = require('../../dist/src/utils/passwordUtils.js')
const suffix = process.env.RUN_ID
const password = 'Test!' + suffix + 'A1'
const fixture = { password }

const secret = await hashPassword(password)
for (const name of ['admin', 'leavesRequester', 'freeRequester', 'user', 'inactive']) {
  const roleName = name === 'inactive' ? 'user' : name === 'freeRequester' ? 'leavesRequester' : name
  const role = await prisma.role.upsert({ where: { name: roleName }, update: {}, create: { name: roleName } })
  const user = await prisma.user.create({ data: { username: name + suffix, email: name + suffix + '@example.invalid', roleId: role.id, isActive: name !== 'inactive', passwords: { create: secret } } })
  fixture[name] = { email: user.email, id: user.id }
}
fixture.label = 'Lab' + suffix
fixture.department = (await prisma.department.create({ data: { name: 'Lab' + suffix } })).id
await redisClient.connect()
const server = createServer(await require('../../dist/src/app.js').default())
server.listen(4000, '127.0.0.1', async () => {
    await writeFile(process.env.TEST_SESSION_FILE ?? '/tmp/vitest-session.json', JSON.stringify(fixture), { mode: 0o600, flag: 'wx' })
})
