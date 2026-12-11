const express = require('express');
const jwt = require('jsonwebtoken');
const router = express.Router();
const contentController = require('../controllers/contentController');

const attachOptionalUser = (req, res, next) => {
  const token = req.cookies?.accessToken;
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      req.user = { id: decoded.id, role: decoded.role };
    } catch {}
  }
  next();
};

router.post('/visit', contentController.trackVisit);
router.get('/boxes', contentController.getBoxes);
router.get('/podcasts', contentController.getPodcasts);
router.get('/sessions', attachOptionalUser, contentController.getGroupSessions);
router.get('/questions', contentController.getAssessmentQuestions);
router.get('/specialists', contentController.getSpecialists);

module.exports = router;
