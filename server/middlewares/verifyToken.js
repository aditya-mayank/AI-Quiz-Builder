const jwt = require('jsonwebtoken');

// This middleware runs before any protected controller.
// It reads the JWT from the HTTP-only cookie, verifies it,
// and attaches the decoded payload to req.user.
const verifyToken = (req, res, next) => {
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({ error: 'Not authorized. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id: <userId>, iat: ..., exp: ... }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Not authorized. Token is invalid or expired.' });
  }
};

module.exports = { verifyToken };
