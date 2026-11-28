import { checkDraw } from '../../js/parse.js';
import { store, json, pinOk, save } from '../lib/shared.mjs';

export default async (req) => {
  if (req.method === 'GET') {
    const latest = await store().get('latest', { type: 'json' });
    return latest ? json(latest) : json({ error: 'Još nema unesenih brojeva.' }, 404);
  }

  if (req.method === 'POST') {
    if (!pinOk(req)) {
      return json({ error: 'Pogrešan PIN.' }, 401);
    }
    let body;
    try {
      body = await req.json();
    } catch (e) {
      return json({ error: 'Neispravan zahtjev.' }, 400);
    }
    const result = checkDraw(body);
    if (result.errors.length) {
      return json({ error: result.errors.join(' ') }, 400);
    }
    return json(await save(result.draw, 'manual'));
  }

  return json({ error: 'Metoda nije podržana.' }, 405);
};

export const config = { path: '/api/draw' };
