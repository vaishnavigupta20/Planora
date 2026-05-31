const express = require('express');
const Event = require('../models/Event');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    if (req.user.role === 'organizer') {
      const myEvents = await Event.find({ organizer: req.user._id }).sort({ createdAt: -1 });
      const totalRegistrations = myEvents.reduce((sum, e) => sum + e.registrations.length, 0);
      res.render('dashboard/organizer', { user: req.user, myEvents, totalRegistrations });
    } else {
      const allEvents = await Event.find({});
      const registered = allEvents.filter(e => e.registrations.some(r => r.user.toString() === req.user._id));
      res.render('dashboard/attendee', { user: req.user, registeredEvents: registered });
    }
  } catch {
    res.redirect('/');
  }
});

// Attendee list for an event (organizer only)
router.get('/event/:id/attendees', requireAuth, async (req, res) => {
  const event = await Event.findById(req.params.id).populate('registrations.user', 'name email');
  if (!event || event.organizer.toString() !== req.user._id) return res.redirect('/dashboard');
  res.render('dashboard/attendees', { user: req.user, event });
});

module.exports = router;
