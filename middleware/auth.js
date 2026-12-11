const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  const token = req.cookies?.accessToken;
  if (!token) {
    return res.status(401).json({ message: 'غير مصرح، يرجى تسجيل الدخول' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = {
      id: decoded.id,
      role: decoded.role,
      username: decoded.username,
    };
    next();
  } catch (err) {
    return res.status(401).json({ message: 'انتهت صلاحية الجلسة، يرجى إعادة المحاولة' });
  }
};

const verifyAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'ممنوع، هذه الصلاحية خاصة بصاحب المنصة فقط' });
  }
  next();
};

const verifySpecialist = (req, res, next) => {
  if (!req.user || (req.user.role !== 'specialist' && req.user.role !== 'admin')) {
    return res.status(403).json({ message: 'ممنوع، هذه الصلاحية خاصة بالأخصائيين فقط' });
  }
  next();
};

module.exports = { verifyToken, verifyAdmin, verifySpecialist };
