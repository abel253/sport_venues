import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

function collectFiles(dir: string, exts: string[]): string[] {
  if (!existsSync(dir)) return []
  const results: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    const stat = statSync(full)
    if (stat.isDirectory()) {
      results.push(...collectFiles(full, exts))
    } else if (exts.some((ext) => full.endsWith(ext))) {
      results.push(full)
    }
  }
  return results
}

test('Domain layer has zero dependencies on Vue, Nuxt, Pinia, Infrastructure, or browser globals', () => {
  const files = collectFiles('app/domain', ['.ts'])
  assert.ok(files.length > 0, 'Expected domain files to exist')

  const forbidden = [
    /from\s+['"]vue['"]/,
    /from\s+['"]nuxt['"]/,
    /from\s+['"]pinia['"]/,
    /from\s+['"]axios['"]/,
    /infrastructure\//,
    /\blocalStorage\b/,
    /\bwindow\b/,
  ]

  for (const file of files) {
    const content = readFileSync(file, 'utf-8')
    for (const pattern of forbidden) {
      assert.equal(
        pattern.test(content),
        false,
        `Domain violation in ${file}: matched ${pattern}`,
      )
    }
  }
})

test('Application layer has zero dependencies on Vue, Nuxt, Pinia, Infrastructure, or browser globals', () => {
  const files = collectFiles('app/application', ['.ts'])
  assert.ok(files.length > 0, 'Expected application files to exist')

  const forbidden = [
    /from\s+['"]vue['"]/,
    /from\s+['"]nuxt['"]/,
    /from\s+['"]pinia['"]/,
    /from\s+['"]axios['"]/,
    /infrastructure\//,
    /\blocalStorage\b/,
    /\bwindow\b/,
  ]

  for (const file of files) {
    const content = readFileSync(file, 'utf-8')
    for (const pattern of forbidden) {
      assert.equal(
        pattern.test(content),
        false,
        `Application violation in ${file}: matched ${pattern}`,
      )
    }
  }
})

test('Presentation layer has zero direct $fetch, $http, $repositories, useNuxtApp, or infrastructure imports', () => {
  const files = [
    ...collectFiles('app/pages', ['.vue', '.ts']),
    ...collectFiles('app/components', ['.vue', '.ts']),
    ...collectFiles('app/composables', ['.ts']),
  ]
  assert.ok(files.length > 0, 'Expected presentation files to exist')

  const forbidden = [
    /\$fetch\(/,
    /\$http\b/,
    /\$repositories\b/,
    /\buseNuxtApp\(/,
    /from\s+['"]axios['"]/,
    /~\/infrastructure/,
    /~\/services/,
  ]

  for (const file of files) {
    const content = readFileSync(file, 'utf-8')
    for (const pattern of forbidden) {
      assert.equal(
        pattern.test(content),
        false,
        `Presentation boundary violation in ${file}: matched ${pattern}`,
      )
    }
  }
})

test('Legacy app/services directory has been retired', () => {
  const legacyFiles = collectFiles('app/services', ['.ts', '.js'])
  assert.equal(legacyFiles.length, 0, `Expected no legacy service files, found: ${legacyFiles.join(', ')}`)
})
