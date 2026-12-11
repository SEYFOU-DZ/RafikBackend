const mongoose = require('mongoose');

const assessmentQuestionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    text: { type: String, required: true },
    category: {
      type: String,
      enum: ['anxiety', 'depression', 'medical', 'both'],
      required: true,
    },
    type: {
      type: String,
      enum: ['psych', 'medical'],
      default: 'psych',
    },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AssessmentQuestion', assessmentQuestionSchema);
