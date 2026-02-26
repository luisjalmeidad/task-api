const { login } = require('../services/authService');
const { response } = require('../utils/response');

module.exports.login = async (event) => {
  try {
    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return response(400, { error: 'El body debe ser JSON válido' });
    }

    const { username, password } = body;

    if (!username || !password) {
      return response(400, {
        error: 'username y password son requeridos',
      });
    }

    const result = login(username, password);
    return response(200, result);
  } catch (err) {
    return response(err.statusCode || 500, { error: err.message });
  }
};
