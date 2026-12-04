require('dotenv').config();

const express = require('express');
const cors = require('cors');
const db = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const reservationRoutes = require('./routes/reservationRoutes');

const app = express();

app.use(cors());
app.use(express.json());

// AUTOMATIC RESERVATION EXPIRATION
const EXPIRATION_CHECK_INTERVAL = 60 * 1000;

// Check and expire pending reservations
const expirePendingReservations = async () => {
    try {
        const [result] = await db.execute(
            `UPDATE reservations
             SET status = 'Expired'
             WHERE status = 'Pending'
             AND (
                reservation_date < CURDATE()
                OR (
                    reservation_date = CURDATE()
                    AND start_time <= CURTIME()
                )
             )`
        );

        if (result.affectedRows > 0) {
            console.log(
                `${result.affectedRows} pending reservation(s) automatically expired.`
            );
        }

    } catch (error) {
        console.error(
            'Automatic Expiration Error:',
            error.message
        );
    }
};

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

        // Run expiration checker immediately
        expirePendingReservations();

        // Repeat expiration check every minute
        setInterval(() => {
            expirePendingReservations();
        }, EXPIRATION_CHECK_INTERVAL);

        console.log('Automatic Reservation Expiration Enabled!');

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`CourtEase Server running on port ${PORT}`);
        });
    })
    .catch(error => {
        console.error('MySQL Connection Failed:', error.message);
    });
