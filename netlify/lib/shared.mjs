import { getStore } from '@netlify/blobs';

export const store = () => getStore({ name: 'bingo', consistency: 'strong' });

export function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store'
    }
  });
}

export function pinOk(req) {
  const pin = Netlify.env.get('BINGO_PIN');
  return Boolean(pin) && req.headers.get('x-bingo-pin') === pin;
}

export async function save(draw, source) {
  const record = { ...draw, source, savedAt: Math.floor(Date.now() / 1000) };
  await store().setJSON('latest', record);
  return record;
}
