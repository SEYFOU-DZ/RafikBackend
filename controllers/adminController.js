const User = require('../models/User');
const Box = require('../models/Box');
const Podcast = require('../models/Podcast');
const GroupSession = require('../models/GroupSession');
const AssessmentQuestion = require('../models/AssessmentQuestion');
const Order = require('../models/Order');
const Appointment = require('../models/Appointment');
const Visit = require('../models/Visit');
const { uploadBufferToCloudinary } = require('../config/cloudinary');

exports.getOverviewStats = async (req, res) => {
  try {
    const [
      totalPatients,
      totalSpecialists,
      orders,
      appointments,
      visits,
      boxes,
    ] = await Promise.all([
      User.countDocuments({ role: 'patient' }),
      User.countDocuments({ role: 'specialist' }),
      Order.find({ status: 'completed' }).sort({ createdAt: -1 }).lean(),
      Appointment.find().lean(),
      Visit.find().sort({ dateKey: -1 }).limit(14).lean(),
      Box.find().sort({ purchasesCount: -1 }).lean(),
    ]);

    const totalVisits = visits.reduce((sum, v) => sum + (v.count || 0), 0);
    const todayVisits = visits[0]?.count || 0;

    const boxesRevenue = orders
      .filter((o) => o.itemType === 'box')
      .reduce((sum, o) => sum + (o.amount || 0), 0);
    const podcastsRevenue = orders
      .filter((o) => o.itemType === 'podcast')
      .reduce((sum, o) => sum + (o.amount || 0), 0);
    const appointmentsPlatformRevenue = appointments
      .filter((a) => a.status === 'confirmed' || a.status === 'completed')
      .reduce((sum, a) => sum + (a.platformFee || 0), 0);

    const totalRevenue = boxesRevenue + podcastsRevenue + appointmentsPlatformRevenue;

    const topBoxes = boxes.slice(0, 5).map((b) => ({
      id: b.id,
      name: b.name,
      price: b.price,
      purchasesCount: b.purchasesCount || 0,
      revenue: (b.purchasesCount || 0) * (b.price || 0),
    }));

    return res.json({
      stats: {
        totalVisits,
        todayVisits,
        totalUsers: totalPatients + totalSpecialists,
        totalPatients,
        totalSpecialists,
        totalOrders: orders.length,
        totalRevenue,
        boxesRevenue,
        podcastsRevenue,
        appointmentsPlatformRevenue,
        totalAppointments: appointments.length,
      },
      topBoxes,
      recentOrders: orders.slice(0, 8),
      visitsChart: visits.slice(0, 7).reverse(),
    });
  } catch (err) {
    console.error('Overview stats error:', err);
    return res.status(500).json({ message: 'خطأ في جلب الإحصائيات' });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 12));
    const skip = (page - 1) * limit;

    const query = {};
    if (req.query.role && req.query.role !== 'all') {
      query.role = req.query.role;
    }
    if (req.query.search) {
      const regex = new RegExp(req.query.search.trim(), 'i');
      query.$or = [{ name: regex }, { username: regex }, { email: regex }];
    }

    const [docs, total] = await Promise.all([
      User.find(query)
        .select('-password -refreshToken')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(query),
    ]);

    return res.json({
      users: docs.map((u) => u.toSafeObject()),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في جلب المستخدمين' });
  }
};

exports.getOrders = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 15));
    const skip = (page - 1) * limit;

    const query = {};
    if (req.query.itemType && req.query.itemType !== 'all') {
      query.itemType = req.query.itemType;
    }

    const [orders, total] = await Promise.all([
      Order.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Order.countDocuments(query),
    ]);

    return res.json({
      orders,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في جلب المبيعات' });
  }
};

exports.uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'لم يتم إرفاق أي ملف' });
    }
    const folder = req.body.folder || 'rafeeq/uploads';
    const isPdf = req.file.mimetype === 'application/pdf';
    const result = await uploadBufferToCloudinary(req.file.buffer, {
      folder,
      resourceType: isPdf ? 'raw' : 'auto',
    });

    return res.json({
      url: result.secure_url,
      publicId: result.public_id,
    });
  } catch (err) {
    console.error('Cloudinary upload error:', err);
    return res.status(500).json({ message: 'فشل رفع الملف، تحقق من إعدادات Cloudinary في .env' });
  }
};

// --- الصناديق ---
exports.getAllBoxesAdmin = async (req, res) => {
  try {
    const boxes = await Box.find().sort({ createdAt: 1 }).lean();
    return res.json({ boxes });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في جلب الصناديق' });
  }
};

exports.createBox = async (req, res) => {
  try {
    const data = req.body;
    if (!data.name) return res.status(400).json({ message: 'اسم الصندوق مطلوب' });
    const id = data.id || `box-${Date.now()}`;
    const box = await Box.create({ ...data, id });
    return res.status(201).json({ box });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في إنشاء الصندوق' });
  }
};

