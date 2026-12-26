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
/** Lesson pages turn like slides: nothing may be cut off or need scrolling. */
async function noScroll(p: Page, where: string) {
  await fits(p); expect(await p.evaluate(() => { const t = document.querySelector('.steps button:last-child'), n = document.querySelector('.slim .lesson-nav'); if (!t || !n) return false; const a = t.getBoundingClientRect(), b = n.getBoundingClientRect(); return a.right > b.left + 1 && a.left < b.right && a.bottom > b.top + 1 && a.top < b.bottom }), `${where} tabs under the lesson switcher`).toBe(false); expect(await p.evaluate(() => (document.querySelector(".slim")?.getBoundingClientRect().height ?? 0) < 70), `${where} bar height`).toBe(true); expect(await p.evaluate(() => ({ page: document.documentElement.scrollHeight - innerHeight > 1, cut: [...document.querySelectorAll('.col, .forms, .lesson')].filter(e => e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 1).map(e => e.className) })), where).toEqual({ page: false, cut: [] })
}
const button = (p: Page, name: string | RegExp) => p.getByRole('button', { name, exact: typeof name === 'string' })
/** Turns through the word list and starts the flashcards. All 40 words must come by. */
async function readWords(p: Page, check = false) {
  const seen = new Set<string>()
  for (let i = 0; i < 20; i++) { await expect(p.locator('.pages:not(.measuring) .word').first()).toBeVisible(); for (const t of await p.locator('.word').allTextContents()) seen.add(t); if (check) await noScroll(p, `words ${i}`); if (await button(p, 'Start flashcards').count()) break; await button(p, 'Next').click() }
  expect(seen.size).toBe(40); await button(p, 'Start flashcards').click()
}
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
  await button(p, /Start Lesson 1/).click(); await shot(p, '03-list'); await readWords(p, true)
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
  for (let i = 0, tries = 0; !await button(p, 'Start the ticket check').count(); i++) { await noScroll(p, `page ${i}`); await shot(p, `09-page${i}`); if (await p.locator('.try .options button').count()) { await p.locator('.try .options button').first().click(); await expect(p.locator('.try .why:not(.later)')).toBeVisible(); await noScroll(p, `answered ${i}`); tries++ } if (await p.locator('.read').count()) await p.locator('.read button').first().click(); await p.locator('.action .big-button').last().click(); expect(i).toBeLessThan(40); if (tries === 6) break }
  while (!await button(p, 'Start the ticket check').count()) await p.locator('.action .big-button').last().click()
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
  for (const h of ['home', 'today', 'route', 'mistakes', 'listening', 'listening-4', 'listening-4-2', 'kanji', 'kanji-set-5', 'kanji-quiz', 'kanji-290', 'kanji-290-write', 'offline']) { await p.goto('/#' + h); await p.waitForTimeout(h === 'home' ? 2500 : 150); await fits(p); await shot(p, '20-' + h.replace('/', '-')) }
  expect(errors).toEqual([])
})

test('Works offline after one visit and keeps progress', async ({ page: p, context }) => {
  await p.goto('/#today'); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1500); await p.reload()
  await button(p, /Start Lesson 1/).click(); await readWords(p); await button(p, 'Show meaning').click(); await button(p, 'I know it').click(); await context.setOffline(true); await p.reload()
  await expect(p.getByText('1 of 40 known')).toBeVisible()
  const sound = await p.evaluate(async f => { const a = new Audio(f); return new Promise(r => { a.oncanplaythrough = () => r('ok'); a.onerror = () => r('failed'); a.load() }) }, `/audio/lesson-01/${lesson.vocabulary[3].audio}`); expect(sound).toBe('ok')
  expect(await p.evaluate(() => document.fonts.load('20px "BIZ UDPGothic"').then(f => f.length))).toBeGreaterThan(0)
})

