import { readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { expect, test, type Page } from '@playwright/test'
// Needs a build that points at the stand-in server: npm run test:sync
test.skip(!process.env.SYNC, 'Run with npm run test:sync')
const signIn = async (p: Page) => { await p.goto('/#offline'); await p.getByLabel('Email').fill('test@example.com'); await p.getByLabel('Password').fill('not-a-real-password'); await p.getByRole('button', { name: 'Sign in' }).click(); await expect(p.getByText('Synced as test@example.com.')).toBeVisible() }
test('Phone and laptop share progress, including work done offline', async ({ browser }) => {
  const server = spawn('node', ['e2e/fake-supabase.mjs']); await new Promise(r => setTimeout(r, 600))
  try {
    const A = await browser.newContext({ viewport: { width: 412, height: 915 } }), B = await browser.newContext(), a = await A.newPage(), b = await B.newPage()
    await signIn(a); await signIn(b); await a.evaluate(() => navigator.serviceWorker.ready); await a.waitForTimeout(1200)
    await A.setOffline(true); await a.goto('/#kanji-quiz')
    for (let i = 0; i < 10; i++) { await a.locator('.options button').first().click(); await a.getByRole('button', { name: 'Check' }).click(); await a.getByRole('button', { name: 'Continue' }).click() }
    await a.goto('/#mistakes'); const missed = await a.locator('.mistake-list li').count(); expect(missed).toBeGreaterThan(0)
    await A.setOffline(false); await a.waitForTimeout(4500)
    await b.getByRole('button', { name: 'Sync now' }).click(); await b.waitForTimeout(800); await b.goto('/#mistakes'); await expect(b.locator('.mistake-list li')).toHaveCount(missed)
    await b.goto('/#lesson-1-lesson'); await b.getByRole('button', { name: 'Start with point 1' }).click(); await b.getByLabel('Text options').click(); await b.getByRole('button', { name: 'Hide furigana' }).click(); await b.waitForTimeout(4500)
    await a.goto('/#offline'); await a.getByRole('button', { name: 'Sync now' }).click(); await expect(a.locator('.app.no-furigana')).toBeAttached()
  } finally { server.kill() }
})

test('Clips added on the laptop appear on the phone by themselves', async ({ browser }) => {
  const server = spawn('node', ['e2e/fake-supabase.mjs']); await new Promise(r => setTimeout(r, 600))
  try {
    const A = await browser.newContext(), B = await browser.newContext({ viewport: { width: 412, height: 915 } }), a = await A.newPage(), b = await B.newPage(), sound = readFileSync('public/audio/lesson-01/listening-1.mp3')
    const files = ['L01-1.mp3', 'L01-2.mp3', 'L01-3.mp3', 'L01-4.mp3', 'L30-1.mp3'].map(name => ({ name, mimeType: 'audio/mpeg', buffer: sound }))
    await a.goto('/#listening'); await a.locator('input[type=file]').setInputFiles(files); await expect(a.getByText('5 of 204 clips are on this device.')).toBeVisible()
    await signIn(a); await a.waitForTimeout(2500); await signIn(b)
    await b.goto('/#lesson-1-listening'); await expect(b.locator('.rows button:enabled')).toHaveCount(5); await expect(b.locator('input[type=file]')).toHaveCount(0)
    await b.goto('/#listening'); await expect(b.getByText('4 of 204 clips are on this device.')).toBeVisible()
    await b.goto('/#listening-30'); await b.locator('.clip-list a').first().click(); await b.getByRole('button', { name: 'Play the clip' }).click(); await expect(b.getByRole('button', { name: 'Pause' })).toBeVisible()
  } finally { server.kill() }
})
