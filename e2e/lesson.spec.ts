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
  await p.evaluate(() => document.fonts.ready.then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))))
  await p.evaluate(() => { document.getAnimations().forEach(a => { try { a.finish() } catch { /* endless ones keep running */ } }) })
  await fits(p); expect(await p.evaluate(() => { const r = (q: string) => document.querySelector(q)?.getBoundingClientRect(), a = r('.steps button:last-child'), b = r('.top .lesson-nav'); return !!a && !!b && a.right > b.left + 1 && a.left < b.right && a.bottom > b.top + 1 && a.top < b.bottom }), `${where} tabs under the lesson switcher`).toBe(false)
  expect(await p.evaluate(() => ({ page: document.documentElement.scrollHeight - innerHeight > 1, cut: [...document.querySelectorAll('.col, .forms, .sheet, .play, .try button')].filter(e => e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 1).map(e => e.className) })), where).toEqual({ page: false, cut: [] })
}
const button = (p: Page, name: string | RegExp) => p.getByRole('button', { name, exact: typeof name === 'string' })
/** Turns through the word list and starts the flashcards. All 40 words must come by. */
async function readWords(p: Page, check = false) {
  const seen = new Set<string>()
  for (let i = 0; i < 20; i++) { await expect(p.locator('.pages:not(.measuring) .word').first()).toBeVisible(); for (const t of await p.locator('.word').allTextContents()) seen.add(t); if (check) await noScroll(p, `words ${i}`); if (await button(p, 'Start flashcards').count()) break; await button(p, 'Next').click() }
  expect(seen.size).toBe(40); await button(p, 'Start flashcards').click()
}
const plain = (t: string) => t.replace(/\{(.+?)\|.+?\}/g, '$1')
const noRuby = (l: import('@playwright/test').Locator) => l.evaluateAll(es => es.map(e => { const c = e.cloneNode(true) as HTMLElement; c.querySelectorAll('rt, kbd').forEach(r => r.remove()); return c.textContent!.trim() }))
/** Chooses an answer and checks it. */
const choose = async (p: Page, o: import('@playwright/test').Locator) => { await o.click(); await button(p, 'Check').click(); await expect(p.locator('.foot.ok, .foot.no')).toBeVisible() }
async function quizAnswer(p: Page, wrong: boolean) {
  const all = p.locator('.options button'), texts = await noRuby(all), ask = (await noRuby(p.locator('.them').last()))[0]
  const w = lesson.vocabulary.find(w => ask === 'How do you say it?' + w.english || ask === 'What does it mean?' + plain(w.text))
  if (!w) return choose(p, all.first())
  const i = texts.findIndex(t => t === plain(w.text) || t === w.english); expect(i, ask).toBeGreaterThanOrEqual(0)
  await choose(p, all.nth(wrong ? (i + 1) % texts.length : i))
}

