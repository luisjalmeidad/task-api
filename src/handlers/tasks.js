const { authenticate } = require('../middleware/authenticate');
const taskService = require('../services/taskService');
const { response } = require('../utils/response');

function log(level, data) {
  console.log(
    JSON.stringify({
      level,
      timestamp: new Date().toISOString(),
      ...data,
    }),
  );
}

module.exports.getAll = async (event) => {
  try {
    const { userId } = authenticate(event);
    const tasks = taskService.getAll(userId);
    log('info', {
      endpoint: 'GET /tasks',
      userId,
      count: tasks.length,
    });
    return response(200, tasks);
  } catch (err) {
    const statusCode = err.statusCode || 500;
    const message = statusCode === 500 ? 'Error interno del servidor' : err.message;
    log('error', { endpoint: 'GET /tasks', error: err.message });
    return response(statusCode, { error: message });
  }
};

module.exports.create = async (event) => {
  try {
    const { userId } = authenticate(event);

    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return response(400, { error: 'El body debe ser JSON válido' });
    }

    const task = taskService.create(userId, body);
    log('info', { endpoint: 'POST /tasks', userId, taskId: task.id });
    return response(201, task);
  } catch (err) {
    const statusCode = err.statusCode || 500;
    const message = statusCode === 500 ? 'Error interno del servidor' : err.message;
    log('error', { endpoint: 'POST /tasks', error: err.message });
    return response(statusCode, { error: message });
  }
};

module.exports.update = async (event) => {
  try {
    const { userId } = authenticate(event);

    const taskId = event.pathParameters && event.pathParameters.id;
    if (!taskId)
      return response(400, { error: 'ID de tarea requerido' });

    // Validar formato UUID
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(taskId))
      return response(400, {
        error: 'El ID de tarea no tiene un formato válido',
      });

    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return response(400, { error: 'El body debe ser JSON válido' });
    }

    const task = taskService.update(taskId, userId, body);
    log('info', { endpoint: 'PATCH /tasks/:id', userId, taskId });
    return response(200, task);
  } catch (err) {
    const statusCode = err.statusCode || 500;
    const message = statusCode === 500 ? 'Error interno del servidor' : err.message;
    log('error', {
      endpoint: 'PATCH /tasks/:id',
      error: err.message,
    });
    return response(statusCode, { error: message });
  }
};

module.exports.remove = async (event) => {
  try {
    const { userId } = authenticate(event);

    const taskId = event.pathParameters && event.pathParameters.id;
    if (!taskId)
      return response(400, { error: 'ID de tarea requerido' });

    // Validar formato UUID
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(taskId))
      return response(400, {
        error: 'El ID de tarea no tiene un formato válido',
      });

    const result = taskService.remove(taskId, userId);
    log('info', { endpoint: 'DELETE /tasks/:id', userId, taskId });
    return response(200, result);
  } catch (err) {
    const statusCode = err.statusCode || 500;
    const message = statusCode === 500 ? 'Error interno del servidor' : err.message;
    log('error', {
      endpoint: 'DELETE /tasks/:id',
      error: err.message,
    });
    return response(statusCode, { error: message });
  }
};

module.exports.importFromApi = async (event) => {
  try {
    const { userId } = authenticate(event);
    console.log(userId);
    const result = await taskService.importFromExternal(userId);
    log('info', {
      endpoint: 'POST /tasks/import',
      userId,
      imported: result.imported,
    });
    return response(200, result);
  } catch (err) {
    const statusCode = err.statusCode || 500;
    const message = statusCode === 500 ? 'Error interno del servidor' : err.message;
    log('error', {
      endpoint: 'POST /tasks/import',
      error: err.message,
    });
    return response(statusCode, { error: message });
  }
};
