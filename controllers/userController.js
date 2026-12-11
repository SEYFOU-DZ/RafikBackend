const User = require('../models/User');
const Box = require('../models/Box');
const Podcast = require('../models/Podcast');
const GroupSession = require('../models/GroupSession');
const Order = require('../models/Order');
const Appointment = require('../models/Appointment');

exports.updateProfile = async (req, res) => {
  try {
    const allowedFields = [
      'name', 'phone', 'wilaya', 'city', 'age', 'gender',
      'title', 'specialty', 'experience', 'bio', 'price',
      'availableDays', 'availableHours', 'languages'
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true });
    if (!user) {
      return res.status(404).json({ message: 'المستخدم غير موجود' });
    }

    return res.json({ user: user.toSafeObject() });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في تحديث الملف الشخصي' });
  }
};

exports.submitAssessment = async (req, res) => {
  try {
    const { result } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { assessmentDone: true, assessmentResult: result },
      { new: true }
    );
    if (!user) return res.status(404).json({ message: 'المستخدم غير موجود' });
    return res.json({ user: user.toSafeObject() });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في حفظ نتيجة الاستبيان' });
  }
};

exports.purchaseBox = async (req, res) => {
  try {
    const { boxId } = req.body;
    const box = await Box.findOne({ id: boxId });
    if (!box) return res.status(404).json({ message: 'الصندوق غير موجود' });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'المستخدم غير موجود' });

    if (!user.purchasedBoxes.includes(box.id)) {
      user.purchasedBoxes.push(box.id);
      await user.save();

      box.purchasesCount += 1;
      await box.save();

      await Order.create({
        user: user._id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role,
        itemType: 'box',
        itemId: box.id,
        itemTitle: box.name,
        amount: box.price,
        currency: box.currency || 'دج',
        status: 'completed',
      });
    }

    return res.json({ user: user.toSafeObject(), message: 'تم تفعيل الصندوق بنجاح' });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ أثناء شراء الصندوق' });
  }
};

exports.purchasePodcast = async (req, res) => {
  try {
    const { podcastId } = req.body;
    const pod = await Podcast.findOne({ id: podcastId });
    if (!pod) return res.status(404).json({ message: 'البودكاست غير موجود' });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'المستخدم غير موجود' });

    if (!user.purchasedPodcasts.includes(pod.id)) {
      user.purchasedPodcasts.push(pod.id);
      await user.save();

      pod.listens += 1;
      await pod.save();

      if (!pod.isFree && pod.price > 0) {
        await Order.create({
          user: user._id,
          userName: user.name,
          userEmail: user.email,
          userRole: user.role,
          itemType: 'podcast',
          itemId: pod.id,
          itemTitle: pod.title,
          amount: pod.price,
          currency: pod.currency || 'دج',
          status: 'completed',
        });
      }
    }

    return res.json({ user: user.toSafeObject(), message: 'تم اقتناء البودكاست بنجاح' });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ أثناء اقتناء البودكاست' });
  }
};

exports.bookGroupSession = async (req, res) => {
  try {
    const { sessionId } = req.body;
    const session = await GroupSession.findOne({ id: sessionId });
    if (!session) return res.status(404).json({ message: 'الجلسة غير موجودة' });

    const end = new Date(session.scheduledAt).getTime() + (session.durationMinutes || 90) * 60 * 1000;
    if (end <= Date.now()) {
      return res.status(400).json({ message: 'انتهت مدة هذه الجلسة' });
    }

    const alreadyBooked = session.bookedUsers.some((id) => id.toString() === req.user.id);
    if (alreadyBooked) {
      return res.json({ message: 'مقعدك محجوز مسبقاً', booked: true });
    }

    if (session.bookedUsers.length >= session.seats) {
      return res.status(400).json({ message: 'اكتمل عدد المقاعد في هذه الجلسة' });
    }

    session.bookedUsers.push(req.user.id);
    await session.save();

    return res.json({ message: 'تم حجز مقعدك بنجاح', booked: true });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ أثناء حجز الجلسة' });
  }
};

