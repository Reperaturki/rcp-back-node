import { afterEach, expect, vi } from 'vitest'

const path = expect.getState().testPath.replaceAll('\\', '/')
if (path.includes('/test/integration/') && (
    process.env.TEST_ISOLATED !== '1' || process.env.TEST_DB !== '1' ||
    process.env.DATABASE_URL !== 'postgresql://tester@127.0.0.1:5432/wed' ||
    process.env.REDIS_URL !== 'redis://127.0.0.1:6379'
)) {
    throw Error('Integration tests require a disposable container. See test/README.md.')
}
process.env.DOTENV_CONFIG_PATH = 'test/no-env'

afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
})
