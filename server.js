require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser');
const path = require('path');

const { checkAuth } = require('./middleware/auth');
const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const app = express();
const PORT = process.env.PORT || 5002;

app.set('view engine', 'ejs');
app.set('views', path.resolve('./views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use(checkAuth);

app.use('/auth', authRoutes);
app.use('/events', eventRoutes);
app.use('/dashboard', dashboardRoutes);

// Home — show upcoming public events
app.get('/', async (req, res) => {
  const Event = require('./models/Event');
  try {
    const upcoming = await Event.find({ isPublic: true, date: { $gte: new Date() }, status: 'published' })
      .populate('organizer', 'name')
      .sort({ date: 1 }).limit(6);
    const categories = ['Conference', 'Workshop', 'Meetup', 'Concert', 'Sports', 'Festival', 'Other'];
    res.render('home', { user: req.user, upcoming, categories });
  } catch {
    res.render('home', { user: req.user, upcoming: [], categories: [] });
  }
});

// Browse all events with filter
app.get('/browse', async (req, res) => {
  const Event = require('./models/Event');
  const { category, q } = req.query;
  try {
    let query = { isPublic: true, date: { $gte: new Date() }, status: 'published' };
    if (category) query.category = category;
    if (q) query.title = { $regex: q, $options: 'i' };
    const events = await Event.find(query).populate('organizer', 'name').sort({ date: 1 });
    const categories = ['Conference', 'Workshop', 'Meetup', 'Concert', 'Sports', 'Festival', 'Other'];
    res.render('browse', { user: req.user, events, categories, selected: category || '', q: q || '' });
  } catch {
    res.render('browse', { user: req.user, events: [], categories: [], selected: '', q: '' });
  }
});

app.use((req, res) => res.status(404).render('404', { user: req.user }));

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/eventorganizers')
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () => console.log(`🎉 Event Organizers → http://localhost:${PORT}`));
  })
  .catch(err => { console.error('❌', err.message); process.exit(1); });
