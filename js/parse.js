export const GAME_ID = 7000;
export const LUTRIJA_URL = 'https://www.lutrija.hr/hl/rezultati/bingo';

function extractObject(text, start) {
  var depth = 0;
  var inString = false;
  var escaped = false;
  for (var i = start; i < text.length; i++) {
    var c = text.charAt(i);
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (c === '\\') {
        escaped = true;
      } else if (c === '"') {
        inString = false;
      }
      continue;
    }
    if (c === '"') {
      inString = true;
    } else if (c === '{') {
      depth++;
    } else if (c === '}') {
      depth--;
      if (depth === 0) {
        return text.slice(start, i + 1);
      }
    }
  }
  return null;
}

function collectDraws(node, out) {
  if (!node || typeof node !== 'object') {
    return;
  }
  if (Array.isArray(node)) {
    for (var i = 0; i < node.length; i++) {
      collectDraws(node[i], out);
    }
    return;
  }
  if (node.gameId === GAME_ID && Array.isArray(node.results) && Array.isArray(node.results[0])) {
    out.push(node);
  }
  for (var key in node) {
    if (Object.prototype.hasOwnProperty.call(node, key)) {
      collectDraws(node[key], out);
    }
  }
}

function parseFromSettings(html) {
  var marker = 'const settings=';
  var at = html.indexOf(marker);
  if (at === -1) {
    return [];
  }
  var start = html.indexOf('{', at);
  var json = extractObject(html, start);
  if (!json) {
    return [];
  }
  var out = [];
  collectDraws(JSON.parse(json), out);
  return out;
}

function parseFallback(html) {
  var out = [];
  var re = /"gameId":7000[,}]/g;
  var match;
  while ((match = re.exec(html))) {
    var start = html.lastIndexOf('{', match.index);
    while (start > 0) {
      var candidate = extractObject(html, start);
      if (candidate && candidate.length > match.index - start) {
        try {
          collectDraws(JSON.parse(candidate), out);
        } catch (e) {}
        break;
      }
      start = html.lastIndexOf('{', start - 1);
    }
  }
  return out;
}

export function findLatestDraw(html) {
  var draws = [];
  try {
    draws = parseFromSettings(html);
  } catch (e) {
    draws = [];
  }
  if (!draws.length) {
    draws = parseFallback(html);
  }
  var best = null;
  for (var i = 0; i < draws.length; i++) {
    if (!best || draws[i].drawTime > best.drawTime) {
      best = draws[i];
    }
  }
  return best;
}

export function toDraw(node) {
  return {
    drawNumber: node.drawNumber,
    drawTime: node.drawTime,
    numbers: node.results[0].slice()
  };
}

export function parseNumbers(text) {
  return String(text || '')
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map(Number);
}

export function checkDraw(input) {
  var errors = [];
  var drawNumber = Number(input && input.drawNumber);
  var drawTime = Number(input && input.drawTime);
  var numbers = input && Array.isArray(input.numbers) ? input.numbers.map(Number) : [];

  if (!Number.isInteger(drawNumber) || drawNumber < 1) {
    errors.push('Kolo mora biti pozitivan cijeli broj.');
  }
  if (!Number.isFinite(drawTime) || drawTime <= 0) {
    errors.push('Nedostaje datum i vrijeme.');
  }
  var bad = numbers.filter(function (n) {
    return !Number.isInteger(n) || n < 1 || n > 90;
  });
  if (bad.length) {
    errors.push('Brojevi izvan raspona 1–90: ' + bad.join(', '));
  }
  var seen = {};
  var dupes = [];
  numbers.forEach(function (n) {
    if (seen[n] && dupes.indexOf(n) === -1) {
      dupes.push(n);
    }
    seen[n] = true;
  });
  if (dupes.length) {
    errors.push('Ponovljeni brojevi: ' + dupes.join(', '));
  }
  if (numbers.length < 15 || numbers.length > 90) {
    errors.push('Treba od 15 do 90 brojeva, sada ih je ' + numbers.length + '.');
  }

  if (errors.length) {
    return { errors: errors };
  }
  return {
    errors: [],
    draw: {
      drawId: String(drawNumber),
      drawNumber: drawNumber,
      drawTime: drawTime,
      numbers: numbers
    }
  };
}