test('Writing a kanji checks each stroke', async ({ page: p }) => {
  await p.setViewportSize({ width: 412, height: 915 }); const k = kanji.kanji[0]; await p.goto('/#kanji-1'); await shot(p, '30-kanji'); await button(p, 'Trace it first').click()
  const pad = p.locator('.pad'), box = (await pad.boundingBox())!, draw = async (pts: number[][]) => { const at = (q: number[]) => [box.x + q[0] / 109 * box.width, box.y + q[1] / 109 * box.height] as const; await p.mouse.move(...at(pts[0])); await p.mouse.down(); for (const q of pts.slice(1)) await p.mouse.move(...at(q)); await p.mouse.up() }
  await draw([...k.strokes[0].points].reverse()); await expect(p.getByRole('status')).toContainText('other end'); await p.locator('.steps').getByRole('button', { name: 'Trace' }).click()
  for (const [i, s] of k.strokes.entries()) { await draw(s.points); if (!i) await shot(p, '31-write') }
  await expect(p.getByRole('status')).toContainText('Ayos'); await shot(p, '32-written')
})

test('Keeps the last answer even if the app closes right after a tap', async ({ page: p }) => {
  await p.goto('/#lesson-1-vocabulary'); await readWords(p)
  for (let i = 1; i < 36; i++) { await button(p, 'Show meaning').click(); await button(p, 'I know it').click(); await p.reload(); await expect(p.locator('.count')).toHaveText(`${i} of 40 known`) }
  const saved = await p.evaluate(() => new Promise(r => { const q = indexedDB.open('tara-nihongo'); q.onsuccess = () => { const c = q.result.transaction('events').objectStore('events').count(); c.onsuccess = () => r(c.result) } })); expect(saved).toBe(35)
})

test('Moves between lessons in any order', async ({ page: p }) => {
  for (const [w, h] of [[360, 740], [1280, 800]] as const) {
    await p.setViewportSize({ width: w, height: h }); await p.goto('/#lesson-1-reading'); await fits(p); await expect(p.getByLabel('Previous: Lesson 0')).toHaveCount(0)
    await p.getByRole('link', { name: 'Next: Lesson 2' }).click(); await expect(p.getByRole('heading', { level: 1 })).toContainText('Lesson 2:'); await fits(p); await shot(p, '50-lesson2')
    await p.getByLabel('Choose a lesson').selectOption('37'); await expect(p.getByRole('heading', { level: 1 })).toHaveText('Lesson 37')
    await button(p, 'Practice listening').click(); await expect(p.getByRole('heading', { level: 1 })).toContainText('Lesson 37 listening'); await fits(p); await shot(p, '51-listening37'); await p.getByLabel('Choose a lesson').selectOption('50'); await expect(p.getByRole('link', { name: /^Next: Lesson/ })).toHaveCount(0)
    await p.goto('/#route'); await p.getByRole('button', { name: /Kansai/ }).click(); await fits(p); await shot(p, '53-route'); await p.getByRole('link', { name: /Lesson 12,/ }).click(); await expect(p.getByRole('heading', { level: 1 })).toContainText('Lesson 12:')
    await p.getByLabel('Choose a lesson').selectOption('1'); await expect(p.locator('.stops')).toBeVisible(); await shot(p, '52-lesson1')
  }
})

