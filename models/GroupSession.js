const mongoose = require('mongoose');

const groupSessionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    specialist: { type: String, required: true },
    topic: { type: String, default: '' },
    scheduledAt: { type: Date, required: true },
    durationMinutes: { type: Number, default: 90 },
    time: { type: String, default: '18:00 – 19:30' },
    seats: { type: Number, default: 15 },
    bookedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    meetingLink: { type: String, default: '' },
    color: { type: String, default: '#4A8BB5' },
    gradient: { type: String, default: 'linear-gradient(135deg, #2D5F7E, #4A8BB5)' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('GroupSession', groupSessionSchema);
