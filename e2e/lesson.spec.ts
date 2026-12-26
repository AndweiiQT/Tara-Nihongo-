import { expect, test, type Page } from '@playwright/test'
import lesson from '../src/content/lesson-01.json' with { type: 'json' }
import kanji from '../src/content/kanji-01.json' with { type: 'json' }

const shot = (p: Page, name: string) => process.env.SHOTS ? p.screenshot({ path: `${process.env.SHOTS}/${name}-${p.viewportSize()!.width}.png` }) : null
/** Nothing may stick out sideways, and the action area must be on screen. */
async function fits(p: Page) {
  const r = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, tall: document.documentElement.scrollHeight - innerHeight,
    small: [...document.querySelectorAll('button,a')].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.height < 43 && !e.closest('.passage,.kanji-card') }).map(e => e.textContent) }))
  expect(r.wide).toBeLessThanOrEqual(0); expect(r.small).toEqual([]); return r
}
const button = (p: Page, name: string | RegExp) => p.getByRole('button', { name, exact: typeof name === 'string' })
const plain = (t: string) => t.replace(/\{(.+?)\|.+?\}/g, '$1')
const noRuby = (l: import('@playwright/test').Locator) => l.evaluateAll(es => es.map(e => { const c = e.cloneNode(true) as HTMLElement; c.querySelectorAll('rt').forEach(r => r.remove()); return c.textContent!.trim() }))
async function quizAnswer(p: Page, wrong: boolean) {
  const all = p.locator('.options button'), texts = await noRuby(all), ask = (await noRuby(p.locator('.them').last()))[0]
  const w = lesson.vocabulary.find(w => ask.startsWith(w.english + 'How') || ask === plain(w.text) + 'What does it mean?')
  if (!w) { await all.first().click(); return }
  const i = texts.findIndex(t => t === plain(w.text) || t === w.english); expect(i, ask).toBeGreaterThanOrEqual(0)
  await all.nth(wrong ? (i + 1) % texts.length : i).click()
}

