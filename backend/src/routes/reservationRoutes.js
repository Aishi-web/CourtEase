const express = require('express');
const router = express.Router();

const {
    createReservation,
    getUnavailableSlots,
    getMyReservations
} = require('../controllers/reservationController');

const verifyToken = require('../middleware/authMiddleware');

// Get unavailable time slots
router.get('/availability', verifyToken, getUnavailableSlots);

// Get logged-in customer's reservations
router.get('/my', verifyToken, getMyReservations);

// Create a reservation
router.post('/', verifyToken, createReservation);

module.exports = router;