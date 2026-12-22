// A small stand-in for Supabase, used only by e2e/sync.spec.ts.
import { createServer } from 'node:http'
const clips = new Map(), events = [], settings = new Map(), user = { id: '00000000-0000-4000-8000-000000000001', email: 'test@example.com', aud: 'authenticated', role: 'authenticated' }
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url')
createServer(async (q, r) => {
  const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'content-type': 'application/json' }
  const parts = []; for await (const c of q) parts.push(c); const raw = Buffer.concat(parts); let body = raw.toString()
  const send = (code, x) => { r.writeHead(code, h); r.end(x === undefined ? '' : JSON.stringify(x)) }, u = new URL(q.url, 'http://x')
  if (q.method === 'OPTIONS') return send(200)
  if (u.pathname === '/auth/v1/token') { const exp = Math.floor(Date.now() / 1000) + 3600; return send(200, { access_token: `${b64({ alg: 'HS256' })}.${b64({ sub: user.id, exp })}.x`, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'r', user }) }
  if (u.pathname.startsWith('/auth')) return send(200, user)
  if (u.pathname.startsWith('/storage/v1/object/')) {
    if (!q.headers.authorization?.includes('.')) return send(400, { message: 'signed out' })
    if (u.pathname.endsWith('/list/clips')) return send(200, [...clips.keys()].map(k => ({ name: k.split('/')[1] })))
    const path = u.pathname.split('/clips/')[1]
    if (q.method === 'POST') { const f = [...(await new Response(raw, { headers: { 'content-type': q.headers['content-type'] } }).formData()).values()].find(v => typeof v !== 'string'); clips.set(path, Buffer.from(await f.arrayBuffer())); return send(200, { Key: path, Id: path }) }
    r.writeHead(clips.has(path) ? 200 : 400, { ...h, 'content-type': 'audio/mpeg' }); return r.end(clips.get(path))
  }
  const list = u.pathname.endsWith('/events')
  if (q.method === 'POST') {
    for (const x of JSON.parse(body)) if (list) { if (!events.some(e => e.id === x.id)) events.push({ ...x, server_seq: events.length + 1 }) } else if (!settings.has(x.key) || settings.get(x.key).updated_at < x.updated_at) settings.set(x.key, x)
    return send(201)
  }
  if (!list) return send(200, [...settings.values()])
  const after = Number((u.searchParams.get('server_seq') ?? 'gt.0').slice(3)); send(200, events.filter(e => e.server_seq > after).slice(0, Number(u.searchParams.get('limit') ?? 1000)))
}).listen(5999)
