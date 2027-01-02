import { configDefaults, defineConfig } from 'vitest/config'

// Direct Vitest invocations must not discover copies of suites in release rehearsals.
export default defineConfig({
  test: { exclude: [...configDefaults.exclude, 'tmp/**'] }
})
