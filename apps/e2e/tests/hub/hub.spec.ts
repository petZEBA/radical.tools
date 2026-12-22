import type { Page } from '@playwright/test'
import { test, expect } from '../../support/fixtures'

// Hub (hub.radical.tools): the catalogue of concern packs and its read-only viewer.
// Expected counts come from the catalogue this build publishes, so adding a
// concept does not break the suite.

interface Concept { id: string; category: string; name: string; concern?: { group: string } }

const CONCEPT = 'concern-authentication'
const CONCEPT_NAME = 'Authentication'

async function catalogue(page: Page): Promise<Concept[]> {
  const res = await page.request.get('hub/index.json')
  expect(res.ok()).toBe(true)
  return res.json()
}

test.beforeEach(async ({ page, baseURL, studio }) => {
  // The Hub reads the catalogue served beside it: this build's out/hub/, as
  // JSON the way the CDN serves it.
  await page.route('**/hub/**', async (route) => {
    const local = new URL(new URL(route.request().url()).pathname.slice(1), baseURL)
    const response = await route.fetch({ url: local.href })
    await route.fulfill({ response, headers: { ...response.headers(), 'content-type': 'application/json' } })
  })
  await studio.freezeTime()
})

test('landing page', async ({ page, studio }) => {
  const all = await catalogue(page)
  await page.goto('/')
  await studio.until(page.getByRole('button', { name: 'Browse the catalogue' }))
  // One tile per group, with its number of packs.
  for (const [label, group] of [['Code & Delivery', 'delivery'], ['Security', 'security'], ['API & Interface', 'interface']]) {
    const count = all.filter((c) => c.concern?.group === group).length
    expect(count).toBeGreaterThan(0)
    await expect(page.getByRole('button', { name: new RegExp(`^${label}\\s*${count}\\b`) })).toBeVisible()
  }
  await studio.settle()
  await expect(page).toHaveScreenshot('landing.png')
})

