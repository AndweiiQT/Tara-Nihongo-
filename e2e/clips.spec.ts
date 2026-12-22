import { expect, test } from '@playwright/test'
import lesson from '../src/content/lesson-01.json' with { type: 'json' }
// CLIPS=/path/to/N5_listening_labeled.zip npx playwright test e2e/clips.spec.ts
test.skip(!process.env.CLIPS, 'Set CLIPS to your own zip')
test('Imports the 3A clips and plays every one, also after a reload', async ({ page: p }) => {
  await p.setViewportSize({ width: 412, height: 915 }); await p.goto('/#listening'); await p.locator('input[type=file]').setInputFiles(process.env.CLIPS!); await expect(p.getByText('100 of 204 clips are on this device.')).toBeVisible({ timeout: 60_000 })
  await p.reload(); await p.goto('/#listening-4'); await p.locator('.rows button').nth(4).click(); await expect(p.getByRole('button', { name: 'Pause' })).toBeVisible(); await expect(p.locator('.times span').last()).not.toHaveText('0:00')
  if (process.env.SHOTS) { await p.screenshot({ path: `${process.env.SHOTS}/41-lesson4.png` }); await p.goto('/#listening'); await p.screenshot({ path: `${process.env.SHOTS}/42-listening.png` }) }
  await p.goto('/#lesson-1-listening')
  for (const c of lesson.listening.slice(1)) {
    await p.locator('.rows button', { hasText: c.title }).click(); await p.getByRole('button', { name: 'Play the clip' }).click()
    await expect(p.getByRole('button', { name: 'Pause' })).toBeVisible(); await expect(p.locator('.times span').first()).not.toHaveText('0:00', { timeout: 8000 })
    for (const [i] of c.questions.entries()) { await p.locator('.options button').first().click(); if (!i && process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/40-${c.id}.png` }); await p.locator('.action .big-button').click() }
  }
  await p.getByRole('button', { name: 'Start listening' }).or(p.getByRole('button', { name: 'Next clip' })).click(); await expect(p.getByRole('button', { name: 'Play the clip' })).toBeVisible()
})
