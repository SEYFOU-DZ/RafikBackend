const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    patientName: { type: String, required: true },
    patientPhone: { type: String, default: '' },
    specialist: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    specialistId: { type: String, required: true },
    specialistName: { type: String, required: true },
    date: { type: String, required: true },
    time: { type: String, required: true },
    note: { type: String, default: '' },
    price: { type: Number, default: 0 },
    specialistEarning: { type: Number, default: 0 },
    platformFee: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'rejected', 'completed'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Appointment', appointmentSchema);
