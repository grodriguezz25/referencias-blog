import Database from 'better-sqlite3';
import path from 'path';

// Define the database path (in the root of the project)
const dbPath = path.join(process.cwd(), 'references.db');

// Initialize the database connection
const db = new Database(dbPath, { verbose: console.log });

// Create tables if they don't exist
const initDb = () => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS saved_references (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      url TEXT UNIQUE NOT NULL,
      source TEXT NOT NULL,
      content TEXT,
      summary TEXT,
      date_added DATETIME DEFAULT CURRENT_TIMESTAMP,
      pubDate DATETIME,
      rating INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS drafts (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      date_created DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sources (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      url TEXT UNIQUE NOT NULL
    );
  `);

  // Insert default sources if empty
  const count = db.prepare('SELECT COUNT(*) as count FROM sources').get();
  if (count.count === 0) {
    const insert = db.prepare('INSERT INTO sources (id, name, url) VALUES (?, ?, ?)');
    insert.run('1', 'Xataka', 'https://feeds.weblogssl.com/xataka2');
    insert.run('2', 'The IPKat', 'https://ipkitten.blogspot.com/feeds/posts/default?alt=rss');
    insert.run('3', 'Daily Tech News Show', 'https://dailytechnewsshow.com/feed/');
  }
};

initDb();

export default db;
