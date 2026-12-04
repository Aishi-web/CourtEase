const express = require('express');
const router = express.Router();

const {
    createReservation,
    getUnavailableSlots,
    getMyReservations,
    cancelMyReservation
} = require('../controllers/reservationController');

const {
    getAdminDashboard,
    getAllReservations,
    updateReservationStatus,
    getAllCourts,
    getCustomerCourts,
    updateCourtStatus,
    getAllCustomers
} = require('../controllers/adminController');

const verifyToken = require('../middleware/authMiddleware');
const verifyAdmin = require('../middleware/adminMiddleware');

// Customer Routes
router.get('/courts', verifyToken, getCustomerCourts);
router.get('/availability', verifyToken, getUnavailableSlots);
router.get('/my', verifyToken, getMyReservations);
router.patch('/my/:id/cancel', verifyToken, cancelMyReservation);
router.post('/', verifyToken, createReservation);

// Admin Dashboard Routes
router.get('/admin/dashboard', verifyToken, verifyAdmin, getAdminDashboard);

// Admin Reservations Routes
router.get('/admin/all', verifyToken, verifyAdmin, getAllReservations);
router.patch('/admin/:id/status', verifyToken, verifyAdmin, updateReservationStatus);

// Admin Courts Routes
router.get('/admin/courts', verifyToken, verifyAdmin, getAllCourts);
router.patch('/admin/courts/:id/status', verifyToken, verifyAdmin, updateCourtStatus);

// Admin Customers Routes
router.get('/admin/customers', verifyToken, verifyAdmin, getAllCustomers);

module.exports = router;