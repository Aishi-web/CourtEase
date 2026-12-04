
const express = require('express');
const router = express.Router();

const { register, login } = require('../controllers/authController');
const verifyToken = require('../middleware/authMiddleware');

// Registration
router.post('/register', register);

// Login
router.post('/login', login);

// Protected customer profile
router.get('/me', verifyToken, (req, res) => {
    res.status(200).json({
        message: 'Authentication successful!',
        user: req.user
    });
});

module.exports = router;
