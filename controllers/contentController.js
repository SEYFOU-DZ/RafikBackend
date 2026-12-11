const Box = require('../models/Box');
const Podcast = require('../models/Podcast');
const GroupSession = require('../models/GroupSession');
const AssessmentQuestion = require('../models/AssessmentQuestion');
const User = require('../models/User');
const Visit = require('../models/Visit');

function getAlgeriaDateKey() {
  const now = new Date();
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Algiers',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

exports.trackVisit = async (req, res) => {
  try {
    const dateKey = getAlgeriaDateKey();
    await Visit.findOneAndUpdate(
      { dateKey },
      { $inc: { count: 1 } },
      { upsert: true, new: true }
    );
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في تسجيل الزيارة' });
  }
};

exports.getBoxes = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const query = { isActive: true };
    const [boxes, total] = await Promise.all([
      Box.find(query).sort({ createdAt: 1 }).skip(skip).limit(limit).lean(),
      Box.countDocuments(query),
    ]);

    return res.json({
      boxes,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في جلب الصناديق' });
  }
};

exports.getPodcasts = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;
    const now = new Date();

    const query = {
      isActive: true,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    };

    if (req.query.category && req.query.category !== 'الكل') {
      query.category = req.query.category;
    }

    const [podcasts, total] = await Promise.all([
      Podcast.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Podcast.countDocuments(query),
    ]);

    return res.json({
      podcasts,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في جلب البودكاست' });
  }
};

exports.getGroupSessions = async (req, res) => {
  try {
    const now = new Date();
    const sessions = await GroupSession.find({ isActive: true })
      .sort({ scheduledAt: 1 })
      .lean();

    const activeUpcoming = sessions
      .filter((s) => {
        const end = new Date(s.scheduledAt).getTime() + (s.durationMinutes || 90) * 60 * 1000;
        return end > now.getTime();
      })
      .map((s) => {
        const bookedIds = (s.bookedUsers || []).map((id) => id.toString());
        const d = new Date(s.scheduledAt);
        const formattedDate = new Intl.DateTimeFormat('ar-DZ', {
          timeZone: 'Africa/Algiers',
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        }).format(d);

        const formattedTime = s.time || new Intl.DateTimeFormat('ar-DZ', {
          timeZone: 'Africa/Algiers',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(d);

        return {
          ...s,
          date: formattedDate,
          time: formattedTime,
          bookedSeats: bookedIds.length,
          isBooked: req.user ? bookedIds.includes(req.user.id) : false,
        };
      });

    return res.json({ sessions: activeUpcoming });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في جلب الجلسات الجماعية' });
  }
};

exports.getAssessmentQuestions = async (req, res) => {
  try {
    const questions = await AssessmentQuestion.find({ isActive: true })
      .sort({ order: 1, createdAt: 1 })
      .lean();
    return res.json({ questions });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في جلب أسئلة الاستبيان' });
  }
};

exports.getSpecialists = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 12));
    const skip = (page - 1) * limit;

    const query = { role: 'specialist' };
    if (req.query.city && req.query.city !== 'الكل') {
      query.$or = [{ city: req.query.city }, { wilaya: req.query.city }];
    }
    if (req.query.search) {
      const regex = new RegExp(req.query.search.trim(), 'i');
      query.$and = [{ $or: [{ name: regex }, { bio: regex }, { title: regex }] }];
    }

    const [docs, total] = await Promise.all([
      User.find(query)
        .select('-password -refreshToken')
        .sort({ rating: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(query),
    ]);

    const specialists = docs.map((u) => u.toSafeObject());

    return res.json({
      specialists,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في جلب الأخصائيين' });
  }
};
