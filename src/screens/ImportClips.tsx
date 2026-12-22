import { useState } from 'react'
import { importClips, useClips } from '../lib/clips'
import { useCloud } from '../lib/cloud'
export function ImportClips() {
  const [note, setNote] = useState(''), [busy, setBusy] = useState(false), cloud = useCloud(), c = useClips(), signedIn = cloud !== 'off' && cloud !== 'signed-out'
  const take = async (files: File[]) => {
    if (!files.length) return; setBusy(true); setNote('Looking for clips')
    try { const n = await importClips(files, setNote); setNote(n ? `${n} clips saved and sorted by lesson.` : 'No clips found. Choose N5_listening_labeled.zip or N4_listening_labeled.zip.') }
    catch (e) { setNote((e as Error).message === 'storage' ? 'There is not enough free space on this device for all clips.' : 'That file could not be opened. Try again, or choose the MP3 files.') }
    setBusy(false)
  }
  return <div className="import"><p><b>Add your 3A clips once.</b> Choose <b>N5_listening_labeled.zip</b> and <b>N4_listening_labeled.zip</b>. They are sorted by lesson for you.</p>
    <p>{signedIn ? 'They are also saved in your private storage, so your other devices get them.' : 'They stay on this device until you sign in to sync. Then your other devices get them too.'}</p>
    <label className={busy ? 'busy' : ''}><input type="file" multiple accept=".zip,.mp3,audio/mpeg,application/zip" disabled={busy} onChange={e => { const list = [...e.target.files ?? []]; e.target.value = ''; void take(list) }} />{busy ? 'Saving…' : 'Choose files'}</label>
    <p role="status">{note}</p>{c.busy && <p>{c.busy === 'uploading' ? `Uploading to your private storage, ${c.left} left. Keep the app open.` : `Downloading clips, ${c.left} left.`}</p>}{c.error && <p className="warn">Clips: {c.error} The app will try again.</p>}</div>
}