for (const [width, height] of [[360, 740], [412, 915], [1280, 900]] as const) test(`Lesson 1 from first word to stamp at ${width}x${height}`, async ({ page: p }) => {
  const errors: string[] = []; p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await p.setViewportSize({ width, height }); await p.goto('/#today'); await expect(p.getByRole('heading', { level: 1 })).toContainText('Lesson 1'); await fits(p); await shot(p, '01-today')
  if (width < 800) { await button(p, 'Open menu').click(); await shot(p, '02-menu'); await p.keyboard.press('Escape') }
  await button(p, /Start Lesson 1/).click(); await expect(p.locator('.word-list li')).toHaveCount(40); await shot(p, '03-list'); await fits(p); await button(p, 'Start flashcards').click()
  for (let i = 0; i < 43; i++) { await button(p, 'Show meaning').click(); if (!i) { await shot(p, '04-card'); await fits(p) } await button(p, i < 3 ? 'Not yet' : 'I know it').click() }
  let n = 0
  while (await p.locator('.options').count() || await button(p, 'Next').count()) {
    if (n === 1) await shot(p, '05-quiz'); await quizAnswer(p, n < 2); if (n === 1) await shot(p, '06-quiz-miss')
    { const r = await fits(p); if (width < 860) expect(r.tall).toBeLessThanOrEqual(0) } if (n === 5) { await p.reload(); await expect(p.locator('.options')).toBeVisible() } else await button(p, 'Next').click()
    n++; expect(n).toBeLessThan(120)
  }
  expect(n).toBeGreaterThanOrEqual(42)
  while (await button(p, 'Show the answer').count()) { await button(p, 'Show the answer').click(); await shot(p, '07-recall'); await button(p, 'I said it').click() }
  await shot(p, '08-vocab-done'); await button(p, 'Next: lesson').click()
  await expect(p.locator('.point-list li')).toHaveCount(6); await shot(p, '09-start'); await button(p, 'Start with point 1').click()
  for (let i = 0; i < 6; i++) { await shot(p, `09-point${i + 1}`); await fits(p); await button(p, 'See examples').click(); await expect(p.locator('.examples li').first()).toBeVisible(); await p.locator('.try .options button').first().click(); await expect(p.locator('.try .tara')).toBeVisible(); await fits(p); await shot(p, `09-point${i + 1}-ex`); await button(p, i < 5 ? 'Next point' : 'Kanji').last().click() }
  await expect(p.locator('.reads li')).toHaveCount(3); await p.locator('.kanji-row button').first().click(); await p.locator('.reads button').first().click(); await shot(p, '09-kanji'); await fits(p); await button(p, 'Summary').last().click()
  await shot(p, '10-summary'); await button(p, 'Start the ticket check').click()
  for (let i = 0, wrong = true; await p.locator('.options').count(); i++) {
    const ask = (await noRuby(p.locator('.them').last()))[0], q = lesson.lesson.ticketCheck.find(q => plain(q.prompt) === ask)!, all = p.locator('.options button'), at = (await noRuby(all)).indexOf(plain(q.answer))
    await all.nth(wrong ? (at + 1) % q.options.length : at).click(); if (i === 0) await shot(p, '11-check'); wrong = false; await fits(p); await button(p, 'Next').click(); expect(i).toBeLessThan(12)
  }
  await button(p, 'Next: reading').click(); await shot(p, '12-read'); await button(p, 'I’ve read it').click()
  for (const [i, q] of lesson.reading[0].questions.entries()) {
    await button(p, q.answer ? 'True' : 'False').click(); if (!i) await shot(p, '13-proof')
    const order = lesson.reading[0].paragraphs.flat(); await p.locator('.passage p > button').nth(order.indexOf(q.proof!)).click(); if (!i) await shot(p, '14-proof-found')
    await button(p, i + 1 < lesson.reading[0].questions.length ? 'Next statement' : 'Finish reading').click()
  }
  await button(p, 'Next: listening').click(); await shot(p, '15-clips'); await fits(p); await button(p, 'Start listening').click(); await button(p, 'Play the clip').click()
  for (const [i, q] of lesson.listening[0].questions.entries()) {
    const right = q.kind === 'trueFalse' ? (q.answer ? 'True' : 'False') : plain(q.answer as string), all = p.locator('.options button')
    await all.nth((await noRuby(all)).indexOf(right)).click(); if (!i) await shot(p, '16-listen'); await button(p, i + 1 < lesson.listening[0].questions.length ? 'Next question' : 'Finish this clip').click()
  }
  await button(p, 'Get your stamp').click(); await expect(p.getByRole('img', { name: 'Lesson stamp' })).toBeVisible(); await p.waitForTimeout(400); await shot(p, '17-stamp'); await fits(p)
  for (const h of ['home', 'today', 'route', 'mistakes', 'listening', 'listening-4', 'listening-4-2', 'kanji', 'kanji-set-5', 'kanji-quiz', 'kanji-290', 'kanji-290-write', 'offline']) { await p.goto('/#' + h); await p.waitForTimeout(150); await fits(p); await shot(p, '20-' + h.replace('/', '-')) }
  expect(errors).toEqual([])
})

test('Works offline after one visit and keeps progress', async ({ page: p, context }) => {
  await p.goto('/#today'); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1500); await p.reload()
  await button(p, /Start Lesson 1/).click(); await button(p, 'Start flashcards').click(); await button(p, 'Show meaning').click(); await button(p, 'I know it').click(); await context.setOffline(true); await p.reload()
  await expect(p.getByText('1 of 40 known')).toBeVisible()
  const sound = await p.evaluate(async f => { const a = new Audio(f); return new Promise(r => { a.oncanplaythrough = () => r('ok'); a.onerror = () => r('failed'); a.load() }) }, `/audio/lesson-01/${lesson.vocabulary[3].audio}`); expect(sound).toBe('ok')
  expect(await p.evaluate(() => document.fonts.load('20px "BIZ UDPGothic"').then(f => f.length))).toBeGreaterThan(0)
})

test('Writing a kanji checks each stroke', async ({ page: p }) => {
  await p.setViewportSize({ width: 412, height: 915 }); const k = kanji.kanji[0]; await p.goto('/#kanji-1'); await shot(p, '30-kanji'); await button(p, 'Write it').click()
  const pad = p.locator('.pad'), box = (await pad.boundingBox())!, draw = async (pts: number[][]) => { const at = (q: number[]) => [box.x + q[0] / 109 * box.width, box.y + q[1] / 109 * box.height] as const; await p.mouse.move(...at(pts[0])); await p.mouse.down(); for (const q of pts.slice(1)) await p.mouse.move(...at(q)); await p.mouse.up() }
  await draw([...k.strokes[0].points].reverse()); await expect(p.getByRole('status')).toContainText('other end'); await button(p, 'Trace').click()
  for (const [i, s] of k.strokes.entries()) { await draw(s.points); if (!i) await shot(p, '31-write') }
  await expect(p.getByRole('status')).toContainText('Ayos'); await shot(p, '32-written')
})