for (const [width, height] of [[360, 740], [412, 915], [1280, 900]] as const) test(`Lesson 1 from first word to stamp at ${width}x${height}`, async ({ page: p }) => {
  const errors: string[] = []; p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await p.setViewportSize({ width, height }); await p.goto('/#today'); await expect(p.getByRole('heading', { level: 1 })).toContainText('Lesson 1'); await fits(p); await shot(p, '01-today')
  for (const name of ['Kanji', 'Listening', 'Review', 'Settings', 'Learn']) { await p.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click(); await expect(p.getByRole('navigation', { name: 'Main' }).locator('[aria-current]')).toHaveText(new RegExp(name)) }
  await button(p, /Start Lesson 1/).click(); await shot(p, '03-list'); await readWords(p, true)
  for (let i = 0; i < 43; i++) { await button(p, 'Show meaning').click(); if (!i) { await shot(p, '04-card'); await fits(p) } await button(p, i < 3 ? 'Not yet' : 'I know it').click() }
  let n = 0
  while (await p.locator('.options').count()) {
    if (n === 1) await shot(p, '05-quiz'); await quizAnswer(p, n < 2); if (n === 1) await shot(p, '06-quiz-miss')
    { const r = await fits(p); expect(r.tall).toBeLessThanOrEqual(0) } if (n === 5) { await p.reload(); await expect(p.locator('.options')).toBeVisible() } else await button(p, 'Continue').click()
    n++; expect(n).toBeLessThan(120)
  }
  expect(n).toBeGreaterThanOrEqual(42)
  while (await button(p, 'Show the answer').count()) { await button(p, 'Show the answer').click(); await shot(p, '07-recall'); await button(p, 'I said it').click() }
  await shot(p, '08-vocab-done'); await button(p, 'Next: lesson').click()
  await expect(p.locator('.point-list li')).toHaveCount(6); await shot(p, '09-start'); await button(p, 'Start with point 1').click()
  for (let i = 0, tries = 0; !await button(p, 'Start the quiz').count(); i++) { await noScroll(p, `page ${i}`); await shot(p, `09-page${i}`); if (await p.locator('.try .options button').count()) { await p.locator('.try .options button').first().click(); await expect(p.locator('.try .why:not(.later)')).toBeVisible(); await noScroll(p, `answered ${i}`); tries++ } if (await p.locator('.read').count()) await p.locator('.read button').first().click(); await p.locator('.foot .big-button').last().click(); expect(i).toBeLessThan(40); if (tries === 6) break }
  while (!await button(p, 'Start the quiz').count()) await p.locator('.foot .big-button').last().click()
  await shot(p, '10-summary'); await button(p, 'Start the quiz').click()
  for (let i = 0, wrong = true; await p.locator('.options').count(); i++) {
    const ask = (await noRuby(p.locator('.them').last()))[0], q = lesson.lesson.ticketCheck.find(q => ask.endsWith(plain(q.prompt)))!, all = p.locator('.options button'), at = (await noRuby(all)).indexOf(plain(q.answer))
    await choose(p, all.nth(wrong ? (at + 1) % q.options.length : at)); if (i === 0) await shot(p, '11-check'); wrong = false; await fits(p); await button(p, 'Continue').click(); expect(i).toBeLessThan(12)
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
    await choose(p, all.nth((await noRuby(all)).indexOf(right))); if (!i) await shot(p, '16-listen'); await button(p, i + 1 < lesson.listening[0].questions.length ? 'Next question' : 'Finish this clip').click()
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
  await draw([...k.strokes[0].points].reverse()); await expect(p.getByRole('status')).toContainText('other end'); await p.locator('.seg').getByRole('button', { name: 'Trace' }).click()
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
    await p.getByLabel('Choose a lesson').selectOption('37'); await expect(p.getByRole('heading', { level: 1 })).toContainText('Lesson 37:')
    await p.goto('/#listening-37'); await expect(p.getByLabel('Choose a lesson')).toHaveValue('37'); await fits(p); await shot(p, '51-listening37'); await p.getByLabel('Choose a lesson').selectOption('50'); await expect(p.getByRole('link', { name: /^Next: Lesson/ })).toHaveCount(0)
    await p.goto('/#route'); await p.getByRole('button', { name: /Kansai/ }).click(); await fits(p); await shot(p, '53-route'); await p.getByRole('link', { name: /Lesson 12,/ }).click(); await expect(p.getByRole('heading', { level: 1 })).toContainText('Lesson 12,')
    await p.getByLabel('Choose a lesson').selectOption('1'); await expect(p.locator('.car')).toHaveCount(4); await p.locator('.car', { hasText: 'Reading' }).click(); await p.getByRole('link', { name: 'Close' }).click(); await expect(p.locator('.car')).toHaveCount(4); await shot(p, '52-lesson1')
  }
})

