const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: false,
      unique: true,
      sparse: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    role: {
      type: String,
      enum: ['patient', 'specialist', 'admin'],
      default: 'patient',
    },
    phone: { type: String, default: '' },
    wilaya: { type: String, default: '' },
    city: { type: String, default: '' },
    age: { type: Number, default: null },
    gender: { type: String, default: '' },

    // حقول الأخصائي
    title: { type: String, default: 'أخصائي نفسي' },
    specialty: { type: [String], default: [] },
    experience: { type: Number, default: 0 },
    bio: { type: String, default: '' },
    price: { type: Number, default: 2500 },
    currency: { type: String, default: 'دج' },
    languages: { type: [String], default: ['العربية'] },
    availableDays: { type: [String], default: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'] },
    availableHours: { type: String, default: '09:00 - 17:00' },
    isOnline: { type: Boolean, default: true },
    rating: { type: Number, default: 5.0 },
    reviewsCount: { type: Number, default: 0 },
    contractSigned: { type: Boolean, default: false },
    contractSignature: { type: String, default: '' },
    contractSignedAt: { type: Date, default: null },

    // حقول الزائر
    assessmentDone: { type: Boolean, default: false },
    assessmentResult: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    purchasedBoxes: [{ type: String }],
    purchasedPodcasts: [{ type: String }],

    refreshToken: { type: String, default: null },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshToken;
  obj.id = obj._id.toString();
  obj.initials = (obj.name || '؟')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2);
  return obj;
};

module.exports = mongoose.model('User', userSchema);
