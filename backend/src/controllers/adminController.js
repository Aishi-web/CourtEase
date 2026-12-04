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

// GET ALL COURTS FOR ADMIN
const getAllCourts = async (req, res) => {
    try {
        const [courts] = await db.execute(
            `SELECT
                court_id,
                court_name,
                court_type,
                hourly_rate,
                description,
                is_active
             FROM courts
             ORDER BY court_id ASC`
        );

        res.status(200).json({
            message: 'Courts retrieved successfully!',
            courts
        });

    } catch (error) {
        console.error('Get All Courts Error:', error);

        res.status(500).json({
            message: 'Unable to retrieve courts.'
        });
    }
};

// GET ALL COURTS FOR CUSTOMERS
const getCustomerCourts = async (req, res) => {
    try {
        const [courts] = await db.execute(
            `SELECT
                court_id,
                court_name,
                court_type,
                hourly_rate,
                description,
                is_active
             FROM courts
             ORDER BY court_id ASC`
        );

        res.status(200).json({
            message: 'Customer courts retrieved successfully!',
            courts
        });

    } catch (error) {
        console.error('Get Customer Courts Error:', error);

        res.status(500).json({
            message: 'Unable to retrieve courts.'
        });
    }
};

// UPDATE COURT STATUS
const updateCourtStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { is_active } = req.body;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                message: 'Invalid court ID.'
            });
        }

        if (![0, 1].includes(is_active)) {
            return res.status(400).json({
                message: 'Invalid court status.'
            });
        }

        const [result] = await db.execute(
            `UPDATE courts
             SET is_active = ?
             WHERE court_id = ?`,
            [is_active, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Court not found.'
            });
        }

        res.status(200).json({
            message: `Court ${is_active === 1 ? 'activated' : 'deactivated'} successfully!`
        });

    } catch (error) {
        console.error('Update Court Status Error:', error);

        res.status(500).json({
            message: 'Unable to update court status.'
        });
    }
};

// GET ALL CUSTOMERS
const getAllCustomers = async (req, res) => {
    try {
        const [customers] = await db.execute(
            `SELECT
                user_id,
                full_name,
                email,
                contact_number,
                role,
                created_at
             FROM users
             WHERE role = 'customer'
             ORDER BY created_at DESC`
        );

        res.status(200).json({
            message: 'Customers retrieved successfully!',
            customers
        });

    } catch (error) {
        console.error('Get All Customers Error:', error);

        res.status(500).json({
            message: 'Unable to retrieve customers.'
        });
    }
};

module.exports = {
    getAdminDashboard,
    getAllReservations,
    updateReservationStatus,
    getAllCourts,
    getCustomerCourts,
    updateCourtStatus,
    getAllCustomers
};