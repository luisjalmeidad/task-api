function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      completed INTEGER NOT NULL DEFAULT 0,
      userId TEXT NOT NULL,
      createdAt TEXT NOT NULL
    )
  `);
}

module.exports = { initSchema };
