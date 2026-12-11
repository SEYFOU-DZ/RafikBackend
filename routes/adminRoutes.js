const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { verifyToken, verifyAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(verifyToken, verifyAdmin);

router.get('/stats', adminController.getOverviewStats);
router.get('/users', adminController.getUsers);
router.get('/orders', adminController.getOrders);

router.post('/upload', upload.single('file'), adminController.uploadFile);

router.get('/boxes', adminController.getAllBoxesAdmin);
router.post('/boxes', adminController.createBox);
router.put('/boxes/:id', adminController.updateBox);
router.delete('/boxes/:id', adminController.deleteBox);

router.get('/podcasts', adminController.getAllPodcastsAdmin);
router.post('/podcasts', adminController.createPodcast);
router.put('/podcasts/:id', adminController.updatePodcast);
router.delete('/podcasts/:id', adminController.deletePodcast);

router.get('/sessions', adminController.getAllSessionsAdmin);
router.post('/sessions', adminController.createGroupSession);
router.put('/sessions/:id', adminController.updateGroupSession);
router.delete('/sessions/:id', adminController.deleteGroupSession);

router.get('/questions', adminController.getAllQuestionsAdmin);
router.post('/questions', adminController.createQuestion);
router.put('/questions/:id', adminController.updateQuestion);
router.delete('/questions/:id', adminController.deleteQuestion);

module.exports = router;
