import { getStore } from '@netlify/blobs';
import type { Context } from '@netlify/server';
import { getDatabase } from '../../db/index.js';
import { rsvps } from '../../db/schema.js';
import { wedding } from '../../public/wedding.mjs';

const eventIds = new Set(wedding.events.map(event => event.id));
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

class RequestError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

function respond(body: object, status = 201, extraHeaders: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...extraHeaders } });
}

async function readBounded(request: Request, maxBytes: number) {
  const oversized = () => new RequestError(413, 'This submission is too large.');
  if (Number(request.headers.get('content-length')) > maxBytes) throw oversized();
  if (!request.body) throw new RequestError(400, 'Nothing was submitted.');
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw oversized();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

function clean(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

async function saveRsvp(request: Request) {
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    throw new RequestError(415, 'Please use the invitation’s RSVP form.');
  }
  const bytes = await readBounded(request, 8192);
  let data;
  try { data = JSON.parse(new TextDecoder().decode(bytes)); }
  catch { throw new RequestError(400, 'This reply could not be read.'); }
  if (!data || typeof data !== 'object' || Array.isArray(data) || clean(data.website)) {
    throw new RequestError(400, 'This reply could not be accepted.');
  }

  const id = clean(data.id);
  const name = clean(data.name);
  const email = clean(data.email).toLowerCase();
  const attendance = data.attendance;
  const note = clean(data.note);
  const guests = attendance === 'yes' ? data.guests : 0;
  const events = attendance === 'yes' && Array.isArray(data.events) ? [...new Set<unknown>(data.events)] : [];

  if (!uuidPattern.test(id) || !name || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new RequestError(400, 'Please enter a name and a valid email address.');
  }
  if (attendance !== 'yes' && attendance !== 'no') {
    throw new RequestError(400, 'Please tell us if you can attend.');
  }
  if (attendance === 'yes' && (!Number.isInteger(guests) || guests < 1 || guests > 6 || !events.length || events.length > eventIds.size || events.some(event => typeof event !== 'string' || !eventIds.has(event)))) {
    throw new RequestError(400, 'Please choose at least one event and a guest count from 1 to 6.');
  }
  if (note.length > 500 || [name, email, note].some(field => field.includes('\u0000'))) {
    throw new RequestError(400, 'Please check your reply and keep your note under 500 characters.');
  }

  await getDatabase().insert(rsvps).values({ id, name, email, attendance, guests, events: events as string[], note }).onConflictDoNothing({ target: rsvps.id });
  return respond({ ok: true });
}

async function savePhoto(request: Request, context: Context) {
  const id = request.headers.get('x-photo-id') ?? '';
  if (!uuidPattern.test(id) || request.headers.get('content-type') !== 'image/jpeg') {
    throw new RequestError(415, 'Please upload photos using the invitation’s photo form.');
  }
  const bytes = await readBounded(request, 3_000_000);
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff || bytes.at(-2) !== 0xff || bytes.at(-1) !== 0xd9) {
    throw new RequestError(415, 'This photo could not be read as a JPEG.');
  }

  const store = getStore(context.deploy.context === 'production' ? 'wedding-photos' : 'wedding-photos-preview');
  await store.set(`${id.toLowerCase()}.jpg`, new Blob([bytes], { type: 'image/jpeg' }));
  return respond({ ok: true });
}

export default async function handleRequest(request: Request, context: Context) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, '');
  if (path !== '/api/rsvp' && path !== '/api/photos') return respond({ error: 'Not found.' }, 404);
  if (request.method !== 'POST') return respond({ error: 'Method not allowed.' }, 405, { Allow: 'POST' });
  const origin = request.headers.get('origin');
  if (request.headers.get('sec-fetch-site') === 'cross-site' || (origin && origin !== url.origin)) {
    return respond({ error: 'Please submit directly from the invitation.' }, 403);
  }

  try {
    return path === '/api/rsvp' ? await saveRsvp(request) : await savePhoto(request, context);
  } catch (error) {
    if (error instanceof RequestError) return respond({ error: error.message }, error.status);
    return respond({ error: 'We couldn’t save this just now. Please try again in a moment.' }, 503);
  }
}
