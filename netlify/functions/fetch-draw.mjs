import { LUTRIJA_URL, findLatestDraw, toDraw, checkDraw } from '../../js/parse.js';
import { json, pinOk, save } from '../lib/shared.mjs';

export default async (req) => {
  if (req.method !== 'POST') {
    return json({ error: 'Metoda nije podržana.' }, 405);
  }
  if (!pinOk(req)) {
    return json({ error: 'Pogrešan PIN.' }, 401);
  }

  let html;
  try {
    const res = await fetch(LUTRIJA_URL, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) {
      return json({ error: 'lutrija.hr je vratila HTTP ' + res.status + '. Spremljeni brojevi su ostali.' }, 502);
    }
    html = await res.text();
  } catch (e) {
    return json({ error: 'Ne mogu dohvatiti lutrija.hr. Spremljeni brojevi su ostali.' }, 502);
  }

  const node = findLatestDraw(html);
  if (!node) {
    return json({ error: 'lutrija.hr nije vratila rezultate (možda captcha). Spremljeni brojevi su ostali.' }, 502);
  }
  const result = checkDraw(toDraw(node));
  if (result.errors.length) {
    return json({ error: 'Rezultati s lutrija.hr nisu ispravni. ' + result.errors.join(' ') }, 502);
  }
  return json(await save(result.draw, 'lutrija'));
};

export const config = { path: '/api/fetch-draw' };
