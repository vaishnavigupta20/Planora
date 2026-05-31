const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: String,
  email: String,
  phone: String,
  tickets: { type: Number, default: 1 },
  registeredAt: { type: Date, default: Date.now }
});

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  category: {
    type: String,
    enum: ['Conference', 'Workshop', 'Meetup', 'Concert', 'Sports', 'Festival', 'Other'],
    default: 'Other'
  },
  date: { type: Date, required: true },
  endDate: { type: Date },
  time: { type: String, required: true },
  location: { type: String, default: '' },
  isOnline: { type: Boolean, default: false },
  onlineLink: { type: String, default: '' },
  capacity: { type: Number, required: true },
  ticketPrice: { type: Number, default: 0 },
  image: { type: String, default: null },
  organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  registrations: [registrationSchema],
  status: { type: String, enum: ['draft', 'published', 'cancelled', 'completed'], default: 'draft' },
  isPublic: { type: Boolean, default: true },
  tags: [{ type: String }]
}, { timestamps: true });

eventSchema.virtual('spotsLeft').get(function() {
  return this.capacity - this.registrations.length;
});

module.exports = mongoose.model('Event', eventSchema);
