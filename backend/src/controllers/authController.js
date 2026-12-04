
const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// CUSTOMER REGISTRATION
const register = async (req, res) => {
    try {
        const { full_name, email, contact_number, password } = req.body;

        if (!full_name || !email || !contact_number || !password) {
            return res.status(400).json({
                message: 'Please complete all required fields.'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: 'Password must be at least 8 characters.'
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        const [existingUser] = await db.execute(
            'SELECT user_id FROM users WHERE email = ?',
            [cleanEmail]
        );

        if (existingUser.length > 0) {
            return res.status(409).json({
                message: 'Email is already registered.'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await db.execute(
            `INSERT INTO users
            (full_name, email, contact_number, password_hash, role)
            VALUES (?, ?, ?, ?, 'customer')`,
            [
                full_name.trim(),
                cleanEmail,
                contact_number.trim(),
                hashedPassword
            ]
        );

        res.status(201).json({
            message: 'Account registered successfully!',
            user: {
                user_id: result.insertId,
                full_name: full_name.trim(),
                email: cleanEmail,
                contact_number: contact_number.trim(),
                role: 'customer'
            }
        });

    } catch (error) {
        console.error('Registration Error:', error);

        res.status(500).json({
            message: 'Something went wrong during registration.'
        });
    }
};

// CUSTOMER LOGIN
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: 'Please enter your email and password.'
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        // Only allow customer accounts
        const [users] = await db.execute(
            'SELECT * FROM users WHERE email = ? AND role = ?',
            [cleanEmail, 'customer']
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const user = users[0];

        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const token = jwt.sign(
            {
                user_id: user.user_id,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.status(200).json({
            message: 'Login successful!',
            token,
            user: {
                user_id: user.user_id,
                full_name: user.full_name,
                email: user.email,
                contact_number: user.contact_number,
                role: user.role
            }
        });

    } catch (error) {
        console.error('Login Error:', error);

        res.status(500).json({
            message: 'Something went wrong during login.'
        });
    }
};

// ADMIN LOGIN
const adminLogin = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: 'Please enter your email and password.'
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        const [users] = await db.execute(
            'SELECT * FROM users WHERE email = ? AND role = ?',
            [cleanEmail, 'admin']
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: 'Invalid admin email or password.'
            });
        }

        const admin = users[0];

        const passwordMatch = await bcrypt.compare(
            password,
            admin.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: 'Invalid admin email or password.'
            });
        }

        const token = jwt.sign(
            {
                user_id: admin.user_id,
                role: admin.role
            },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.status(200).json({
            message: 'Admin login successful!',
            token,
            user: {
                user_id: admin.user_id,
                full_name: admin.full_name,
                email: admin.email,
                role: admin.role
            }
        });

    } catch (error) {
        console.error('Admin Login Error:', error);

        res.status(500).json({
            message: 'Something went wrong during admin login.'
        });
    }
};

module.exports = {
    register,
    login,
    adminLogin
};