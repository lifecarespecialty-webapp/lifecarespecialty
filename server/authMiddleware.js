const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader?.split(' ')[1]; // expected format: "Bearer <token>"

  if (!token) {
    return res.sendStatus(401); // No token
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      console.error('JWT verification failed:', err);
      return res.sendStatus(403); // Invalid or expired
    }
    req.user = user; // decoded token info
    next();
  });
}

// Add this to support role-based access control
function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.sendStatus(403); // Forbidden
    }
    next();
  };
}

module.exports = { authenticateToken, requireRole };
