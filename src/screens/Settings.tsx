import { useEffect, useState } from 'react'
import { cloudEmail, signIn, signOut, syncNow, useCloud } from '../lib/cloud'
import { useOffline } from '../lib/offline'
import { useStore } from '../lib/store'
import { Head, Help } from '../ui/parts'

export function Settings() {
  const cloud = useCloud(), s = useStore(), offline = useOffline(), [mail, setMail] = useState(''), [pass, setPass] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [kept, setKept] = useState<boolean | null>(null)
  useEffect(() => { void navigator.storage?.persisted?.().then(setKept) }, [])
  const waiting = s.events.filter(e => !e.synced).length
  const text = { off: 'Sync is not set up yet. Your progress is saved on this device only.', 'signed-out': 'Sign in to share progress between your phone and laptop.', syncing: 'Syncing…', synced: `Synced as ${cloudEmail()}.`, waiting: `${waiting} changes are saved here and will sync when you are online.`, 'other-account': 'This device has progress from another account. Sign in with that account.', refused: 'This account is not on the allowed list. Check step 4 in docs/DEPLOY.md.' }[cloud]
  return <div className="page"><Head title="Settings" /><div className="settings">
    <section><h2>Reading help</h2><p>These also sit behind “Aa” in every lesson.</p><Help /></section>
    <section><h2>Offline</h2><p>{{ ready: 'Ready. The app and every lesson open without internet.', saving: 'Saving the app for offline use…', off: 'Offline use starts after you host the app and open it once.' }[offline.state]}</p>
      {!s.saved && <p className="warn">This browser is not saving progress. Leave private browsing, or free some storage.</p>}
      {kept === false && offline.state !== 'off' && <button type="button" onClick={async () => setKept(await navigator.storage.persist())}>Ask the browser to keep my data</button>}{kept && <p>Your browser will keep this data.</p>}</section>
    <section><h2>Sync</h2><p role="status">{text}</p>
      {cloud === 'signed-out' && <form onSubmit={async e => { e.preventDefault(); setBusy(true); setNote(await signIn(mail, pass)); setBusy(false); setPass('') }}><label>Email<input type="email" autoComplete="username" required value={mail} onChange={e => setMail(e.target.value)} /></label><label>Password<input type="password" autoComplete="current-password" required value={pass} onChange={e => setPass(e.target.value)} /></label><button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button><p role="alert">{note}</p></form>}
      {cloud !== 'off' && cloud !== 'signed-out' && <div className="row"><button type="button" onClick={() => void syncNow()}>Sync now</button><button type="button" onClick={() => void signOut()}>Sign out</button></div>}</section>
    <section><h2>Listening clips</h2><p>{s.files.length ? `${s.files.length} clips are on this device.` : 'No 3A clips on this device yet.'}</p><a className="back" href="#listening">Open Listening to add or play them</a></section>
    <section className="credits"><h2>Credits</h2><p>Stroke order: KanjiVG by Ulrich Apel, CC BY-SA 3.0, points resampled. Computer voices: VOICEVOX:四国めたん and VOICEVOX:玄野武宏. Fonts: BIZ UDPGothic and M PLUS Rounded 1c (OFL).</p></section></div></div>
}