const pads = [...kanji.kanji.slice(0, 1)]
test('The landing page is a ride, a board and a writing pad on every screen', async ({ page: p }) => {
  test.setTimeout(120_000); const errors: string[] = []; p.on('pageerror', e => errors.push(String(e)))
  for (const [w, h] of [[360, 740], [412, 780], [820, 1180], [1180, 820], [1366, 630], [1920, 950]] as const) {
    await p.setViewportSize({ width: w, height: h }); await p.goto('/#today'); await p.goto('/'); await expect(p.getByRole('heading', { level: 1 })).toContainText('one station at a time'); await p.waitForTimeout(2000); await fits(p)
    for (const n of ['Hokkaido', 'Chubu', 'Kyushu']) {
      await p.getByRole('button', { name: new RegExp(`^${n}, from`) }).click(); await p.waitForTimeout(3700); await expect(p.locator('.speech p')).toContainText(n)
      const box = await p.evaluate(() => { const r = (q: string) => { const b = document.querySelector(q)!.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom } }; return { bubble: r('.speech'), cta: r('.trip-text .big-button'), ja: r('.speech .ja'), w: innerWidth } })
      expect(box.bubble.l, `${n} ${w}`).toBeGreaterThanOrEqual(4); expect(box.bubble.r, `${n} ${w}`).toBeLessThanOrEqual(box.w - 4); expect(box.ja.r, `${n} ${w} text`).toBeLessThanOrEqual(box.bubble.r); expect(box.bubble.t > box.cta.b || box.bubble.l > box.cta.r, `${n} ${w} bubble on button`).toBe(true)
    }
    await p.locator('.trip').scrollIntoViewIfNeeded(); await p.evaluate(() => scrollTo(0, 0)); const y = h * .5; await p.mouse.move(w * .9, y); await p.mouse.down(); await p.mouse.move(w * .1, y, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(2300); await expect(p.locator('.speech p')).not.toContainText('Kyushu')
    await p.getByRole('button', { name: 'Change ending' }).click(); await p.getByRole('button', { name: 'Change ending' }).click(); await p.getByRole('button', { name: 'Change who' }).click(); await expect(p.locator('.out')).toHaveText('Is Ana a student?Estudyante ba si Ana?')
    const pad = p.locator('.try-pad .pad'); await pad.evaluate(e => e.scrollIntoView({ block: 'center' })); const b = (await pad.boundingBox())!
    for (const s of pads[0].strokes) { const at = (q: number[]) => [b.x + q[0] / 109 * b.width, b.y + q[1] / 109 * b.height] as const; await p.mouse.move(...at(s.points[0])); await p.mouse.down(); for (const q of s.points.slice(1)) await p.mouse.move(...at(q)); await p.mouse.up() }
    await expect(p.locator('.try-pad .picture')).toBeVisible(); await expect(p.getByText('Mountain.')).toBeVisible(); await fits(p); await shot(p, '60-landing')
  }
  await p.evaluate(() => scrollTo(0, 0)); await p.locator('.trip-text').getByRole('link', { name: 'Start Lesson 1' }).click(); await expect(p.getByRole('heading', { name: '40 words' })).toBeVisible(); expect(errors).toEqual([])
})
test('Every lesson from 1 to 26 fits the screen without scrolling, and a finished one opens the next', async ({ page: p }) => {
  test.setTimeout(600_000); const errors: string[] = []; p.on('pageerror', e => errors.push(String(e)))
  for (const [w, h] of [[360, 740], [412, 780], [800, 1180], [820, 1180], [1000, 700], [1366, 630], [1536, 730]] as const) { await p.setViewportSize({ width: w, height: h })
    for (let n = 1; n <= 26; n++) { await p.goto(`/#lesson-${n}-lesson`); if (w > 360) await p.locator('.steps button').first().click(); await button(p, 'Start with point 1').click(); for (let turns = 0; ; turns++) { await noScroll(p, `lesson ${n} page ${turns}`); if (await button(p, 'Start the ticket check').count()) break; await p.locator('.action .big-button').last().click(); expect(turns).toBeLessThan(80) } } }
  await p.goto('/#lesson-2'); await button(p, 'Check').click()
  for (let i = 0; await p.locator('.options').count(); i++) { await p.locator('.options button').first().click(); await button(p, 'Next').click(); expect(i).toBeLessThan(60) }
  await button(p, 'Next: Lesson 3').click(); await expect(p.getByRole('heading', { level: 1 })).toContainText('Lesson 3:'); await p.goto('/#route'); await expect(p.getByRole('link', { name: /Lesson 2,.*Done/ })).toBeVisible(); expect(errors).toEqual([])
})
