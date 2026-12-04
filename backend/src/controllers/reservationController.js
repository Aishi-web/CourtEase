
const db = require('../config/db');

// CREATE RESERVATION
const createReservation = async (req, res) => {
    const connection = await db.getConnection();
    let transactionStarted = false;

    try {
        const { court_id, reservation_date, start_time, end_time } = req.body;

        if (!court_id || !reservation_date || !start_time || !end_time) {
            return res.status(400).json({
                message: 'Please complete all reservation details.'
            });
        }

        // Validate booking date
        const today = new Date();
        const bookingDate = new Date(`${reservation_date}T00:00:00`);

        const nextMonthEnd = new Date(
            today.getFullYear(),
            today.getMonth() + 2,
            0
        );

        const todayOnly = new Date(
            today.getFullYear(),
            today.getMonth(),
            today.getDate()
        );

        if (
            Number.isNaN(bookingDate.getTime()) ||
            bookingDate < todayOnly ||
            bookingDate > nextMonthEnd
        ) {
            return res.status(400).json({
                message: 'Bookings are only allowed for today onwards within the current and next calendar month.'
            });
        }

        // Validate time range
        const startMinutes =
            Number(start_time.slice(0, 2)) * 60 +
            Number(start_time.slice(3, 5));

        const endMinutes =
            Number(end_time.slice(0, 2)) * 60 +
            Number(end_time.slice(3, 5));

        if (
            !/^\d{2}:\d{2}$/.test(start_time) ||
            !/^\d{2}:\d{2}$/.test(end_time) ||
            startMinutes < 480 ||
            endMinutes > 1200 ||
            endMinutes <= startMinutes ||
            startMinutes % 60 !== 0 ||
            endMinutes % 60 !== 0
        ) {
            return res.status(400).json({
                message: 'Invalid booking time. Reservations must be within 8 AM to 8 PM using whole-hour slots.'
            });
        }

        const totalHours = (endMinutes - startMinutes) / 60;

        await connection.beginTransaction();
        transactionStarted = true;

        // Check court availability and lock the court row
        const [courts] = await connection.execute(
            `SELECT court_id, hourly_rate
             FROM courts
             WHERE court_id = ? AND is_active = 1
             FOR UPDATE`,
            [court_id]
        );

        if (courts.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                message: 'Court not found or unavailable.'
            });
        }

        // Check overlapping reservations
        const [conflicts] = await connection.execute(
            `SELECT reservation_id
             FROM reservations
             WHERE court_id = ?
             AND reservation_date = ?
             AND status IN ('Pending', 'Confirmed')
             AND start_time < ?
             AND end_time > ?`,
            [court_id, reservation_date, end_time, start_time]
        );

        if (conflicts.length > 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(409).json({
                message: 'This court is already booked for the selected time.'
            });
        }

        const hourlyRate = Number(courts[0].hourly_rate);
        const totalAmount = hourlyRate * totalHours;

        // Save reservation using authenticated customer ID
        const [result] = await connection.execute(
            `INSERT INTO reservations
            (user_id, court_id, reservation_date, start_time, end_time,
             total_hours, total_amount, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending')`,
            [
                req.user.user_id,
                court_id,
                reservation_date,
                start_time,
                end_time,
                totalHours,
                totalAmount
            ]
        );

        await connection.commit();
        transactionStarted = false;

        res.status(201).json({
            message: 'Reservation created successfully!',
            reservation: {
                reservation_id: result.insertId,
                user_id: req.user.user_id,
                court_id,
                reservation_date,
                start_time,
                end_time,
                total_hours: totalHours,
                total_amount: totalAmount,
                status: 'Pending'
            }
        });

    } catch (error) {
        if (transactionStarted) {
            await connection.rollback();
        }

        console.error('Reservation Error:', error);

        res.status(500).json({
            message: 'Something went wrong while creating the reservation.'
        });

    } finally {
        connection.release();
    }
};


// GET UNAVAILABLE TIME SLOTS
const getUnavailableSlots = async (req, res) => {
    try {
        const { court_id, reservation_date } = req.query;

        if (!court_id || !reservation_date) {
            return res.status(400).json({
                message: 'Court ID and reservation date are required.'
            });
        }

        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(reservation_date) ||
            !Number.isInteger(Number(court_id)) ||
            Number(court_id) < 1
        ) {
            return res.status(400).json({
                message: 'Invalid court ID or reservation date.'
            });
        }

        const [reservations] = await db.execute(
            `SELECT
                TIME_FORMAT(start_time, '%H:%i') AS start_time,
                TIME_FORMAT(end_time, '%H:%i') AS end_time
             FROM reservations
             WHERE court_id = ?
             AND reservation_date = ?
             AND status IN ('Pending', 'Confirmed')
             ORDER BY start_time ASC`,
            [court_id, reservation_date]
        );

        res.status(200).json({
            unavailableSlots: reservations
        });

    } catch (error) {
        console.error('Availability Error:', error);

        res.status(500).json({
            message: 'Unable to retrieve court availability.'
        });
    }
};


// GET LOGGED-IN CUSTOMER RESERVATIONS
const getMyReservations = async (req, res) => {
    try {
        const [reservations] = await db.execute(
            `SELECT
                r.reservation_id,
                r.court_id,
                c.court_name,
                c.court_type,
                r.reservation_date,
                r.start_time,
                r.end_time,
                r.total_hours,
                r.total_amount,
                r.status,
                r.created_at
             FROM reservations r
             INNER JOIN courts c
                ON r.court_id = c.court_id
             WHERE r.user_id = ?
             ORDER BY r.reservation_date DESC, r.start_time DESC`,
            [req.user.user_id]
        );

        res.status(200).json({
            reservations
        });

    } catch (error) {
        console.error('My Reservations Error:', error);

        res.status(500).json({
            message: 'Unable to retrieve your reservations.'
        });
    }
};


module.exports = {
    createReservation,
    getUnavailableSlots,
    getMyReservations
};
