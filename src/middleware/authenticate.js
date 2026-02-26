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

  const jwtVersion = require('jsonwebtoken/package.json').version;
  const jwtPath = require.resolve('jsonwebtoken');

  console.log({
  tokenLength: token.length,
  tokenStart: token.substring(0, 20),
  tokenEnd: token.substring(token.length - 20),
  tokenParts: token.split('.').length
})

  try {
    // const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // console.log({
    //   decoded,
    //   keys: Object.keys(decoded),
    //   userId: decoded.userId,
    //   raw: JSON.stringify(decoded),
    // });
    
    // return decoded;

    const decoded = jwt.verify(token, process.env.JWT_SECRET)
const plain = { userId: decoded.userId, username: decoded.username }
console.log({ decoded, plain })
return plain
  } catch (err) {
    const error = new Error('Token inválido o expirado');
    error.statusCode = 401;
    throw error;
  }
}

module.exports = { authenticate };
