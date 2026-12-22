import type { SupabaseClient } from '@supabase/supabase-js'
import { useSyncExternalStore } from 'react'
import { syncOnce, type Remote } from './sync'
import { getFile, getMeta, local, onLocalChange, setMeta } from './store'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined, key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
export type CloudStatus = 'off' | 'signed-out' | 'syncing' | 'synced' | 'waiting' | 'other-account' | 'refused'
let status: CloudStatus = url && key ? 'signed-out' : 'off', email = '', client: SupabaseClient | null = null, userId = ''
const listeners = new Set<() => void>(), tell = (s: CloudStatus) => { status = s; listeners.forEach(f => f()) }
export const useCloud = () => useSyncExternalStore(f => { listeners.add(f); return () => listeners.delete(f) }, () => status)
export const cloudEmail = () => email

const remote = (c: SupabaseClient): Remote => ({
  async push(events) {
    const { error } = await c.from('events').upsert(events.map(e => ({ id: e.id, device_id: e.deviceId, type: e.type, item_id: e.itemId, payload: e.payload, happened_at: e.happenedAt })), { onConflict: 'id', ignoreDuplicates: true })
    if (error) throw error
  },
  async pull(after, limit) {
    const { data, error } = await c.from('events').select('*').gt('server_seq', after).order('server_seq').limit(limit)
    if (error) throw error
    return data.map(r => ({ id: r.id, deviceId: r.device_id, type: r.type, itemId: r.item_id, payload: r.payload, happenedAt: new Date(r.happened_at).toISOString(), serverSeq: r.server_seq }))
  },
  async pushSettings(s) { const { error } = await c.from('settings').upsert(s.map(x => ({ key: x.key, value: x.value, updated_at: x.updatedAt })), { onConflict: 'user_id,key' }); if (error) throw error },
  async pullSettings() { const { data, error } = await c.from('settings').select('key,value,updated_at'); if (error) throw error; return data.map(r => ({ key: r.key, value: r.value, updatedAt: new Date(r.updated_at).toISOString() })) }
})

const synced = new Set<() => void>()
/** Runs after each successful sync, so the right account is certain. */
export const onSynced = (f: () => void) => { synced.add(f) }
/** The learner's own folder in the private "clips" bucket. */
export function cloudClips() {
  if (!client || !userId || getMeta<string>('userId') !== userId) return null
  const box = client.storage.from('clips'), folder = userId
  return {
    async list() { const { data, error } = await box.list(folder, { limit: 1000 }); if (error) throw error; return data.map(f => f.name) },
    async send(name: string) {
      const blob = await getFile(name); if (!blob) return
      const { error } = await box.upload(`${folder}/${name}`, blob, { contentType: 'audio/mpeg', cacheControl: '31536000' })
      if (error && !/exists|duplicate/i.test(error.message)) throw error
    },
    async get(name: string) { const { data, error } = await box.download(`${folder}/${name}`); if (error) throw error; return new Blob([data], { type: 'audio/mpeg' }) }
  }
}

let running = false, again = false, wait = 0, timer = 0
export async function syncNow() {
  if (!client || !userId) return
  const owner = getMeta<string>('userId')
  if (owner && owner !== userId) return tell('other-account')   // never mix two people's progress
  if (!navigator.onLine) return tell('waiting')
  if (running) { again = true; return }
  running = true; tell('syncing')
  const work = async () => {
    if (!owner) await setMeta('userId', userId)
    await syncOnce(local, remote(client!))
  }
  try {
    if (navigator.locks) await navigator.locks.request('tara-sync', work); else await work()
    wait = 0; tell('synced'); synced.forEach(f => f())
  } catch (e) {
    console.warn('Sync will try again', e)
    wait = Math.min(wait ? wait * 2 : 5, 300); tell((e as { code?: string }).code === '42501' ? 'refused' : 'waiting')
    window.clearTimeout(timer); timer = window.setTimeout(syncNow, wait * 1000)
  }
  running = false
  if (again) { again = false; void syncNow() }
}

export async function startCloud() {
  if (!url || !key) return
  const { createClient } = await import('@supabase/supabase-js')
  client = createClient(url, key)
  client.auth.onAuthStateChange((_event, session) => {
    userId = session?.user.id ?? ''; email = session?.user.email ?? ''
    if (userId) setTimeout(syncNow, 0); else tell('signed-out')
  })
  let soon = 0
  onLocalChange(() => { window.clearTimeout(soon); soon = window.setTimeout(syncNow, 3000) })
  window.addEventListener('online', () => void syncNow())
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void syncNow() })
  window.setInterval(() => { if (document.visibilityState === 'visible') void syncNow() }, 60_000)
}
export async function signIn(mail: string, password: string) {
  if (!client) return 'Sync is not set up yet.'
  const { error } = await client.auth.signInWithPassword({ email: mail, password })
  return error ? (navigator.onLine ? 'That email or password did not work.' : 'You are offline. Connect to the internet to sign in.') : ''
}
export async function signOut() { await client?.auth.signOut({ scope: 'local' }) }
