// Gyakorló szerver a Kölcsönkamrához. Indítás: node server/server.mjs
// Csak a memóriában tárol: ha leállítod, minden visszaáll a kezdőállapotra.
// Belépéssel (12. fejezettől): node server/server.mjs --auth
// A kész alkalmazással együtt (13. fejezet): node server/server.mjs --auth --app dist/share-shed/browser
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';

const PORT = 3000;
const DELAY_MS = 400;
const LOAN_DAYS = 14;
const CATEGORIES = ['tool', 'kitchen', 'leisure', 'party'];
const AUTH_ENABLED = process.argv.includes('--auth');
const APP_ROOT = process.argv.includes('--app')
  ? resolve(process.argv[process.argv.indexOf('--app') + 1] ?? '.')
  : null;
const CONTENT_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

// Csak gyakorláshoz! Igazi szerver a jelszót nem tárolja, csak a hashét.
const USERS = [
  { userName: 'gondnok', password: 'kamra123', role: 'caretaker' },
  { userName: 'lakó', password: 'lakas123', role: 'member' },
];
const sessions = new Map();

function inDays(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

let items = [
  {
    id: 1,
    name: 'Ütvefúró',
    description: 'Öt fúrószárral és oldalfogantyúval. A védőszemüveget hozd magaddal.',
    category: 'tool',
    deposit: 8000,
    borrowedUntil: null,
  },
  {
    id: 2,
    name: 'Kihúzható létra',
    description: 'Három részes alumíniumlétra, kihúzva hat méter.',
    category: 'tool',
    deposit: 6000,
    borrowedUntil: inDays(11),
  },
  {
    id: 3,
    name: 'Gofrisütő',
    description: 'Szív alakú gofrikat süt. Használat után csak nedves ruhával töröld át.',
    category: 'kitchen',
    deposit: 3000,
    borrowedUntil: null,
  },
  {
    id: 4,
    name: 'Óriásfazék (30 literes)',
    description: 'Fedővel és merőkanállal. Gulyáshoz, lekvárhoz, forró teához.',
    category: 'kitchen',
    deposit: 2500,
    borrowedUntil: null,
  },
  {
    id: 5,
    name: 'Négyszemélyes sátor',
    description: 'Két hálófülke, közte előtér. A cövekek külön zsákban vannak.',
    category: 'leisure',
    deposit: 12000,
    borrowedUntil: inDays(7),
  },
  {
    id: 6,
    name: 'Szánkó',
    description: 'Kétszemélyes faszánkó, új kötéllel. Ha esik a hó, gyorsan elkel.',
    category: 'leisure',
    deposit: 2000,
    borrowedUntil: null,
  },
  {
    id: 7,
    name: 'Projektor vászonnal',
    description: 'Full HD projektor, két méter széles vászonnal. HDMI-kábel jár hozzá.',
    category: 'party',
    deposit: 15000,
    borrowedUntil: null,
  },
  {
    id: 8,
    name: 'Mosható poharak (50 db)',
    description: 'Félliteres, újrahasználható poharak ládában. Elmosva hozd vissza őket.',
    category: 'party',
    deposit: 1500,
    borrowedUntil: null,
  },
];
let nextId = 9;

class HttpError extends Error {
  constructor(status, title, errors) {
    super(title);
    this.status = status;
    this.errors = errors;
  }
}

function login(data) {
  const user = USERS.find(
    (candidate) => candidate.userName === data?.userName && candidate.password === data?.password,
  );
  if (user === undefined) {
    throw new HttpError(401, 'Hibás felhasználónév vagy jelszó.');
  }

  const token = randomUUID();
  sessions.set(token, user);
  return { token, userName: user.userName, role: user.role };
}

function requireCaretaker(request) {
  if (!AUTH_ENABLED) {
    return;
  }

  const user = sessions.get(request.headers.authorization?.replace('Bearer ', ''));
  if (user === undefined) {
    throw new HttpError(401, 'Ehhez be kell lépned.');
  }
  if (user.role !== 'caretaker') {
    throw new HttpError(403, 'Ezt csak a gondnok teheti meg.');
  }
}

function findItem(id) {
  const item = items.find((candidate) => candidate.id === id);
  if (item === undefined) {
    throw new HttpError(404, 'Nincs ilyen tárgy.');
  }
  return item;
}

function validate(data, ownId) {
  const errors = {};
  const name = typeof data?.name === 'string' ? data.name.trim() : '';
  const description = typeof data?.description === 'string' ? data.description.trim() : '';

  if (name.length < 3) {
    errors.name = 'A név legalább 3 betű legyen.';
  } else if (
    items.some((item) => item.id !== ownId && item.name.toLowerCase() === name.toLowerCase())
  ) {
    errors.name = 'Ilyen nevű tárgy már van a kamrában.';
  }
  if (!CATEGORIES.includes(data?.category)) {
    errors.category = 'Ismeretlen kategória.';
  }
  if (!Number.isInteger(data?.deposit) || data.deposit < 0) {
    errors.deposit = 'A kaució nem negatív egész szám.';
  }
  if (Object.keys(errors).length > 0) {
    throw new HttpError(400, 'Hibás adatok.', errors);
  }

  return { name, description, category: data.category, deposit: data.deposit };
}

async function readJson(request) {
  let text = '';
  for await (const chunk of request.setEncoding('utf8')) {
    text += chunk;
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, 'A kérés törzse nem érvényes JSON.');
  }
}

