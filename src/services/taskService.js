const { v4: uuidv4 } = require('uuid');
const fetch = require('node-fetch');
const db = require('../db/connection');

function toDTO(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    completed: row.completed === 1,
    userId: row.userId,
    createdAt: row.createdAt,
  };
}

function getAll(userId) {
  const rows = db
    .prepare(
      'SELECT * FROM tasks WHERE userId = ? ORDER BY createdAt DESC',
    )
    .all(userId);
  return rows.map(toDTO);
}

function create(userId, { title, description }) {
  if (!title || title.trim() === '') {
    const error = new Error('El campo title es requerido');
    error.statusCode = 400;
    throw error;
  }

  const task = {
    id: uuidv4(),
    title: title.trim(),
    description: description ? description.trim() : '',
    completed: 0,
    userId,
    createdAt: new Date().toISOString(),
  };

  db.prepare(
    `
    INSERT INTO tasks (id, title, description, completed, userId, createdAt)
    VALUES (@id, @title, @description, @completed, @userId, @createdAt)
  `,
  ).run(task);

  return toDTO(task);
}

function update(taskId, userId, fields) {
  // Verificar ownership
  const existing = db
    .prepare('SELECT * FROM tasks WHERE id = ? AND userId = ?')
    .get(taskId, userId);
  if (!existing) {
    const error = new Error('Tarea no encontrada');
    error.statusCode = 404;
    throw error;
  }

  // Solo actualizar los campos permitidos que vengan en el body
  const allowedFields = ['title', 'description', 'completed'];
  const updates = {};

  for (const field of allowedFields) {
    if (fields[field] !== undefined) {
      if (
        field === 'title' &&
        (!fields[field] || fields[field].trim() === '')
      ) {
        const error = new Error('El campo title no puede estar vacío');
        error.statusCode = 400;
        throw error;
      }
      updates[field] =
        field === 'completed'
          ? fields[field]
            ? 1
            : 0
          : field === 'title'
            ? fields[field].trim()
            : fields[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    const error = new Error(
      'No se enviaron campos válidos para actualizar',
    );
    error.statusCode = 400;
    throw error;
  }

  const setClauses = Object.keys(updates)
    .map((k) => `${k} = @${k}`)
    .join(', ');
  db.prepare(
    `UPDATE tasks SET ${setClauses} WHERE id = @id AND userId = @userId`,
  ).run({ ...updates, id: taskId, userId });

  const updated = db
    .prepare('SELECT * FROM tasks WHERE id = ?')
    .get(taskId);
  return toDTO(updated);
}

function remove(taskId, userId) {
  const existing = db
    .prepare('SELECT * FROM tasks WHERE id = ? AND userId = ?')
    .get(taskId, userId);
  if (!existing) {
    const error = new Error('Tarea no encontrada');
    error.statusCode = 404;
    throw error;
  }

  db.prepare('DELETE FROM tasks WHERE id = ? AND userId = ?').run(
    taskId,
    userId,
  );
  return { deleted: true, id: taskId };
}

async function importFromExternal(userId) {
  let todos;
  try {
    const response = await fetch(
      'https://jsonplaceholder.typicode.com/todos',
    );
    if (!response.ok)
      throw new Error('La API externa respondió con error');
    todos = await response.json();
  } catch (err) {
    const error = new Error('Error al conectar con la API externa');
    error.statusCode = 502;
    throw error;
  }
  

  // admin mapea a userId: 1 en la API externa
  const filtered = todos.filter((t) => t.userId === 1).slice(0, 5);

  const insertMany = db.transaction((tasks) => {
    const stmt = db.prepare(`
      INSERT INTO tasks (id, title, description, completed, userId, createdAt)
      VALUES (@id, @title, @description, @completed, @userId, @createdAt)
    `);
    for (const task of tasks) {
      stmt.run(task);
    }
  });

  // Obtener títulos existentes del usuario para evitar duplicados
  const existingTitles = new Set(
    db
      .prepare('SELECT title FROM tasks WHERE userId = ?')
      .all(userId)
      .map((r) => r.title),
  );

  const toInsert = filtered
    .filter((t) => !existingTitles.has(t.title))
    .map((t) => ({
      id: uuidv4(),
      title: t.title,
      description: '',
      completed: t.completed ? 1 : 0,
      userId,
      createdAt: new Date().toISOString(),
    }));

  if (toInsert.length === 0) {
    return {
      imported: 0,
      tasks: [],
      message: 'Todas las tareas ya fueron importadas anteriormente',
    };
  }

  try {
  insertMany(toInsert)
  console.log('inserción completada')
} catch (err) {
  console.log('error en inserción:', err.message)
}
  console.log({ toInsert: toInsert.length, first: toInsert[0] })
  return {
    imported: toInsert.length,
    tasks: toInsert.map(toDTO),
  };
}

module.exports = {
  getAll,
  create,
  update,
  remove,
  importFromExternal,
};
