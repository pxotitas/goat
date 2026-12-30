import { createClient } from 'npm:@supabase/supabase-js@2';

const ORIGINS = [
  /^https:\/\/goat-fps(-[a-z0-9-]+-pxotitas)?\.vercel\.app$/,
  /^http:\/\/(localhost|127\.0\.0\.1):\d+$/,
];
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function hash(text: string): Promise<string> {
  const salted = new TextEncoder().encode(Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') + text);
  const digest = await crypto.subtle.digest('SHA-256', salted);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (request) => {
  const origin = request.headers.get('origin') ?? '';
  const allowed = ORIGINS.some((pattern) => pattern.test(origin));
  const headers = {
    'access-control-allow-origin': allowed ? origin : 'null',
    'access-control-allow-headers': 'content-type, apikey, x-client-info',
    'access-control-allow-methods': 'POST',
    'content-type': 'application/json',
    vary: 'origin',
  };
  const answer = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), { status, headers });

  if (request.method === 'OPTIONS') return new Response(null, { status: allowed ? 204 : 403, headers });
  if (request.method !== 'POST' || !allowed) return answer(403, { error: 'pedido recusado.' });

  const keyId = Deno.env.get('TURN_KEY_ID');
  const keySecret = Deno.env.get('TURN_KEY_SECRET');
  if (!keyId || !keySecret) return answer(503, { error: 'TURN ainda não está configurado.' });

  const ip = request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'sem-ip';
  const { error: limited } = await admin.rpc('count_turn_credentials', { ip_hash: await hash(ip) });
  if (limited) return answer(limited.code === 'P0001' ? 429 : 503, { error: 'não foi possível liberar o relay agora.' });

  const response = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${keyId}/credentials/generate-ice-servers`, {
    method: 'POST',
    headers: { authorization: `Bearer ${keySecret}`, 'content-type': 'application/json' },
    body: JSON.stringify({ ttl: 43200 }),
  }).catch(() => null);
  if (!response?.ok) return answer(502, { error: 'o servidor TURN não respondeu.' });

  const credentials = await response.json().catch(() => null) as { iceServers?: RTCIceServer[] } | null;
  if (!credentials?.iceServers?.length) return answer(502, { error: 'o servidor TURN devolveu uma resposta inválida.' });
  return answer(200, { iceServers: credentials.iceServers });
});
