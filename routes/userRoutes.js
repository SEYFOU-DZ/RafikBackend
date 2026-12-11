const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { verifyToken, verifySpecialist } = require('../middleware/auth');

router.use(verifyToken);

router.put('/profile', userController.updateProfile);
router.post('/assessment', userController.submitAssessment);
router.post('/purchase/box', userController.purchaseBox);
router.post('/purchase/podcast', userController.purchasePodcast);
router.post('/sessions/book', userController.bookGroupSession);

router.get('/appointments', userController.getMyAppointments);
router.post('/appointments', userController.createAppointment);
router.patch('/appointments/:id/status', verifySpecialist, userController.updateAppointmentStatus);

router.get('/specialist/stats', verifySpecialist, userController.getSpecialistStats);

module.exports = router;
