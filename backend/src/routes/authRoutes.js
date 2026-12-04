const express = require('express');
const router = express.Router();

const {
    register,
    login,
    adminLogin
} = require('../controllers/authController');

const verifyToken = require('../middleware/authMiddleware');
const verifyAdmin = require('../middleware/adminMiddleware');

// Customer registration
router.post('/register', register);

// Customer login
router.post('/login', login);

// Admin login
router.post('/admin-login', adminLogin);

// Protected customer profile
router.get('/me', verifyToken, (req, res) => {
    res.status(200).json({
        message: 'Authentication successful!',
        user: req.user
    });
});

// Protected admin route
router.get('/admin/me', verifyToken, verifyAdmin, (req, res) => {
    res.status(200).json({
        message: 'Admin authentication successful!',
        admin: req.user
    });
});

module.exports = router;