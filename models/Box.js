const mongoose = require('mongoose');

const bookletSchema = new mongoose.Schema({
  id: { type: String, required: true },
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  file: { type: String, required: true },
  type: { type: String, default: 'pdf' },
  pages: { type: Number, default: 1 },
}, { _id: false });

const cardSchema = new mongoose.Schema({
  id: { type: String, required: true },
  type: { type: String, enum: ['technique', 'affirmation', 'info'], default: 'technique' },
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  image: { type: String, default: '' },
  color: { type: String, default: '#4A8BB5' },
  badge: { type: String, default: 'بطاقة مساعدة' },
  content: { type: String, default: '' },
}, { _id: false });

const worksheetSchema = new mongoose.Schema({
  id: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  fields: [{ type: String }],
}, { _id: false });

const assessmentToolSchema = new mongoose.Schema({
  id: { type: String, required: true },
  name: { type: String, required: true },
  description: { type: String, default: '' },
  questions: [{ type: String }],
  scoring: {
    min: Number,
    mild: Number,
    moderate: Number,
    severe: Number,
  },
}, { _id: false });

const protocolSchema = new mongoose.Schema({
  id: { type: String, required: true },
  title: { type: String, required: true },
  content: { type: String, default: '' },
}, { _id: false });

const boxSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    nameEn: { type: String, default: '' },
    emoji: { type: String, default: '📦' },
    price: { type: Number, required: true, default: 3500 },
    currency: { type: String, default: 'دج' },
    color: { type: String, default: '#4A8BB5' },
    colorLight: { type: String, default: 'rgba(74, 139, 181, 0.1)' },
    gradient: { type: String, default: 'linear-gradient(135deg, #2D5F7E, #4A8BB5)' },
    description: { type: String, default: '' },
    shortDesc: { type: String, default: '' },
    targetSymptoms: [{ type: String }],
    rating: { type: Number, default: 4.9 },
    purchasesCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    patientContent: {
      booklets: [bookletSchema],
      cards: [cardSchema],
      worksheets: [worksheetSchema],
    },
    specialistContent: {
      booklets: [bookletSchema],
      clinicalScales: [bookletSchema],
      assessments: [assessmentToolSchema],
      protocols: [protocolSchema],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Box', boxSchema);