const pads = [...kanji.kanji.slice(0, 1)]
test('The front page moves one station at a time, and its parts work on every screen', async ({ page: p }) => {
  test.setTimeout(240_000); const errors: string[] = []; p.on('pageerror', e => errors.push(String(e))); const at = () => p.evaluate(() => Math.round(scrollY / document.querySelector<HTMLElement>('.t-snap')!.offsetHeight * 100) / 100)
  // a real tap: the test tool would first scroll the button into view, which moves the train
  const tap = async (name: string) => { const b = (await p.getByRole('button', { name }).boundingBox())!; await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2) }
  for (const [w, h] of [[360, 740], [412, 780], [740, 360], [820, 1180], [1180, 820], [1366, 630], [1681, 890], [1920, 950], [2560, 1300]] as const) {
    await p.setViewportSize({ width: w, height: h }); await p.goto('/#today'); await p.goto('/'); await expect(p.getByRole('heading', { level: 1 })).toContainText('one station at a time'); await p.mouse.move(w / 2, h / 3)
    for (let k = 1; k < 7; k++) { await p.mouse.wheel(0, 100); await expect.poll(at).toBe(k); await p.waitForTimeout(250)
      const bad = await p.evaluate(k => { const s = document.querySelectorAll('.t-stop')[k], out: string[] = [], floor = document.querySelector('#t-ground')!.getBoundingClientRect().top; if (document.documentElement.scrollWidth > innerWidth) out.push('wide'); for (const e of s.querySelectorAll('h2, p, .t-btn, .t-sheet, .t-deck, .t-pad, .t-boxes')) { const q = e.getBoundingClientRect(); if (q.width && (q.top < 0 || q.left < -1 || q.right > innerWidth + 1 || q.bottom > floor)) out.push(e.className + ' ' + [q.left, q.right, q.top, q.bottom, floor].map(Math.round).join(' ')) } return out }, k); expect(bad, `${w}x${h} stop ${k}`).toEqual([])
      if (k === 2) { await expect(p.locator('.t-mean')).toContainText('I am a student.'); await tap('Change the ending'); await expect(p.locator('.t-mean')).toContainText('I am not a student.') }
      if (k === 3) { await tap('Write it yourself'); await p.waitForTimeout(300); const pad = p.locator('.try-pad .pad'), b = (await pad.boundingBox())!
        for (const s of pads[0].strokes) { const to = (q: number[]) => [b.x + q[0] / 109 * b.width, b.y + q[1] / 109 * b.height] as const; await p.mouse.move(...to(s.points[0])); await p.mouse.down(); for (const q of s.points.slice(1)) await p.mouse.move(...to(q)); await p.mouse.up() }
        await shot(p, '61-write'); await expect(p.getByText('Mountain.')).toBeVisible(); expect(await at()).toBe(3); await p.mouse.move(w / 2, h / 3) } }
    await expect(p.locator('.t-boxes a')).toHaveCount(4); await shot(p, '60-landing')
  }
  await p.keyboard.press('Home'); await expect.poll(at).toBe(0); await p.locator('.t-acts').first().getByRole('link', { name: 'Start Lesson 1' }).click(); await expect(p.getByRole('heading', { name: '40 words' })).toBeVisible(); expect(errors).toEqual([])
})
for (const [first, end] of [[1, 26], [27, 50]] as const) test(`Every lesson from ${first} to ${end} fits the screen without scrolling, and a finished one opens the next`, async ({ page: p }) => {
  test.setTimeout(600_000); const errors: string[] = []; p.on('pageerror', e => errors.push(String(e)))
  for (const [w, h] of [[360, 740], [412, 780], [800, 1180], [820, 1180], [1000, 700], [1366, 630], [1280, 900], [1536, 730], [1920, 950]] as const) { await p.setViewportSize({ width: w, height: h })
    for (let n: number = first; n <= end; n++) { await p.goto(`/#lesson-${n}-lesson`); if (w > 360) await p.locator('.steps button').first().click(); await button(p, 'Start with point 1').click(); for (let turns = 0; ; turns++) { await noScroll(p, `lesson ${n} page ${turns}`); if (await button(p, 'Start the quiz').count()) break; await p.locator('.foot .big-button').last().click(); expect(turns).toBeLessThan(80) } } }
  const own = first + 1; await p.goto(`/#lesson-${own}-lesson`); await button(p, 'Quiz').click()
  for (let i = 0; await p.locator('.options').count(); i++) { await choose(p, p.locator('.options button').first()); await button(p, 'Continue').click(); expect(i).toBeLessThan(60) }
  await button(p, `Next: Lesson ${own + 1}`).click(); await expect(p.getByRole('heading', { level: 1 })).toContainText(`Lesson ${own + 1}:`); await p.goto('/#route'); await p.getByRole('button', { name: own < 4 ? /Kyushu/ : /Kanto/ }).click(); await expect(p.getByRole('link', { name: new RegExp(`Lesson ${own},.*Done`) })).toBeVisible(); expect(errors).toEqual([])
})

test('Every lesson has a word list that fits, a voice, and a quiz without scrolling', async ({ page: p }) => {
  test.setTimeout(500_000); const errors: string[] = []; p.on('pageerror', e => errors.push(String(e)))
  await p.addInitScript(() => { const real = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { (window as unknown as { heard: string[] }).heard = [...((window as unknown as { heard: string[] }).heard ?? []), this.src]; return real.call(this) } })
  for (const [w, h] of [[360, 740], [820, 1180], [1366, 630], [1681, 890]] as const) { await p.setViewportSize({ width: w, height: h })
    for (let n = 2; n <= 50; n++) { await p.goto(`/#lesson-${n}-vocabulary`); await button(p, 'Word list').click(); await expect(p.locator('.word').first()).toBeVisible()
      for (let i = 0; i < 20; i++) { await noScroll(p, `words ${n} page ${i} at ${w}`); const next = button(p, 'Next'); if (!await next.count()) break; await next.click() }
      if (w === 1681) { await p.locator('.word .speak').last().click(); await expect.poll(() => p.evaluate(() => { const h = (window as unknown as { heard?: string[] }).heard ?? []; return h[h.length - 1] ?? '' }), `voice ${n}`).toMatch(/^blob:/); await p.evaluate(() => { (window as unknown as { heard: string[] }).heard = [] }) }
      await button(p, 'Quiz').click(); await expect(p.locator('.options button')).toHaveCount(4); expect(await p.evaluate(() => { const s = document.querySelector('.stage')!; return s.scrollHeight - s.clientHeight }), `quiz ${n} at ${w}x${h}`).toBeLessThanOrEqual(1) } }
  expect(errors).toEqual([])
})
