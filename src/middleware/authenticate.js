const jwt = require('jsonwebtoken');

function authenticate(event) {
  const authHeader =
    event.headers &&
    (event.headers.Authorization || event.headers.authorization);

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const error = new Error('Token ausente o mal formado');
    error.statusCode = 401;
    throw error;
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return decoded;
  } catch (err) {
    const error = new Error('Token inválido o expirado');
    error.statusCode = 401;
    throw error;
  }
}

module.exports = { authenticate };
