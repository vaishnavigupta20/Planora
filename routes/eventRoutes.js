const express = require('express');
const Event = require('../models/Event');
const { requireAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');
const router = express.Router();

// Event detail
router.get('/:id', async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).populate('organizer', 'name email bio');
    if (!event) return res.status(404).render('404', { user: req.user });
    const isRegistered = req.user
      ? event.registrations.some(r => r.user.toString() === req.user._id)
      : false;
    const isOrganizer = req.user && event.organizer._id.toString() === req.user._id;
    res.render('events/detail', { user: req.user, event, isRegistered, isOrganizer });
  } catch {
    res.redirect('/browse');
  }
});

// Register for event
router.post('/:id/register', requireAuth, async (req, res) => {
  const { name, email, phone, tickets } = req.body;
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.redirect('/browse');
    const alreadyReg = event.registrations.some(r => r.user.toString() === req.user._id);
    if (!alreadyReg && event.registrations.length < event.capacity) {
      event.registrations.push({ user: req.user._id, name, email, phone, tickets: parseInt(tickets) || 1 });
      await event.save();
    }
    res.redirect(`/events/${event._id}`);
  } catch {
    res.redirect(`/events/${req.params.id}`);
  }
});

// Cancel registration
router.post('/:id/cancel-registration', requireAuth, async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (event) {
    event.registrations = event.registrations.filter(r => r.user.toString() !== req.user._id);
    await event.save();
  }
  res.redirect(`/events/${req.params.id}`);
});

// Create event form
router.get('/new/create', requireAuth, (req, res) => {
  if (req.user.role !== 'organizer')
    return res.redirect('/dashboard');
  res.render('events/create', { user: req.user, error: null });
});

router.post('/new/create', requireAuth, upload.single('image'), async (req, res) => {
  if (req.user.role !== 'organizer') return res.redirect('/dashboard');
  const { title, description, category, date, endDate, time, location, isOnline, onlineLink, capacity, ticketPrice, isPublic, tags } = req.body;
  try {
    await Event.create({
      title, description, category,
      date: new Date(date),
      endDate: endDate ? new Date(endDate) : undefined,
      time, location,
      isOnline: isOnline === 'on',
      onlineLink: onlineLink || '',
      capacity: parseInt(capacity),
      ticketPrice: parseFloat(ticketPrice) || 0,
      isPublic: isPublic !== 'off',
      organizer: req.user._id,
      status: 'published',
      image: req.file ? `/uploads/${req.file.filename}` : null,
      tags: tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : []
    });
    res.redirect('/dashboard');
  } catch (e) {
    console.error('Event creation error:', e.message);
    res.render('events/create', { user: req.user, error: e.message || 'Failed to create event. Check all fields.' });
  }
});

// Edit event
router.get('/:id/edit', requireAuth, async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event || event.organizer.toString() !== req.user._id) return res.redirect('/dashboard');
  res.render('events/edit', { user: req.user, event, error: null });
});

router.post('/:id/edit', requireAuth, upload.single('image'), async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event || event.organizer.toString() !== req.user._id) return res.redirect('/dashboard');
  const { title, description, category, date, time, location, capacity, ticketPrice, status, tags } = req.body;
  Object.assign(event, { title, description, category, date: new Date(date), time, location, capacity: parseInt(capacity), ticketPrice: parseFloat(ticketPrice) || 0, status });
  if (req.file) event.image = `/uploads/${req.file.filename}`;
  if (tags) event.tags = tags.split(',').map(t => t.trim()).filter(Boolean);
  await event.save();
  res.redirect(`/events/${event._id}`);
});

// Delete event
router.post('/:id/delete', requireAuth, async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (event && event.organizer.toString() === req.user._id) await event.deleteOne();
  res.redirect('/dashboard');
});

module.exports = router;
