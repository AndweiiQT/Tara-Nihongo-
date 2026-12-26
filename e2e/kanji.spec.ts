import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { checkStroke, type Point } from '../src/lib/strokes'
interface K { char: string; strokes: { d: string }[] }
const read = (f: string): K[] => JSON.parse(readFileSync(`src/content/${f}`, 'utf8')).kanji
const all = [...read('kanji-01.json'), ...read('kanji-n5-n4.json')]
test('a careful, slightly shaky drawing of all 310 kanji is accepted', async ({ page }) => {
  await page.goto('/#kanji')
  const points = await page.evaluate(list => list.map(k => k.map(d => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', d); const n = e.getTotalLength(); return Array.from({ length: 16 }, (_, i) => { const p = e.getPointAtLength(n * i / 15); return [p.x, p.y] as [number, number] }) })), all.map(k => k.strokes.map(s => s.d)))
  const bad: string[] = []
  points.forEach((m, n) => m.forEach((l, i) => { const shaky = l.map(([x, y], j) => [x + Math.sin(j * 2) * 2.5 + 3, y + Math.cos(j * 3) * 2.5 - 2] as Point), r = checkStroke(shaky, m, i); if (r !== 'good') bad.push(`${all[n].char} stroke ${i + 1}: ${r}`) }))
  expect(bad).toEqual([]); expect(points.length).toBe(310)
})
test('writes one new kanji by hand and goes on in the lesson', async ({ page }) => {
  await page.goto('/#kanji-11-write')
  await page.getByRole('button', { name: 'From memory' }).click()
  const box = (await page.locator('svg.pad').boundingBox())!, s = box.width / 109
  await page.mouse.move(box.x + 12 * s, box.y + 54 * s); await page.mouse.down(); await page.mouse.move(box.x + 97 * s, box.y + 52 * s, { steps: 20 }); await page.mouse.up()
  await page.getByRole('button', { name: 'Next kanji' }).click(); await expect(page).toHaveURL(/#kanji-12-write/)
  await page.goto('/#kanji-set-2'); await expect(page.getByText('1 of 10 written from memory')).toBeVisible()
})
test('kanji pages never repeat a choice and always finish', async ({ page }) => {
  for (const q of ['quiz-2', 'quiz-n5', 'quiz-n4']) {
    await page.goto(`/#kanji-${q}`)
    for (let i = 1; i <= 10; i++) { await expect(page.getByText(`${i} of 10`)).toBeVisible(); await expect(page.locator('.action .option, .action [role=group] button, .action button')).toHaveCount(4); await page.locator('.action button').first().click(); await page.getByRole('button', { name: 'Next', exact: true }).click() }
    await expect(page.getByText(/of 10 right/)).toBeVisible()
  }
})
