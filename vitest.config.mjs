import { defineConfig } from 'vitest/config'

process.env.TZ = 'Europe/Warsaw'

const suites = {
    unit: ['test/unit/**/*.test.mjs'],
    integration: ['test/integration/**/*.test.mjs'],
}

export default defineConfig(({ mode }) => ({
    test: {
        include: suites[mode] ?? [...suites.unit, ...suites.integration],
        maxWorkers: 1,
        setupFiles: ['test/setup/vitest.mjs'],
        testTimeout: mode === 'e2e' ? 45000 : 25000,
        hookTimeout: 45000,
        coverage: {
            provider: 'v8',
            include: ['**/*.{js,ts,jsx,tsx,cjs,mjs,vue}'],
            exclude: [
                'test/**', '**/node_modules/**', '**/generated/**', 'vitest.config.mjs',
                'dist/**', 'coverage/**', '.nuxt/**', '.output/**', '.git/**', '.data/**', '.cache/**',
            ],
            reportOnFailure: true,
            reporter: ['json', 'text-summary'],
        },
    },
}))
