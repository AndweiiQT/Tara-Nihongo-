import { useSyncExternalStore } from 'react'
type State = 'off' | 'saving' | 'ready'
let now: { state: State; update: (() => void) | null } = { state: 'off', update: null }
const listeners = new Set<() => void>(), set = (x: Partial<typeof now>) => { now = { ...now, ...x }; listeners.forEach(f => f()) }
export const useOffline = () => useSyncExternalStore(f => { listeners.add(f); return () => listeners.delete(f) }, () => now)
export async function startOffline() {
  if (!import.meta.env.PROD || import.meta.env.MODE === 'preview' || !('serviceWorker' in navigator)) return
  set({ state: navigator.serviceWorker.controller ? 'ready' : 'saving' })
  const { registerSW } = await import('virtual:pwa-register')
  const update = registerSW({ immediate: true, onOfflineReady: () => set({ state: 'ready' }), onNeedRefresh: () => set({ update: () => void update(true) }), onRegisterError: () => set({ state: 'off' }) })
  void navigator.serviceWorker.ready.then(() => set({ state: 'ready' }))
}
