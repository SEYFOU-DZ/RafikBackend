const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const { generateTokens, setAuthCookies, clearAuthCookies } = require('../utils/tokens');

exports.register = async (req, res) => {
  try {
    const {
      username, name, email, password, role,
      phone, wilaya, age, gender,
      contractSigned, contractSignature
    } = req.body;

    if (!username || !name || !password) {
      return res.status(400).json({ message: 'يرجى ملء جميع الحقول المطلوبة' });
    }

    const cleanUsername = username.trim().toLowerCase();
    if (!/^[a-z0-9_.-]{3,30}$/.test(cleanUsername)) {
      return res.status(400).json({ message: 'اسم المستخدم يجب أن يكون بين 3 و 30 حرفاً بالإنجليزية بدون مسافات' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' });
    }

    const allowedRole = role === 'specialist' ? 'specialist' : 'patient';

    if (allowedRole === 'specialist') {
      if (!contractSigned || !contractSignature || !contractSignature.trim()) {
        return res.status(400).json({ message: 'يرجى الموافقة على عقد الشراكة والتوقيع إلكترونياً' });
      }
    }

    const existingUser = await User.findOne({ username: cleanUsername });

    if (existingUser) {
      return res.status(409).json({ message: 'اسم المستخدم مستخدم بالفعل' });
    }

    const user = new User({
      username: cleanUsername,
      name: name.trim(),
      ...(email && email.trim() ? { email: email.toLowerCase().trim() } : {}),
      password,
      role: allowedRole,
      phone: allowedRole === 'specialist' ? (phone || '') : '',
      wilaya: wilaya || '',
      city: wilaya || '',
      age: age ? Number(age) : null,
      gender: gender || '',
      contractSigned: allowedRole === 'specialist' ? Boolean(contractSigned) : false,
      contractSignature: allowedRole === 'specialist' ? contractSignature.trim() : '',
      contractSignedAt: allowedRole === 'specialist' ? new Date() : null,
    });

    const { accessToken, refreshToken } = generateTokens(user);
    user.refreshToken = refreshToken;
    await user.save();

    setAuthCookies(res, accessToken, refreshToken);

    const safeUser = user.toSafeObject();
    safeUser.bookedAppointments = [];
    return res.status(201).json({ user: safeUser });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ message: 'حدث خطأ أثناء إنشاء الحساب' });
  }
};

exports.login = async (req, res) => {
  try {
    const { identifier, email, password } = req.body;
    const loginId = (identifier || email || '').trim().toLowerCase();

    if (!loginId || !password) {
      return res.status(400).json({ message: 'يرجى إدخال اسم المستخدم أو البريد الإلكتروني وكلمة المرور' });
    }

    const user = await User.findOne({
      $or: [{ email: loginId }, { username: loginId }],
    });

    if (!user) {
      return res.status(401).json({ message: 'بيانات الدخول غير صحيحة' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'بيانات الدخول غير صحيحة' });
    }

    const { accessToken, refreshToken } = generateTokens(user);
    user.refreshToken = refreshToken;
    await user.save();

    setAuthCookies(res, accessToken, refreshToken);

    const safeUser = user.toSafeObject();
    if (user.role === 'patient') {
      safeUser.bookedAppointments = await Appointment.find({ patient: user._id }).sort({ createdAt: -1 }).lean();
    }

    return res.json({ user: safeUser });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'حدث خطأ أثناء تسجيل الدخول' });
  }
};

exports.refresh = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      return res.status(401).json({ message: 'لا يوجد رمز تحديث' });
    }

    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id);

    if (!user || user.refreshToken !== token) {
      clearAuthCookies(res);
      return res.status(403).json({ message: 'جلسة غير صالحة' });
    }

    const { accessToken, refreshToken } = generateTokens(user);
    user.refreshToken = refreshToken;
    await user.save();

    setAuthCookies(res, accessToken, refreshToken);
    return res.json({ message: 'تم تجديد الجلسة' });
  } catch (err) {
    clearAuthCookies(res);
    return res.status(403).json({ message: 'انتهت صلاحية الجلسة' });
  }
};

exports.logout = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (token) {
      await User.findOneAndUpdate({ refreshToken: token }, { refreshToken: null });
    }
    clearAuthCookies(res);
    return res.json({ message: 'تم تسجيل الخروج بنجاح' });
  } catch (err) {
    clearAuthCookies(res);
    return res.json({ message: 'تم تسجيل الخروج' });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'المستخدم غير موجود' });
    }
    const safeUser = user.toSafeObject();
    if (user.role === 'patient') {
      safeUser.bookedAppointments = await Appointment.find({ patient: user._id }).sort({ createdAt: -1 }).lean();
    }
    return res.json({ user: safeUser });
  } catch (err) {
    return res.status(500).json({ message: 'خطأ في جلب بيانات المستخدم' });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'يرجى إدخال كلمة المرور الحالية والجديدة' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل' });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'المستخدم غير موجود' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'كلمة المرور الحالية غير صحيحة' });
    }

    user.password = newPassword;
    await user.save();

    return res.json({ message: 'تم تغيير كلمة المرور بنجاح' });
  } catch (err) {
    console.error('Change password error:', err);
    return res.status(500).json({ message: 'حدث خطأ أثناء تغيير كلمة المرور' });
  }
};
