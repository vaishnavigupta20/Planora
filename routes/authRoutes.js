const express = require('express');
const User = require('../models/User');
const { generateToken } = require('../middleware/auth');
const router = express.Router();

router.get('/login', (req, res) => {
  if (req.user) return res.redirect('/dashboard');
  res.render('auth/login', { user: null, error: null });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password)))
      return res.render('auth/login', { user: null, error: 'Invalid email or password' });
    const token = generateToken(user);
    res.cookie('token', token, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 });
    res.redirect('/dashboard');
  } catch {
    res.render('auth/login', { user: null, error: 'Something went wrong' });
  }
});

router.get('/register', (req, res) => {
  if (req.user) return res.redirect('/dashboard');
  res.render('auth/register', { user: null, error: null });
});

router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body;
  try {
    if (!name || !email || !password)
      return res.render('auth/register', { user: null, error: 'All fields are required' });
    await User.create({ name, email, password, role: role === 'organizer' ? 'organizer' : 'attendee' });
    res.redirect('/auth/login');
  } catch (e) {
    const msg = e.code === 11000 ? 'Email already registered' : 'Registration failed';
    res.render('auth/register', { user: null, error: msg });
  }
});

router.get('/logout', (req, res) => {
  res.clearCookie('token');
  res.redirect('/');
});

module.exports = router;
