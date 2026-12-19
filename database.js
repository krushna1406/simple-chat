const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'chatpulse.db'));

db.exec(`
   CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room TEXT NOT NULL,
      name TEXT NOT NULL,
      text TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
   );

   CREATE TABLE IF NOT EXISTS presence_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id TEXT NOT NULL,
      name TEXT NOT NULL,
      event TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
   );
`);

module.exports = db;
