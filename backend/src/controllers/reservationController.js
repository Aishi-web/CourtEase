const db = require('../config/db');

// GET CURRENT DATE AND TIME IN PHILIPPINES
const getManilaDateTime = () => {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
    }).formatToParts(new Date());

    const values = {};

    parts.forEach((part) => {
        if (part.type !== 'literal') {
            values[part.type] = part.value;
        }
    });

    return {
        date: `${values.year}-${values.month}-${values.day}`,
        year: Number(values.year),
        month: Number(values.month),
        minutes: Number(values.hour) * 60 + Number(values.minute)
    };
};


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

        if (
            !Number.isInteger(Number(court_id)) ||
            Number(court_id) < 1
        ) {
            return res.status(400).json({
                message: 'Invalid court ID.'
            });
        }

        // Validate reservation date format
        if (!/^\d{4}-\d{2}-\d{2}$/.test(reservation_date)) {
            return res.status(400).json({
                message: 'Invalid reservation date.'
            });
        }

        // Check if the date actually exists
        const [year, month, day] = reservation_date.split('-').map(Number);
        const checkedDate = new Date(Date.UTC(year, month - 1, day));

        if (checkedDate.toISOString().slice(0, 10) !== reservation_date) {
            return res.status(400).json({
                message: 'Invalid reservation date.'
            });
        }

        // Get current Philippine date and time
        const manilaTime = getManilaDateTime();

        // Calculate the last day of next calendar month
        const nextMonthEnd = new Date(
            Date.UTC(manilaTime.year, manilaTime.month + 1, 0)
        );

        const maxBookingDate = nextMonthEnd.toISOString().slice(0, 10);

        // Validate booking date
        if (
            reservation_date < manilaTime.date ||
            reservation_date > maxBookingDate
        ) {
            return res.status(400).json({
                message: 'Bookings are only allowed for today onwards within the current and next calendar month.'
            });
        }

        // Validate time format
        if (
            typeof start_time !== 'string' ||
            typeof end_time !== 'string' ||
            !/^\d{2}:\d{2}$/.test(start_time) ||
            !/^\d{2}:\d{2}$/.test(end_time)
        ) {
            return res.status(400).json({
                message: 'Invalid booking time.'
            });
        }

        const startMinutes =
            Number(start_time.slice(0, 2)) * 60 +
            Number(start_time.slice(3, 5));

        const endMinutes =
            Number(end_time.slice(0, 2)) * 60 +
            Number(end_time.slice(3, 5));

        // Validate time range
        if (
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

        // Prevent booking past time slots
        if (
            reservation_date === manilaTime.date &&
            startMinutes <= manilaTime.minutes
        ) {
            return res.status(400).json({
                message: 'This time slot has already started or passed. Please select a future time slot.'
            });
        }

        const totalHours = (endMinutes - startMinutes) / 60;

        await connection.beginTransaction();
        transactionStarted = true;

        // Only active courts can be reserved
        const [courts] = await connection.execute(
            `SELECT court_id, hourly_rate
             FROM courts
             WHERE court_id = ? AND is_active = 1
             FOR UPDATE`,
            [Number(court_id)]
        );

        if (courts.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                message: 'This court is currently unavailable. Please select another court.'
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
            [Number(court_id), reservation_date, end_time, start_time]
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

        // Save reservation
        const [result] = await connection.execute(
            `INSERT INTO reservations
            (user_id, court_id, reservation_date, start_time, end_time,
             total_hours, total_amount, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending')`,
            [
                req.user.user_id,
                Number(court_id),
                reservation_date,
                start_time,
                end_time,
                totalHours,
                totalAmount
            ]
        );

        await connection.commit();
        transactionStarted = false;

        return res.status(201).json({
            message: 'Reservation created successfully!',
            reservation: {
                reservation_id: result.insertId,
                user_id: req.user.user_id,
                court_id: Number(court_id),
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

        return res.status(500).json({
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
            !/^\d+$/.test(String(court_id)) ||
            Number(court_id) < 1 ||
            !/^\d{4}-\d{2}-\d{2}$/.test(reservation_date)
        ) {
            return res.status(400).json({
                message: 'Invalid court ID or reservation date.'
            });
        }

        // Check whether the selected court is active
        const [courts] = await db.execute(
            `SELECT court_id
             FROM courts
             WHERE court_id = ? AND is_active = 1`,
            [Number(court_id)]
        );

        if (courts.length === 0) {
            return res.status(404).json({
                message: 'This court is currently unavailable.'
            });
        }

        // Retrieve unavailable slots
        const [reservations] = await db.execute(
            `SELECT
                TIME_FORMAT(start_time, '%H:%i') AS start_time,
                TIME_FORMAT(end_time, '%H:%i') AS end_time
             FROM reservations
             WHERE court_id = ?
             AND reservation_date = ?
             AND status IN ('Pending', 'Confirmed')
             ORDER BY start_time ASC`,
            [Number(court_id), reservation_date]
        );

        return res.status(200).json({
            unavailableSlots: reservations
        });

    } catch (error) {
        console.error('Availability Error:', error);

        return res.status(500).json({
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
                DATE_FORMAT(r.reservation_date, '%Y-%m-%d') AS reservation_date,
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

        return res.status(200).json({
            reservations
        });

    } catch (error) {
        console.error('My Reservations Error:', error);

        return res.status(500).json({
            message: 'Unable to retrieve your reservations.'
        });
    }
};


// CANCEL CUSTOMER'S OWN PENDING RESERVATION
const cancelMyReservation = async (req, res) => {
    try {
        const reservationId = Number(req.params.id);

        if (
            !Number.isInteger(reservationId) ||
            reservationId < 1
        ) {
            return res.status(400).json({
                message: 'Invalid reservation ID.'
            });
        }

        // Check that the reservation belongs to this customer
        const [reservations] = await db.execute(
            `SELECT reservation_id, status
             FROM reservations
             WHERE reservation_id = ?
             AND user_id = ?`,
            [reservationId, req.user.user_id]
        );

        if (reservations.length === 0) {
            return res.status(404).json({
                message: 'Reservation not found.'
            });
        }

        if (reservations[0].status !== 'Pending') {
            return res.status(409).json({
                message: 'Only pending reservations can be cancelled.'
            });
        }

        // Update only if the reservation is still Pending
        const [result] = await db.execute(
            `UPDATE reservations
             SET status = 'Cancelled'
             WHERE reservation_id = ?
             AND user_id = ?
             AND status = 'Pending'`,
            [reservationId, req.user.user_id]
        );

        if (result.affectedRows === 0) {
            return res.status(409).json({
                message: 'This reservation can no longer be cancelled.'
            });
        }

        return res.status(200).json({
            message: 'Reservation cancelled successfully!'
        });

    } catch (error) {
        console.error('Cancel Reservation Error:', error);

        return res.status(500).json({
            message: 'Unable to cancel reservation.'
        });
    }
};


module.exports = {
    createReservation,
    getUnavailableSlots,
    getMyReservations,
    cancelMyReservation
};