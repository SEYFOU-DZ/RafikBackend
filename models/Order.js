const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userName: { type: String, required: true },
    userEmail: { type: String, default: '' },
    userRole: { type: String, default: 'patient' },
    itemType: { type: String, enum: ['box', 'podcast'], required: true },
    itemId: { type: String, required: true },
    itemTitle: { type: String, required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'دج' },
    status: { type: String, enum: ['completed', 'pending', 'cancelled'], default: 'completed' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