exports.createAppointment = async (req, res) => {
  try {
    const { specialistId, specialistName, date, time, note, price } = req.body;
    if (!specialistId || !date || !time) {
      return res.status(400).json({ message: 'يرجى تحديد التاريخ والوقت' });
    }

    const patient = await User.findById(req.user.id);
    if (!patient) return res.status(404).json({ message: 'المستخدم غير موجود' });

    let specialistUser = null;
    let finalPrice = Number(price) || 1000;
    let finalSpecName = specialistName || 'طبيب عام';

    if (specialistId !== 'doc-1') {
      specialistUser = await User.findById(specialistId).catch(() => null);
      if (specialistUser) {
        finalPrice = specialistUser.price || 2500;
        finalSpecName = specialistUser.name;
      }
    }

    const specialistEarning = Math.round(finalPrice * 0.8);
    const platformFee = finalPrice - specialistEarning;

    const apt = await Appointment.create({
      patient: patient._id,
      patientName: patient.name,
      patientPhone: patient.phone || '',
      specialist: specialistUser ? specialistUser._id : null,
      specialistId: specialistId.toString(),
      specialistName: finalSpecName,
      date,
      time,
      note: note || '',
      price: finalPrice,
      specialistEarning,
      platformFee,
      status: 'pending',
    });

    return res.status(201).json({ appointment: apt });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في حجز الموعد' });
  }
};

exports.getMyAppointments = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const query =
      req.user.role === 'specialist'
        ? { $or: [{ specialist: req.user.id }, { specialistId: req.user.id }] }
        : { patient: req.user.id };

    const [appointments, total] = await Promise.all([
      Appointment.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Appointment.countDocuments(query),
    ]);

    return res.json({
      appointments,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في جلب المواعيد' });
  }
};

exports.updateAppointmentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['confirmed', 'rejected', 'completed'].includes(status)) {
      return res.status(400).json({ message: 'حالة غير صالحة' });
    }

    const apt = await Appointment.findOneAndUpdate(
      { _id: id, $or: [{ specialist: req.user.id }, { specialistId: req.user.id }] },
      { status },
      { new: true }
    );

    if (!apt) return res.status(404).json({ message: 'الموعد غير موجود' });
    return res.json({ appointment: apt });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في تحديث حالة الموعد' });
  }
};

exports.getSpecialistStats = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'المستخدم غير موجود' });

    const appointments = await Appointment.find({
      $or: [{ specialist: user._id }, { specialistId: user._id.toString() }],
    }).sort({ createdAt: -1 }).lean();

    const confirmedOrCompleted = appointments.filter(
      (a) => a.status === 'confirmed' || a.status === 'completed'
    );
    const pendingCount = appointments.filter((a) => a.status === 'pending').length;
    const uniquePatients = new Set(appointments.map((a) => a.patient.toString())).size;

    const totalGross = confirmedOrCompleted.reduce((sum, a) => sum + (a.price || 0), 0);
    const totalEarnings = confirmedOrCompleted.reduce((sum, a) => sum + (a.specialistEarning || Math.round((a.price || 0) * 0.8)), 0);
    const platformFees = totalGross - totalEarnings;

    return res.json({
      stats: {
        sessionsCount: confirmedOrCompleted.length,
        totalAppointments: appointments.length,
        pendingCount,
        uniquePatients,
        rating: user.rating || 5.0,
        totalGross,
        totalEarnings,
        platformFees,
      },
      recentEarnings: confirmedOrCompleted.slice(0, 15).map((a) => ({
        id: a._id,
        patientName: a.patientName,
        date: a.date,
        time: a.time,
        price: a.price,
        earning: a.specialistEarning || Math.round((a.price || 0) * 0.8),
        status: a.status,
      })),
    });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في جلب إحصائيات الأخصائي' });
  }
};
