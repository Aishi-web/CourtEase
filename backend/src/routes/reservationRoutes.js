const express = require('express');
const router = express.Router();

const {
    createReservation,
    getUnavailableSlots,
    getMyReservations
} = require('../controllers/reservationController');

const {
    getAdminDashboard,
    getAllReservations,
    updateReservationStatus
} = require('../controllers/adminController');

const verifyToken = require('../middleware/authMiddleware');
const verifyAdmin = require('../middleware/adminMiddleware');

// Customer Routes

router.get('/availability', verifyToken, getUnavailableSlots);

router.get('/my', verifyToken, getMyReservations);

router.post('/', verifyToken, createReservation);

// Admin Routes

router.get('/admin/dashboard', verifyToken, verifyAdmin, getAdminDashboard);

router.get('/admin/all', verifyToken, verifyAdmin, getAllReservations);

router.patch('/admin/:id/status', verifyToken, verifyAdmin, updateReservationStatus);

module.exports = router;