import { drizzle } from 'drizzle-orm/netlify-db';
import * as schema from './schema.js';

const connect = () => drizzle({ schema });
let db: ReturnType<typeof connect> | undefined;

export const getDatabase = () => db ??= connect();
