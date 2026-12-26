import { expect, test } from '@playwright/test'
import questions from '../src/content/clip-questions.json' with { type: 'json' }
import lesson from '../src/content/lesson-01.json' with { type: 'json' }
// CLIPS=/path/to/N5_listening_labeled.zip npx playwright test e2e/clips.spec.ts
test.skip(!process.env.CLIPS, 'Set CLIPS to your own zip')
test('Imports the 3A clips and plays every one, also after a reload', async ({ page: p }) => {
  await p.setViewportSize({ width: 412, height: 915 }); await p.goto('/#listening'); await p.locator('input[type=file]').setInputFiles(process.env.CLIPS!); await expect(p.getByText('100 of 204 clips are on this device.')).toBeVisible({ timeout: 60_000 })
  await p.reload(); await p.goto('/#listening-4'); await expect(p.locator('.clip-list a')).toHaveCount(5); if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/41-lesson4.png` })
  await p.getByText('Clip 2').click(); await p.getByRole('button', { name: 'Play the clip' }).click(); await expect(p.getByRole('button', { name: 'Pause' })).toBeVisible(); if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/42-question.png` })
  const c = questions['L04-2']
  for (const [i, q] of c.questions.entries()) {
    await p.getByRole('button', { name: q.kind === 'choice' ? (i ? q.answer as string : q.options![1]) : q.answer ? 'True' : 'False', exact: true }).click(); await p.getByRole('button', { name: 'Check' }).click(); if (!i && process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/43-answer.png` })
    await p.locator('.foot .big-button').click()
  }
  await expect(p.getByText(`You got ${c.questions.length - 1} of ${c.questions.length} right.`)).toBeVisible(); await p.goto('/#listening-4'); await expect(p.getByText(`${c.questions.length - 1} of ${c.questions.length} right`)).toBeVisible()
  if (process.env.SHOTS) { await p.setViewportSize({ width: 1366, height: 768 }); await p.goto('/#listening-4-3'); await p.getByRole('button', { name: 'Play the clip' }).click(); await p.screenshot({ path: `${process.env.SHOTS}/44-laptop.png` }); await p.locator('.options button').first().click(); await p.getByRole('button', { name: 'Check' }).click(); await p.waitForTimeout(200); await p.screenshot({ path: `${process.env.SHOTS}/45-laptop.png` }); await p.setViewportSize({ width: 412, height: 915 }) }
  await p.goto('/#lesson-1-listening')
  for (const c of lesson.listening.slice(1)) {
    await p.locator('.rows button', { hasText: c.title }).click(); await p.getByRole('button', { name: 'Play the clip' }).click()
    await expect(p.getByRole('button', { name: 'Pause' })).toBeVisible(); await expect(p.locator('.times span').first()).not.toHaveText('0:00', { timeout: 8000 })
    for (const [i] of c.questions.entries()) { await p.locator('.options button').first().click(); await p.getByRole('button', { name: 'Check' }).click(); if (!i && process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/40-${c.id}.png` }); await p.locator('.foot .big-button').click() }
  }
  await p.getByRole('button', { name: 'Start listening' }).or(p.getByRole('button', { name: 'Next clip' })).click(); await expect(p.getByRole('button', { name: 'Play the clip' })).toBeVisible()
})
