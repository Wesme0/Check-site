import { DatabaseSync } from 'node:sqlite';
import { readFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';

const dataDir = path.join(process.cwd(), 'local-data');
mkdirSync(dataDir, { recursive: true });
export const db = globalThis.__eventhubDb ??= new DatabaseSync(path.join(dataDir, 'users.sqlite'));
db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');
db.exec(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    firstname TEXT NOT NULL,
    lastname TEXT NOT NULL,
    email TEXT NOT NULL COLLATE NOCASE UNIQUE,
    password TEXT NOT NULL
)`);

const seeded = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'seed_status'").get();
if (!seeded) {
    const users = JSON.parse(readFileSync(path.join(process.cwd(), 'src/data/users.json'), 'utf8'));
    db.exec('BEGIN');
    try {
        const insert = db.prepare('INSERT OR IGNORE INTO users (id, firstname, lastname, email, password) VALUES (?, ?, ?, ?, ?)');
        for (const user of users) insert.run(String(user.id), user.firstname, user.lastname, user.email, user.password);
        db.exec('CREATE TABLE seed_status (version INTEGER NOT NULL); INSERT INTO seed_status VALUES (1); COMMIT');
    } catch (error) {
        db.exec('ROLLBACK');
        throw error;
    }
}

// Demo credentials: disabled by default. Never hardcode a known password into the app
// on every fresh database — it is a backdoor. Opt in with EVENTFLOW_DEMO_USER=1 only
// when a local demo account is genuinely wanted.
if (process.env.EVENTFLOW_DEMO_USER === '1' && !db.prepare('SELECT id FROM users WHERE email = ? COLLATE NOCASE').get('test-local@example.com')) {
    db.prepare('INSERT OR IGNORE INTO users (id, firstname, lastname, email, password) VALUES (?, ?, ?, ?, ?)')
        .run('demo-local', 'Тестовый', 'Пользователь', 'test-local@example.com', bcrypt.hashSync('testpass123', 12));
}

export function allUsers() { return db.prepare('SELECT * FROM users').all(); }
export function userByEmail(email) { return db.prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE').get(email); }
export function userById(id) { return db.prepare('SELECT * FROM users WHERE id = ?').get(String(id)); }
export function createUser(user) { db.prepare('INSERT INTO users (id, firstname, lastname, email, password) VALUES (?, ?, ?, ?, ?)').run(user.id, user.firstname, user.lastname, user.email, user.password); }
export function deleteUser(id) {
    db.exec('BEGIN IMMEDIATE');
    try {
        if (db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='registrations'").get()) {
            db.prepare('DELETE FROM registrations WHERE user_id = ?').run(String(id));
        }
        db.prepare('DELETE FROM users WHERE id = ?').run(String(id));
        db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
}
