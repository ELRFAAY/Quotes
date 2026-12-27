// Password gate for Cloudflare Pages (no Zero Trust, no payment card).
// The password is the APP_PASS secret set in the Pages project; without it nothing is served.
const OPEN = /^\/(pwa\/icon-\d+\.png|manifest\.webmanifest)$/;   // needed by "add to home screen"; nothing private
const token = async pass => btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('questra:' + pass)))));
const page = (msg, status) => new Response(`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>عالم التبريد</title><link rel="apple-touch-icon" href="/pwa/icon-180.png"><link rel="icon" href="/pwa/icon-192.png">
<body style="font-family:sans-serif;max-width:320px;margin:20vh auto;padding:16px;text-align:center"><h3>${msg}</h3>
<form method="post" action="/login"><input name="p" type="password" autocomplete="current-password" style="width:100%;font-size:18px;padding:10px;box-sizing:border-box"><button style="width:100%;font-size:18px;padding:10px;margin-top:10px">دخول</button></form>`,
  { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/_worker.js') return new Response('Not found', { status: 404 });
    if (!env.APP_PASS) return new Response('Locked: APP_PASS is not set', { status: 503 });
    if (OPEN.test(url.pathname)) return env.ASSETS.fetch(req);
    const good = await token(env.APP_PASS);
    if (url.pathname === '/login' && req.method === 'POST') {
      const p = (await req.formData()).get('p') || '';
      if (await token(p) !== good) { await new Promise(r => setTimeout(r, 1500)); return page('كلمة السر غلط', 401); }
      return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': `q=${good}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax` } });
    }
    const got = (req.headers.get('cookie') || '').split(/;\s*/).includes('q=' + good);
    return got ? env.ASSETS.fetch(req) : page('اكتب كلمة السر', 401);
  }
};
