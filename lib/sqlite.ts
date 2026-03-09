import fs from 'fs'
import path from 'path'
import Database from 'better-sqlite3'

const dataDir = path.join(process.cwd(), 'data')
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true })

const dbPath = path.join(dataDir, 'namer.db')
const db = new Database(dbPath)

// create table for documents
db.prepare(
  `CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT,
    content TEXT,
    embedding TEXT,
    created_at TEXT
  )`
).run()

export function insertDocument(filename: string, content: string, embedding: number[]) {
  const stmt = db.prepare('INSERT INTO documents (filename, content, embedding, created_at) VALUES (?, ?, ?, ?)')
  const info = stmt.run(filename, content, JSON.stringify(embedding), new Date().toISOString())
  return info.lastInsertRowid
}

export function getAllDocuments() {
  const stmt = db.prepare('SELECT id, filename, content, embedding, created_at FROM documents')
  return stmt.all()
}

export default db
