const jwt = require('jsonwebtoken');

const STATIC_USER = {
  userId: 'admin',
  username: 'admin',
  password: 'password123',
};

function login(username, password) {
  if (
    username !== STATIC_USER.username ||
    password !== STATIC_USER.password
  ) {
    const error = new Error('Credenciales inválidas');
    error.statusCode = 401;
    throw error;
  }

  const payload = {
    userId: STATIC_USER.userId,
    username: STATIC_USER.username,
  };

  const token = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  });

  console.log({ tokenLength: token.length })

  return {
    token,
    user: { userId: payload.userId, username: payload.username },
  };
}

module.exports = { login };