test('Keeps the last answer even if the app closes right after a tap', async ({ page: p }) => {
  await p.goto('/#lesson-1-vocabulary'); await button(p, 'Start flashcards').click()
  for (let i = 1; i < 36; i++) { await button(p, 'Show meaning').click(); await button(p, 'I know it').click(); await p.reload(); await expect(p.locator('.count')).toHaveText(`${i} of 40 known`) }
  const saved = await p.evaluate(() => new Promise(r => { const q = indexedDB.open('tara-nihongo'); q.onsuccess = () => { const c = q.result.transaction('events').objectStore('events').count(); c.onsuccess = () => r(c.result) } })); expect(saved).toBe(35)
})

test('Moves between lessons in any order', async ({ page: p }) => {
  for (const [w, h] of [[360, 740], [1280, 800]] as const) {
    await p.setViewportSize({ width: w, height: h }); await p.goto('/#lesson-1-reading'); await fits(p); await expect(p.getByLabel('Previous: Lesson 0')).toHaveCount(0)
    await p.getByRole('link', { name: 'Next: Lesson 2' }).click(); await expect(p.getByRole('heading', { level: 1 })).toContainText('Lesson 2:'); await fits(p); await shot(p, '50-lesson2')
    await p.getByLabel('Choose a lesson').selectOption('37'); await expect(p.getByRole('heading', { level: 1 })).toHaveText('Lesson 37')
    await button(p, 'Practice listening').click(); await expect(p.getByRole('heading', { level: 1 })).toHaveText('Lesson 37 listening'); await fits(p); await shot(p, '51-listening37'); await p.getByLabel('Choose a lesson').selectOption('50'); await expect(p.getByRole('link', { name: /^Next: Lesson/ })).toHaveCount(0)
    await p.goto('/#route'); await p.getByText('Kansai').click(); await fits(p); await shot(p, '53-route'); await p.getByRole('link', { name: /Lesson 12,/ }).click(); await expect(p.getByRole('heading', { level: 1 })).toContainText('Lesson 12:')
    await p.getByLabel('Choose a lesson').selectOption('1'); await expect(p.locator('.stops')).toBeVisible(); await shot(p, '52-lesson1')
  }
})

test('The landing page starts the first lesson', async ({ page: p }) => {
  for (const [w, h] of [[360, 740], [1366, 768]] as const) {
    await p.setViewportSize({ width: w, height: h }); await p.goto('/#home'); await p.goto('/'); await expect(p.getByRole('heading', { level: 1 })).toContainText('one station at a time'); await fits(p)
    await button(p, 'Ask').click(); await expect(p.getByText('Is Ana a student?')).toBeVisible(); await p.getByRole('link', { name: 'Start with Lesson 1' }).first().click(); await expect(p.locator('.word-list li')).toHaveCount(40)
  }
})
test('Every lesson from 2 to 26 can be read, and a finished one opens the next', async ({ page: p }) => {
  test.setTimeout(240_000); const errors: string[] = []; p.on('pageerror', e => errors.push(String(e)))
  for (const [w, h] of [[360, 740], [1366, 768]] as const) { await p.setViewportSize({ width: w, height: h })
    for (let n = 2; n <= 26; n++) { await p.goto(`/#lesson-${n}`); if (w > 800) await p.locator('.steps button').first().click(); await button(p, 'Start with point 1').click(); for (;;) { await fits(p); expect(await p.locator('.forms').evaluateAll(es => es.filter(e => e.scrollWidth > e.clientWidth + 1).length), `table in lesson ${n}`).toBe(0); if (await button(p, 'See examples').count()) { await button(p, 'See examples').click(); await fits(p) } else if (await button(p, 'Next point').count()) await button(p, 'Next point').click(); else break } await button(p, 'Kanji').last().click(); await fits(p) } }
  await p.goto('/#lesson-2'); await button(p, 'Check').click()
  for (let i = 0; await p.locator('.options').count(); i++) { await p.locator('.options button').first().click(); await button(p, 'Next').click(); expect(i).toBeLessThan(60) }
  await button(p, 'Next: Lesson 3').click(); await expect(p.getByRole('heading', { level: 1 })).toContainText('Lesson 3:'); await p.goto('/#route'); await expect(p.getByRole('link', { name: /Lesson 2,.*Done/ })).toBeVisible(); expect(errors).toEqual([])
})
