import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { checkStroke, judge, type Point } from '../src/lib/strokes'
interface K { char: string; strokes: { d: string }[] }
const read = (f: string): K[] => JSON.parse(readFileSync(`src/content/${f}`, 'utf8')).kanji
const all = [...read('kanji-01.json'), ...read('kanji-n5-n4.json')]
test('a careful, slightly shaky drawing of all 310 kanji is accepted', async ({ page }) => {
  await page.goto('/#kanji')
  const points = await page.evaluate(list => list.map(k => k.map(d => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', d); const n = e.getTotalLength(); return Array.from({ length: 16 }, (_, i) => { const p = e.getPointAtLength(n * i / 15); return [p.x, p.y] as [number, number] }) })), all.map(k => k.strokes.map(s => s.d)))
  const bad: string[] = []
  points.forEach((m, n) => m.forEach((l, i) => { const shaky = l.map(([x, y], j) => [x + Math.sin(j * 2) * 2.5 + 3, y + Math.cos(j * 3) * 2.5 - 2] as Point), r = checkStroke(shaky, m, i); if (r !== 'good') bad.push(`${all[n].char} stroke ${i + 1}: ${r}`) }))
  expect(bad).toEqual([]); expect(points.length).toBe(310)
  // Without a guide the kanji may be small, off center or a little wide, but another kanji is not accepted.
  const twins = (n: number) => points.filter((o, k) => k !== n && o.length === points[n].length)
  const free: string[] = []; let same = 0, passed = 0
  points.forEach((m, n) => { for (const [sx, sy, dx, dy] of [[.6, .6, 5, 30], [.95, .8, 0, 12], [.7, .78, 22, 4]]) { const r = judge(m.map(l => l.map(([x, y], j) => [x * sx + dx + Math.sin(j * 2) * 1.5, y * sy + dy + Math.cos(j * 3) * 1.5] as Point)), m, twins(n)); if (!r.right) free.push(`${all[n].char} ${sx} ${r.stroke} ${r.why}`) }
    points.forEach((o, k) => { if (k !== n && o.length === m.length) { same++; if (judge(o, m, twins(n)).right) { passed++; console.log(`${all[k].char} passes as ${all[n].char}`) } } }) })
  console.log('refused', free.length, 'of', points.length * 3, free.slice(0, 12), 'mixed up', passed, 'of', same); expect(free.length).toBeLessThan(20); expect(passed / same).toBeLessThan(.005)
})
test('writes one new kanji by hand and goes on in the lesson', async ({ page }) => {
  await page.goto('/#kanji-11-write')
  await page.getByRole('button', { name: 'From memory' }).click()
  const box = (await page.locator('svg.pad').boundingBox())!, s = box.width / 109
  await page.mouse.move(box.x + 12 * s, box.y + 54 * s); await page.mouse.down(); await page.mouse.move(box.x + 97 * s, box.y + 52 * s, { steps: 20 }); await page.mouse.up()
  await page.locator('.action').getByRole('button', { name: 'Write it 5 times' }).click(); await expect(page).toHaveURL(/#kanji-11-five/)
  await page.goto('/#kanji-set-2'); await expect(page.getByText('1 of 10 written')).toBeVisible()
})
test('kanji pages never repeat a choice and always finish', async ({ page }) => {
  for (const q of ['quiz-2', 'quiz-n5', 'quiz-n4']) {
    await page.goto(`/#kanji-${q}`)
    for (let i = 1; i <= 10; i++) { await expect(page.getByText(`${i} of 10`)).toBeVisible(); await expect(page.locator('.action .option, .action [role=group] button, .action button')).toHaveCount(4); await page.locator('.action button').first().click(); await page.getByRole('button', { name: 'Next', exact: true }).click() }
    await expect(page.getByText(/of 10 right/)).toBeVisible()
  }
})

test('writes a kanji five times without the guide on every screen', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(String(e)))
  for (const [w, h] of [[360, 740], [412, 780], [820, 1180], [1180, 820], [1366, 630], [1530, 693]] as const) {
    await page.setViewportSize({ width: w, height: h }); await page.goto('/#home'); await page.goto('/#kanji-13-five')
    expect(await page.locator('body').innerText()).not.toMatch(/[一二三四五六七八九十]/)
    const pads = page.locator('.five .pad'); await expect(pads).toHaveCount(5); await expect(page.locator('.five .guide')).toHaveCount(0)
    const write = async (n: number, ys: number[]) => { const b = (await pads.nth(n).boundingBox())!; for (const y of ys) { await page.mouse.move(b.x + b.width * .2, b.y + b.height * y); await page.mouse.down(); await page.mouse.move(b.x + b.width * .8, b.y + b.height * y, { steps: 8 }); await page.mouse.up() } }
    await write(0, [.8, .5, .2]); await expect(page.getByRole('status')).toContainText('Box 1: stroke 1'); await expect(page.locator('.five .bad')).toHaveCount(1)
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/five-miss-${w}.png` })
    await pads.nth(0).click(); await write(1, [.2]); await page.getByRole('button', { name: 'Undo stroke' }).click(); await write(1, [.2]); await page.getByRole('button', { name: 'Check box 2' }).click(); await expect(page.getByRole('status')).toContainText('you wrote 1 of 3 strokes'); await pads.nth(1).click()
    for (const n of [0, 1, 2, 3, 4]) await write(n, [.2, .5, .8]); await expect(page.getByRole('status')).toContainText('All five done')
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/five-done-${w}.png` })
    await page.getByRole('button', { name: 'Five more' }).click(); await expect(page.locator('.five .ink')).toHaveCount(0)
  }
  await page.goto('/#kanji-set-2'); await expect(page.getByText('1 of 10 written')).toBeVisible(); expect(errors).toEqual([])
})
test('every page outside the lessons fits all screens', async ({ page }) => {
  test.setTimeout(240_000)
  const lists = ['kanji-n5', 'kanji-n4', 'listening', 'kanji-set-7', 'listening-4', 'route'] // these may scroll on a phone
  for (const [w, h] of [[360, 740], [412, 780], [820, 1180], [1180, 820], [1366, 630], [1530, 693], [1920, 950]] as const) { await page.setViewportSize({ width: w, height: h })
    for (const s of ['today', 'route', 'listening', 'listening-4', 'kanji-n5', 'kanji-n4', 'kanji-set-7', 'kanji-1', 'kanji-11', 'kanji-120', 'kanji-200', 'kanji-290', 'kanji-305', 'kanji-200-write', 'kanji-200-five', 'kanji-quiz-2', 'mistakes', 'lesson-30', 'lesson-1-vocabulary', 'lesson-1-stamp']) {
      await page.goto('/#home'); await page.goto('/#' + s); await page.waitForTimeout(120)
      const r = await page.evaluate(() => { const c = document.querySelector('.chat'); return { side: document.documentElement.scrollWidth - innerWidth, tall: Math.max(document.documentElement.scrollHeight - innerHeight, c && getComputedStyle(c).overflowY !== 'visible' ? c.scrollHeight - c.clientHeight : 0), cut: [...document.querySelectorAll('.strip a, .seg button, .decks a, .papers a, .stations a, .page-head h1, .big-button')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent) } })
      expect.soft(r.side, `${s} ${w} sideways`).toBeLessThanOrEqual(0); expect.soft(r.cut, `${s} ${w} cut`).toEqual([]); if (w >= 800 && h > 640 || !lists.includes(s)) expect.soft(r.tall, `${s} ${w}x${h}`).toBeLessThanOrEqual(4)
    } }
})

test('the kanji row gives nothing away when writing from memory', async ({ page }) => {
  await page.goto('/#kanji-94-write'); const row = page.locator('.strip'), level = (n: string) => page.locator('.steps').getByRole('button', { name: n }).click()
  await expect(row).toHaveText(/\p{Script=Han}/u); await level('First stroke'); await expect(row).toHaveText('12345678910'); await level('From memory'); await expect(row).toHaveText('12345678910'); await level('Trace'); await expect(row).toHaveText(/\p{Script=Han}/u)
  await page.goto('/#kanji-94-five'); await expect(row).toHaveText('12345678910'); await page.getByRole('button', { name: /Show the kanji/ }).click(); await expect(page.locator('.five-ask button')).toHaveText(/\p{Script=Han}/u); await expect(page.locator('.five-ask button')).toHaveText('Peek')
  await row.locator('a').nth(4).click(); await expect(page).toHaveURL(/#kanji-\d+-five/); await expect(row.locator('[aria-current]')).toHaveText('5')
})
