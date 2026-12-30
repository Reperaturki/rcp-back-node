import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import { execFileSync, spawn } from 'node:child_process'

const [mode, ...filters] = process.argv.slice(2)
if (process.env.TEST_ISOLATED !== '1' || process.env.TEST_DB !== '1' ||
    process.env.DATABASE_URL !== 'postgresql://tester@127.0.0.1:5432/wed' ||
    process.env.REDIS_URL !== 'redis://127.0.0.1:6379') {
    throw Error('Run using the isolated test Compose project')
}

for (const key of ['SESSION_SECRET', 'SECRET', 'SMTP_PASSWORD', 'GEOAPIFY_API_KEY']) {
    process.env[key] = randomBytes(32).toString('hex')
}

if (mode !== 'unit') {
    execFileSync('node_modules/.bin/prisma', ['db', 'push', '--schema=prisma/schema.prisma'], { stdio: 'inherit' })
}
if (mode === 'serve') {
    process.env.RUN_ID = String(Date.now()).slice(-9)
    await import('../setup/server.mjs')
} else {
    const args = ['run']
    if (mode === 'coverage') args.push('--coverage')
    if (mode === 'unit' || mode === 'integration') args.push('--mode', mode)
    const child = spawn(process.execPath, ['node_modules/vitest/vitest.mjs', ...args, ...filters], { stdio: 'inherit' })
    const [code] = await once(child, 'close')
    process.exitCode = code ?? 1
}
