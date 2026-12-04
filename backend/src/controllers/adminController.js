const db = require('../config/db');

// GET ADMIN DASHBOARD SUMMARY
const getAdminDashboard = async (req, res) => {
    try {
        const [reservationCounts] = await db.execute(
            `SELECT
                COUNT(*) AS totalReservations,
                SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pendingReservations,
                SUM(CASE WHEN status = 'Confirmed' THEN 1 ELSE 0 END) AS confirmedReservations,
                SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelledReservations,
                SUM(CASE WHEN status = 'Expired' THEN 1 ELSE 0 END) AS expiredReservations
             FROM reservations`
        );

        const [courtCounts] = await db.execute(
            `SELECT COUNT(*) AS activeCourts
             FROM courts
             WHERE is_active = 1`
        );

        const summary = {
            totalReservations: Number(reservationCounts[0].totalReservations),
            pendingReservations: Number(reservationCounts[0].pendingReservations),
            confirmedReservations: Number(reservationCounts[0].confirmedReservations),
            cancelledReservations: Number(reservationCounts[0].cancelledReservations),
            expiredReservations: Number(reservationCounts[0].expiredReservations),
            activeCourts: Number(courtCounts[0].activeCourts)
        };

        res.status(200).json({
            message: 'Admin dashboard data retrieved successfully!',
            summary
        });

    } catch (error) {
        console.error('Admin Dashboard Error:', error);
        res.status(500).json({
            message: 'Unable to retrieve admin dashboard data.'
        });
    }
};

// GET ALL RESERVATIONS
const getAllReservations = async (req, res) => {
    try {
        const [reservations] = await db.execute(
            `SELECT
                r.reservation_id,
                r.user_id,
                r.court_id,
                r.reservation_date,
                r.start_time,
                r.end_time,
                r.total_hours,
                r.total_amount,
                r.status,
                r.created_at,
                u.full_name,
                u.email,
                c.court_name,
                c.court_type,
                c.hourly_rate
             FROM reservations r
             INNER JOIN users u ON r.user_id = u.user_id
             INNER JOIN courts c ON r.court_id = c.court_id
             ORDER BY r.created_at DESC`
        );

        res.status(200).json({
            message: 'Reservations retrieved successfully!',
            reservations
        });

    } catch (error) {
        console.error('Get All Reservations Error:', error);
        res.status(500).json({
            message: 'Unable to retrieve reservations.'
        });
    }
};

// UPDATE RESERVATION STATUS
const updateReservationStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!['Confirmed', 'Cancelled'].includes(status)) {
            return res.status(400).json({
                message: 'Invalid reservation status.'
            });
        }

        const [result] = await db.execute(
            `UPDATE reservations
             SET status = ?
             WHERE reservation_id = ?
             AND status = 'Pending'`,
            [status, id]
        );

        if (result.affectedRows === 0) {
            return res.status(409).json({
                message: 'Reservation not found or is no longer pending.'
            });
        }

        res.status(200).json({
            message: `Reservation ${status.toLowerCase()} successfully!`
        });

    } catch (error) {
        console.error('Update Reservation Status Error:', error);
        res.status(500).json({
            message: 'Unable to update reservation status.'
        });
    }
};

module.exports = {
    getAdminDashboard,
    getAllReservations,
    updateReservationStatus
};