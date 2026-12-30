import * as fs from 'fs'
import * as path from 'path'
import { defineConfig } from 'cypress'
import { addCucumberPreprocessorPlugin } from '@badeball/cypress-cucumber-preprocessor'
import { createEsbuildPlugin } from '@badeball/cypress-cucumber-preprocessor/esbuild'
// eslint-disable-next-line @typescript-eslint/no-var-requires
const createBundler = require('@bahmutov/cypress-esbuild-preprocessor')
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { beforeRunHook, afterRunHook } = require('cypress-mochawesome-reporter/lib')

interface MochawesomeTest {
  context?: string | Array<Record<string, unknown>> | Record<string, unknown>
}

interface MochawesomeSuite {
  tests?: MochawesomeTest[]
  suites?: MochawesomeSuite[]
}

interface MochawesomeResult {
  tests?: MochawesomeTest[]
  suites?: MochawesomeSuite[]
}

interface MochawesomeReportFile {
  results?: MochawesomeResult[]
}

function normalizeVideoContextPaths(
  jsonDir: string,
  videosFolder: string,
  results?: CypressCommandLine.CypressRunResult | CypressCommandLine.CypressFailedRunResult
) {
  if (!fs.existsSync(jsonDir)) return

  const videoPathBySpec = new Map<string, string>()
  if (results && 'runs' in results) {
    for (const run of results.runs) {
      if (run.video && run.spec?.relative) {
        const relVideo = path.relative(videosFolder, run.video).replace(/\.mp4$/i, '')
        videoPathBySpec.set(run.spec.relative, relVideo.split(path.sep).join('/'))
      }
    }
  }

  const mapValue = (rawValue: string): string => {
    const mapped = videoPathBySpec.get(rawValue)
    if (mapped) return mapped
    return rawValue.replace(/^cypress\/e2e\//, '')
  }

  const updateTests = (tests: MochawesomeTest[] = []) => {
    for (const test of tests) {
      if (!test.context) continue
      const parsed = typeof test.context === 'string' ? JSON.parse(test.context) : test.context
      const list = Array.isArray(parsed) ? parsed : [parsed]
      let changed = false
      for (const entry of list) {
        if (
          entry &&
          typeof entry === 'object' &&
          typeof entry.title === 'string' &&
          entry.title.startsWith('cypress-mochawesome-reporter-videos-') &&
          typeof entry.value === 'string'
        ) {
          const next = mapValue(entry.value)
          if (next !== entry.value) {
            entry.value = next
            changed = true
          }
        }
      }
      if (changed) {
        test.context = JSON.stringify(list)
      }
    }
  }

  const updateSuites = (suites: MochawesomeSuite[] = []) => {
    for (const suite of suites) {
      updateTests(suite.tests)
      updateSuites(suite.suites)
    }
  }

  for (const file of fs.readdirSync(jsonDir)) {
    if (!file.endsWith('.json')) continue
    const fullPath = path.join(jsonDir, file)
    const data = JSON.parse(fs.readFileSync(fullPath, 'utf8')) as MochawesomeReportFile
    for (const result of data.results || []) {
      updateSuites(result.suites)
      updateTests(result.tests)
    }
    fs.writeFileSync(fullPath, JSON.stringify(data), 'utf8')
  }
}

export default defineConfig({
  viewportWidth: 1280,
  viewportHeight: 720,

  video: true,
  videosFolder: 'cypress/videos',
  videoCompression: 32,

  reporter: 'cypress-mochawesome-reporter',
  reporterOptions: {
    reportDir: 'reports/html',
    charts: true,
    reportPageTitle: 'Cypress Test Report',
    embeddedScreenshots: true,
    inlineAssets: true,
    screenshotsFolder: 'cypress/screenshots'
  },

  e2e: {
    specPattern: 'cypress/e2e/**/*.feature',
    baseUrl: 'http://localhost:4173',
    async setupNodeEvents(on, config) {
      await addCucumberPreprocessorPlugin(on, config)
      on(
        'file:preprocessor',
        createBundler({
          plugins: [createEsbuildPlugin(config)]
        })
      )

      const reportDir = path.resolve(
        config.projectRoot,
        String(config.reporterOptions?.reportDir || 'reports/html')
      )
      const jsonDir = path.join(reportDir, '.jsons')
      const videosFolder = path.resolve(config.projectRoot, config.videosFolder || 'cypress/videos')

      on('before:run', async (details) => {
        await beforeRunHook(details)
      })
      on('after:run', async (results) => {
        // cypress-mochawesome-reporter@3.8.4 leaves baseFolder empty in extrapolateBaseFolder
        // (Math.min(0, ...)), so video context keeps the "cypress/e2e/" prefix while Cypress 13
        // writes videos directly under videosFolder. Normalize to match copied reports/html/videos/.
        normalizeVideoContextPaths(jsonDir, videosFolder, results)
        await afterRunHook(results)
      })

      return config
    }
  }
})
