const mongoose = require('mongoose');

const podcastSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    host: { type: String, required: true },
    description: { type: String, default: '' },
    duration: { type: String, default: '15 دقيقة' },
    episodes: { type: Number, default: 1 },
    price: { type: Number, default: 0 },
    currency: { type: String, default: 'دج' },
    category: { type: String, default: 'نوم وراحة' },
    color: { type: String, default: '#4A8BB5' },
    gradient: { type: String, default: 'linear-gradient(135deg, #2D5F7E, #4A8BB5)' },
    cover: { type: String, default: '🎧' },
    coverImage: { type: String, default: '' },
    audioUrl: { type: String, default: '' },
    tags: [{ type: String }],
    rating: { type: Number, default: 4.8 },
    listens: { type: Number, default: 0 },
    isFree: { type: Boolean, default: false },
    scheduledAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Podcast', podcastSchema);
