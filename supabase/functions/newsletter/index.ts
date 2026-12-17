const SITE = 'https://gamedevsuperpowers.com';
const API = 'https://api.millionsend.com';
const FROM = 'GameDev Superpowers <hello@news.gamedevsuperpowers.com>';
const LINK_DAYS = 7;
const ORIGINS = [SITE, 'http://localhost:4321'];

const env = (name: string) => {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing ${name}`);
  return value;
};

const encoder = new TextEncoder();
const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = (text: string) =>
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function sign(payload: string) {
  const key = await crypto.subtle.importKey(
    'raw', encoder.encode(env('NEWSLETTER_SIGNING_SECRET')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  return b64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(payload))));
}

async function sha256(text: string) {
  return b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text))));
}

function sameText(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function makeToken(email: string, issuedAt: number) {
  const payload = b64url(encoder.encode(JSON.stringify({ e: email, t: issuedAt })));
  return `${payload}.${await sign(payload)}`;
}

async function readToken(token: string) {
  const [payload, signature] = token.split('.');
  if (!payload || !signature || !sameText(signature, await sign(payload))) return null;
  const { e, t } = JSON.parse(new TextDecoder().decode(fromB64url(payload)));
  if (typeof e !== 'string' || Date.now() - t > LINK_DAYS * 86_400_000) return null;
  return e;
}

function millionsend(method: string, path: string, body?: unknown, idempotencyKey?: string) {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${env('MILLIONSEND_API_KEY')}`,
    'Content-Type': 'application/json',
  };
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  return fetch(`${API}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

function confirmEmail(link: string) {
  const text = [
    'Confirm your subscription to GameDev Superpowers.',
    '',
    `Open this link to confirm: ${link}`,
    '',
    'You will get an email when new lessons, case studies and plugin skills ship. Every email has a one-click unsubscribe link.',
    '',
    `If you did not ask for this, ignore this email and nothing happens. The link stops working in ${LINK_DAYS} days.`,
  ].join('\n');
  const html = `<!doctype html><html><body style="margin:0;background:#0f1312;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;color:#e8ece9">
<table role="presentation" width="100%" style="max-width:520px;margin:0 auto"><tr><td>
<p style="margin:0 0 24px;font-size:18px;font-weight:bold;color:#ff8a57">GameDev Superpowers</p>
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.3;color:#e8ece9">Confirm your subscription</h1>
<p style="margin:0 0 24px;font-size:16px;line-height:1.5">You will get an email when new lessons, case studies and plugin skills ship. Every email has a one-click unsubscribe link.</p>
<p style="margin:0 0 32px"><a href="${link}" style="display:inline-block;background:#f9703a;color:#0f1312;text-decoration:none;font-weight:bold;font-size:16px;padding:12px 20px;border-radius:8px">Yes, subscribe me</a></p>
<p style="margin:0;font-size:13px;line-height:1.5;color:#94a19a">If you did not ask for this, ignore this email and nothing happens. The link stops working in ${LINK_DAYS} days.</p>
</td></tr></table></body></html>`;
  return { subject: 'Confirm your GameDev Superpowers subscription', text, html };
}

async function subscribe(req: Request) {
  const { email, website } = await req.json().catch(() => ({}));
  if (website) return { ok: true };
  const address = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (address.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
    return { ok: false, status: 422, error: 'Enter a valid email address.' };
  }
  const hour = Math.floor(Date.now() / 3_600_000);
  const link = `${env('SUPABASE_URL')}/functions/v1/newsletter?t=${await makeToken(address, hour * 3_600_000)}`;
  const res = await millionsend(
    'POST', '/emails', { from: FROM, to: [address], ...confirmEmail(link) }, await sha256(`${address}:${hour}`),
  );
  if (!res.ok) {
    console.error('send failed', res.status, await res.text());
    return { ok: false, status: 502, error: 'Could not send the confirmation email. Try again later.' };
  }
  return { ok: true };
}

async function confirm(token: string) {
  const email = await readToken(token).catch(() => null);
  if (!email) return `${SITE}/newsletter/?link=expired`;
  const topics = [{ id: env('NEWSLETTER_TOPIC_ID'), subscription: 'opt_in' }];
  const created = await millionsend('POST', '/contacts', { email, unsubscribed: false, topics });
  if (!created.ok) {
    const path = `/contacts/${encodeURIComponent(email)}`;
    const updated = await millionsend('PATCH', path, { unsubscribed: false });
    const joined = await millionsend('PATCH', `${path}/topics`, topics);
    if (!updated.ok || !joined.ok) {
      console.error('confirm failed', created.status, updated.status, joined.status);
      return `${SITE}/newsletter/?link=failed`;
    }
  }
  return `${SITE}/newsletter/confirmed/`;
}

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin') ?? '';
  const cors: Record<string, string> = {
    'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : SITE,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  };
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method === 'GET') {
    const token = new URL(req.url).searchParams.get('t') ?? '';
    return Response.redirect(await confirm(token), 303);
  }
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: cors });
  const result = await subscribe(req);
  return new Response(JSON.stringify(result.ok ? { ok: true } : { error: result.error }), {
    status: result.ok ? 200 : result.status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
});