test('browse a category and search', async ({ page, studio }) => {
  const all = await catalogue(page)
  const packs = all.filter((c) => c.concern?.group === 'data')
  await page.goto('/')
  await studio.until(page.getByRole('button', { name: /^Data\s*\d/ }))
  await page.getByRole('button', { name: /^Data\s*\d/ }).click()
  await studio.until(page.getByText(`${packs.length} of ${all.length}`))
  await expect(page).toHaveURL(/#\/cat\/data/)
  for (const c of packs) await expect(page.getByText(c.name, { exact: true })).toBeVisible()
  await expect(page.getByText('Authentication', { exact: true })).toHaveCount(0)
  await studio.settle()
  await expect(page).toHaveScreenshot('category-data.png')

  await page.getByPlaceholder('Search packs…').fill('backup')
  await studio.advance(500)
  await expect(page.getByText('Backup and recovery', { exact: true })).toBeVisible()
  await expect(page.getByText('Personal data', { exact: true })).toHaveCount(0)
  // A word its texts do not use.
  await page.getByPlaceholder('Search packs…').fill('GDPR')
  await studio.advance(500)
  await expect(page.locator('.hub-card-name')).toHaveText(['Personal data'])
})

test('open a concept from the catalogue', async ({ page, studio }) => {
  await page.goto('/#/browse')
  await studio.until(page.getByText(CONCEPT_NAME, { exact: true }))
  await page.getByText(CONCEPT_NAME, { exact: true }).click()
  // A concern pack opens on its wiki page.
  await expect(page).toHaveURL(new RegExp(`#/c/${CONCEPT}`))
  await expect(page.getByText('Closed by default').first()).toBeVisible()
})

for (const view of ['canvas', 'wiki', 'table'] as const) {
  test(`concept ${view} view`, async ({ page, studio }) => {
    const concept = await (await page.request.get(`hub/concern/${CONCEPT}.radical`)).json()
    await page.goto(`/#/c/${CONCEPT}/v/${view}`)
    await studio.until(page.getByText(concept.hub.name, { exact: true }))
    // A concern pack opens on its default answers: as many elements as the
    // Answers panel counts.
    const count = page.locator('.hub-answers-count')
    await expect(count).toHaveText(new RegExp(`^\\d+ of ${concept.nodes.length} elements$`))
    const shown = Number((await count.innerText()).split(' ')[0])
    expect(shown).toBeLessThanOrEqual(concept.nodes.length)
    if (view === 'canvas') {
      await studio.until(studio.nodes)
      await expect(studio.nodes).toHaveCount(shown)
    }
    if (view === 'table') await expect(page.locator('tbody tr')).toHaveCount(shown)
    await studio.settle()
    await expect(page).toHaveScreenshot(`concept-${view}.png`)
  })
}

test('a concern pack shows its group', async ({ page, studio }) => {
  const pack = await (await page.request.get(`hub/concern/${CONCEPT}.radical`)).json()
  await page.goto(`/#/c/${CONCEPT}/v/wiki`)
  await studio.until(page.getByText(pack.hub.name, { exact: true }).first())
  await expect(page.locator('.hub-toolbar-cat')).toHaveText(/Security/)
})

test('the answers panel previews what an answer brings in', async ({ page, studio }) => {
  // Kept apart: a third rule only where several customers share the system.
  const id = 'concern-authorization'
  const pack = await (await page.request.get(`hub/concern/${id}.radical`)).json()
  await page.goto(`/#/c/${id}/v/canvas`)
  const panel = page.getByRole('complementary', { name: 'Answers' })
  await studio.until(panel)
  await studio.until(studio.nodes)
  // Opens on the defaults: one organisation, no rule that keeps several apart.
  const node = (label: string) => studio.nodes.filter({ hasText: label })
  await expect(node('No rule, no access')).toHaveCount(1)
  await expect(node('Customers are kept apart')).toHaveCount(0)
  const count = panel.locator('.hub-answers-count')
  await expect(count).toHaveText(new RegExp(`^\\d+ of ${pack.nodes.length} elements$`))
  const before = await count.innerText()
  // Each other option says what it would change.
  const option = panel.locator('label', { hasText: 'their own organisation' })
  await expect(option.locator('.hub-answers-delta')).toHaveText(/\+\d+/)

  await option.getByRole('radio').check()
  await expect(node('Customers are kept apart')).toHaveCount(1)
  await expect(count).not.toHaveText(before)
  await expect(panel.locator('.hub-answers-last')).toHaveText(/^Last answer: \+\d+/)
  // The elements the answer added are lit, for a moment.
  await expect(node('Customers are kept apart').getByText('NEW', { exact: true })).toBeVisible()
  await studio.advance(5000)
  await expect(studio.nodes.getByText('NEW', { exact: true })).toHaveCount(0)

  // All shows every variant again.
  await panel.getByRole('button', { name: 'All', exact: true }).click()
  await expect(count).toHaveText(`All ${pack.nodes.length} elements, every variant`)
  await expect(studio.nodes).toHaveCount(pack.nodes.length)
})

test('a question that asks for a number is answered by typing it, and an empty field is the default again (Answer changes the preview)', async ({ page, studio }) => {
  await page.goto('/#/c/concern-dependencies/v/wiki')
  const field = page.getByRole('complementary', { name: 'Answers' }).getByRole('spinbutton', { name: 'Within how many days is a fixed vulnerability patched?' })
  await studio.until(field)
  await expect(field).toHaveValue('14')
  const wiki = page.locator('.wiki-page')
  await expect(wiki).toContainText('is replaced within 14 days of the fix')
  await field.fill('30')
  await field.press('Enter')
  await expect(wiki).toContainText('is replaced within 30 days of the fix')
  await field.fill('')
  await field.blur()
  await expect(field).toHaveValue('14')
  await expect(wiki).toContainText('is replaced within 14 days of the fix')
})

test('the technology stack is an empty place: proposed until it is typed, accepted then (Stack typed on the Hub)', async ({ page, studio }) => {
  await page.goto('/#/c/concern-technology-stack/v/wiki')
  const answers = page.getByRole('complementary', { name: 'Answers' })
  const fields = answers.getByRole('textbox')
  await studio.until(fields.first())
  await expect(fields).toHaveCount(7)
  for (const field of await fields.all()) await expect(field).toHaveValue('')
  const wiki = page.locator('.wiki-page')
  await expect(wiki).toContainText('Frontend: not chosen yet')
  await expect(wiki.getByText('proposed').first()).toBeVisible()
  const type = async (name: RegExp, text: string) => {
    await answers.getByRole('textbox', { name }).fill(text)
    await answers.getByRole('textbox', { name }).press('Enter')
  }
  await type(/^What is the frontend built with\?/, 'none')
  await type(/^What is the backend built with\?/, 'Our runtime 1.0')
  await type(/^Where is the data kept\?/, 'our database')
  await type(/^How do the parts talk to each other\?/, 'our API')
  await type(/^What does it run on\?/, 'our host')
  await expect(wiki).toContainText('Backend: Our runtime 1.0')
  // Every part, but no reason yet.
  await expect(wiki.getByText('proposed').first()).toBeVisible()
  await type(/^Why this stack\?/, 'the team knows it')
  await expect(wiki).toContainText('The reason: the team knows it.')
  await expect(wiki.getByText('accepted').first()).toBeVisible()
})

test('a pack lists what it rests on beside it, as links that open in a new tab (Pack names its sources)', async ({ page, studio }) => {
  await page.goto('/#/c/concern-accessibility/v/wiki')
  const sources = page.getByRole('region', { name: 'Sources' })
  await studio.until(sources)
  for (const [name, href] of [['WCAG 2.2', 'https://www.w3.org/TR/WCAG22/'], [/^European Accessibility Act/, 'https://eur-lex.europa.eu/eli/dir/2019/882/oj']] as const) {
    const link = sources.getByRole('link', { name })
    await expect(link).toHaveAttribute('href', href)
    await expect(link).toHaveAttribute('target', '_blank')
  }
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('an open pack fits the screen in every view and can be closed (Pack opened on a phone)', async ({ page, studio }) => {
    const dialog = page.getByRole('dialog', { name: 'Usability' })
    for (const view of ['canvas', 'table', 'wiki'] as const) {
      await page.goto('/#/browse')
      await page.goto(`/#/c/concern-usability/v/${view}`)
      await studio.until(dialog.getByRole('button', { name: 'Close' }))
      for (const name of ['Canvas', 'Wiki', 'Table', 'Close', 'Add to Studio']) {
        const box = (await dialog.getByRole('button', { name, exact: true }).boundingBox())!
        expect(box.x, `${view}: ${name}`).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width, `${view}: ${name}`).toBeLessThanOrEqual(390)
      }
    }
    // The text has the screen's width, not a strip beside the page list.
    const text = (await page.locator('.wiki-page').getByText(/^People reach their goal without training/).boundingBox())!
    expect(text.width).toBeGreaterThan(300)
    expect(text.x + text.width).toBeLessThanOrEqual(390)
    await dialog.getByRole('button', { name: 'Close' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(page.getByPlaceholder('Search packs…')).toBeVisible()
  })
})

test('a concept link followed inside the Hub opens that concept', async ({ page, studio }) => {
  // The address was written back to the catalogue's while the concept was
  // still loading, and the link opened nothing.
  await page.goto('/#/browse')
  await studio.until(page.getByPlaceholder('Search packs…'))
  await page.goto(`/#/c/${CONCEPT}/v/canvas`)
  await studio.until(studio.nodes)
  await expect(page).toHaveURL(new RegExp(`#/c/${CONCEPT}`))
})

test('an unknown concept link falls back to the catalogue', async ({ page, studio }) => {
  await page.goto('/#/c/no-such-concept')
  await studio.until(page.getByPlaceholder('Search packs…'))
  await expect(studio.nodes).toHaveCount(0)
})
