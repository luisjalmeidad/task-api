const Database = require('better-sqlite3');
const path = require('path');
const { initSchema } = require('./schema');

const db = new Database(path.join(__dirname, '../../tasks.db'));

// Habilitar WAL mode para mejor performance en lecturas concurrentes
db.pragma('journal_mode = WAL');

// Inicializar schema al arrancar
initSchema(db);

module.exports = db;