exports.updateBox = async (req, res) => {
  try {
    const { id } = req.params;
    const box = await Box.findOneAndUpdate({ id }, req.body, { new: true });
    if (!box) return res.status(404).json({ message: 'الصندوق غير موجود' });
    return res.json({ box });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في تحديث الصندوق' });
  }
};

exports.deleteBox = async (req, res) => {
  try {
    const { id } = req.params;
    await Box.findOneAndDelete({ id });
    return res.json({ message: 'تم حذف الصندوق' });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في حذف الصندوق' });
  }
};

// --- البودكاست ---
exports.getAllPodcastsAdmin = async (req, res) => {
  try {
    const podcasts = await Podcast.find().sort({ createdAt: -1 }).lean();
    return res.json({ podcasts });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في جلب البودكاست' });
  }
};

exports.createPodcast = async (req, res) => {
  try {
    const data = req.body;
    if (!data.title || !data.host) return res.status(400).json({ message: 'العنوان واسم المقدم مطلوبان' });
    const id = data.id || `pod-${Date.now()}`;
    const podcast = await Podcast.create({ ...data, id });
    return res.status(201).json({ podcast });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في إضافة البودكاست' });
  }
};

exports.updatePodcast = async (req, res) => {
  try {
    const { id } = req.params;
    const podcast = await Podcast.findOneAndUpdate({ id }, req.body, { new: true });
    if (!podcast) return res.status(404).json({ message: 'البودكاست غير موجود' });
    return res.json({ podcast });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في تحديث البودكاست' });
  }
};

exports.deletePodcast = async (req, res) => {
  try {
    const { id } = req.params;
    await Podcast.findOneAndDelete({ id });
    return res.json({ message: 'تم حذف البودكاست' });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في حذف البودكاست' });
  }
};

// --- الجلسات الجماعية ---
exports.getAllSessionsAdmin = async (req, res) => {
  try {
    const sessions = await GroupSession.find().sort({ scheduledAt: -1 }).lean();
    return res.json({
      sessions: sessions.map((s) => ({
        ...s,
        bookedSeats: (s.bookedUsers || []).length,
      })),
    });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في جلب الجلسات' });
  }
};

exports.createGroupSession = async (req, res) => {
  try {
    const data = req.body;
    if (!data.title || !data.specialist || !data.scheduledAt) {
      return res.status(400).json({ message: 'يرجى ملء العنوان والأخصائي والتاريخ' });
    }
    const id = data.id || `gs-${Date.now()}`;
    const session = await GroupSession.create({ ...data, id });
    return res.status(201).json({ session });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في إضافة الجلسة' });
  }
};

exports.updateGroupSession = async (req, res) => {
  try {
    const { id } = req.params;
    const session = await GroupSession.findOneAndUpdate({ id }, req.body, { new: true });
    if (!session) return res.status(404).json({ message: 'الجلسة غير موجودة' });
    return res.json({ session });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في تحديث الجلسة' });
  }
};

exports.deleteGroupSession = async (req, res) => {
  try {
    const { id } = req.params;
    await GroupSession.findOneAndDelete({ id });
    return res.json({ message: 'تم حذف الجلسة' });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في حذف الجلسة' });
  }
};

// --- أسئلة الاستبيان ---
exports.getAllQuestionsAdmin = async (req, res) => {
  try {
    const questions = await AssessmentQuestion.find().sort({ order: 1, createdAt: 1 }).lean();
    return res.json({ questions });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في جلب الأسئلة' });
  }
};

exports.createQuestion = async (req, res) => {
  try {
    const { text, category, order } = req.body;
    if (!text || !category) return res.status(400).json({ message: 'نص السؤال والتصنيف مطلوبان' });
    const id = `q-${Date.now()}`;
    const type = category === 'medical' ? 'medical' : 'psych';
    const question = await AssessmentQuestion.create({ id, text, category, type, order: order || 0 });
    return res.status(201).json({ question });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في إضافة السؤال' });
  }
};

exports.updateQuestion = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };
    if (updates.category) {
      updates.type = updates.category === 'medical' ? 'medical' : 'psych';
    }
    const question = await AssessmentQuestion.findOneAndUpdate({ id }, updates, { new: true });
    if (!question) return res.status(404).json({ message: 'السؤال غير موجود' });
    return res.json({ question });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في تحديث السؤال' });
  }
};

exports.deleteQuestion = async (req, res) => {
  try {
    const { id } = req.params;
    await AssessmentQuestion.findOneAndDelete({ id });
    return res.json({ message: 'تم حذف السؤال' });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في حذف السؤال' });
  }
};