async function handle(request) {
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname === '/api/login' && request.method === 'POST') {
    return [200, login(await readJson(request))];
  }

  const [, id, loan] = url.pathname.match(/^\/api\/items(?:\/([^/]+)(\/loan)?)?$/) ?? [];

  if (
    !url.pathname.startsWith('/api/items') ||
    (url.pathname !== '/api/items' && id === undefined)
  ) {
    throw new HttpError(404, 'Nincs ilyen végpont.');
  }

  const route = `${request.method} /items${id === undefined ? '' : '/:id'}${loan ?? ''}`;
  switch (route) {
    case 'GET /items': {
      const category = url.searchParams.get('category');
      return [200, items.filter((item) => category === null || item.category === category)];
    }
    case 'POST /items': {
      requireCaretaker(request);
      const item = { id: nextId, ...validate(await readJson(request)), borrowedUntil: null };
      nextId++;
      items.push(item);
      return [201, item];
    }
    case 'GET /items/:id':
      return [200, findItem(Number(id))];
    case 'PUT /items/:id': {
      requireCaretaker(request);
      const item = findItem(Number(id));
      return [200, Object.assign(item, validate(await readJson(request), item.id))];
    }
    case 'DELETE /items/:id': {
      requireCaretaker(request);
      const item = findItem(Number(id));
      if (item.borrowedUntil !== null) {
        throw new HttpError(409, 'Kölcsönadott tárgyat nem lehet törölni.');
      }
      items = items.filter((candidate) => candidate !== item);
      return [204];
    }
    case 'POST /items/:id/loan': {
      const item = findItem(Number(id));
      if (item.borrowedUntil !== null) {
        throw new HttpError(409, 'Ezt a tárgyat közben más elvitte.');
      }
      item.borrowedUntil = inDays(LOAN_DAYS);
      return [200, item];
    }
    case 'DELETE /items/:id/loan': {
      const item = findItem(Number(id));
      item.borrowedUntil = null;
      return [200, item];
    }
    default:
      throw new HttpError(405, 'Ezt a műveletet a végpont nem ismeri.');
  }
}

async function sendAppFile(url, response) {
  try {
    const path = decodeURIComponent(new URL(url, 'http://localhost').pathname);
    const isPage = extname(path) === '';
    const file = join(APP_ROOT, isPage ? 'index.html' : path);
    if (!file.startsWith(APP_ROOT + sep)) {
      throw new Error('A fájl a mappán kívül van.');
    }
    const content = await readFile(file);
    response.writeHead(200, {
      'Content-Type': CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
    });
    response.end(content);
  } catch {
    response.writeHead(404);
    response.end();
  }
}

createServer(async (request, response) => {
  if (APP_ROOT !== null && !request.url.startsWith('/api')) {
    await sendAppFile(request.url, response);
    return;
  }

  await new Promise((resolve) => setTimeout(resolve, DELAY_MS));

  let status;
  let body;
  try {
    [status, body] = await handle(request);
  } catch (error) {
    if (!(error instanceof HttpError)) {
      console.error(error);
    }
    status = error.status ?? 500;
    body = {
      title: error.status ? error.message : 'Hiba a szerveren.',
      status,
      errors: error.errors,
    };
  }

  console.log(`${request.method} ${request.url} -> ${status}`);
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(body === undefined ? undefined : JSON.stringify(body));
}).listen(PORT, 'localhost', () => {
  const path = APP_ROOT === null ? '/api/items' : '';
  console.log(`A szerver fut: http://localhost:${PORT}${path}`);
});
