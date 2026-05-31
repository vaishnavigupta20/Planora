const jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET || 'secret';

function checkAuth(req, res, next) {
  const token = req.cookies?.token;
  if (!token) return next();
  try { req.user = jwt.verify(token, SECRET); } catch {}
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) return res.redirect('/auth/login');
  next();
}

function generateToken(user) {
  return jwt.sign(
    { _id: user._id, name: user.name, email: user.email, role: user.role },
    SECRET, { expiresIn: '7d' }
  );
}

module.exports = { checkAuth, requireAuth, generateToken };
