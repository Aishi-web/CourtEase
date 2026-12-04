require('dotenv').config();

const express = require('express');
const cors = require('cors');
const db = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const reservationRoutes = require('./routes/reservationRoutes');

const app = express();

app.use(cors());
app.use(express.json());

// Home route
app.get('/', (req, res) => {
    res.send('CourtEase Backend is Running!');
});

// Authentication routes
app.use('/api/auth', authRoutes);

// Reservation routes
app.use('/api/reservations', reservationRoutes);

// Test MySQL connection
db.getConnection()
    .then(connection => {
        console.log('MySQL Database Connected Successfully!');
        connection.release();

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`CourtEase Server running on port ${PORT}`);
        });
    })
    .catch(error => {
        console.error('MySQL Connection Failed:', error.message);
    });
