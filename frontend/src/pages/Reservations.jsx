
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  ClipboardList,
  Building2,
  LogOut,
  RefreshCw,
  CheckCircle2,
  XCircle
} from 'lucide-react';

function Reservations() {
  const navigate = useNavigate();

  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [filter, setFilter] = useState('All');

  const fetchReservations = async () => {
    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('courtease_admin_token');

      if (!token) {
        navigate('/admin/login');
        return;
      }

      const response = await fetch(
        'https://courtease-production.up.railway.app/api/reservations/admin/all',
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load reservations.');
      }

      setReservations(data.reservations || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReservations();
  }, []);

  const handleUpdateStatus = async (id, status) => {
    const action = status === 'Confirmed' ? 'confirm' : 'cancel';

    if (!window.confirm(`Are you sure you want to ${action} this reservation?`)) {
      return;
    }

    try {
      setUpdatingId(id);
      setError('');

      const token = localStorage.getItem('courtease_admin_token');

      const response = await fetch(
        `https://courtease-production.up.railway.app/api/reservations/admin/${id}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ status })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update reservation.');
      }

      await fetchReservations();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('courtease_admin_token');
    localStorage.removeItem('courtease_user');
    navigate('/admin/login');
  };

  // Format reservation date using Philippine timezone
  const formatDate = (date) => {
    if (!date) return 'N/A';

    let formattedDate;

    // Handle date-only values without timezone conversion
    if (
      typeof date === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
      const [year, month, day] = date.split('-').map(Number);

      formattedDate = new Date(year, month - 1, day);
    } else {
      // Handle ISO timestamps using Philippine timezone
      formattedDate = new Date(date);
    }

    if (Number.isNaN(formattedDate.getTime())) {
      return 'N/A';
    }

    return formattedDate.toLocaleDateString('en-PH', {
      timeZone: 'Asia/Manila',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatTime = (time) => {
    if (!time) return 'N/A';

    const [hour, minute] = String(time).split(':');
    const date = new Date();

    date.setHours(Number(hour), Number(minute), 0, 0);

    return date.toLocaleTimeString('en-PH', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case 'Pending':
        return 'bg-yellow-100 text-yellow-700';
      case 'Confirmed':
        return 'bg-green-100 text-green-700';
      case 'Cancelled':
        return 'bg-red-100 text-red-700';
      case 'Expired':
        return 'bg-gray-100 text-gray-600';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  const filteredReservations = reservations.filter((reservation) => {
    return filter === 'All' || reservation.status === filter;
  });

  return (
    <div className="min-h-screen bg-gray-100 flex">

      {/* Sidebar */}
      <aside className="w-64 bg-white shadow-md hidden md:flex flex-col">
        <div className="px-6 py-7 border-b">
          <h1 className="text-2xl font-bold text-blue-700">
            CourtEase
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Admin Panel
          </p>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">

          <Link
            to="/admin/dashboard"
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-blue-700 transition"
          >
            <LayoutDashboard size={20} />
            Dashboard
          </Link>

          <Link
            to="/admin/reservations"
            className="flex items-center gap-3 px-4 py-3 rounded-lg bg-blue-50 text-blue-700 font-semibold"
          >
            <ClipboardList size={20} />
            Reservations
          </Link>

          <Link
            to="/admin/courts"
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-blue-700 transition"
          >
            <Building2 size={20} />
            Courts
          </Link>

          <Link
            to="/admin/customers"
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-blue-700 transition"
          >
            <Users size={20} />
            Customers
          </Link>

        </nav>

        <div className="p-4 border-t">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg transition"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10">

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-gray-800">
              Reservations
            </h2>
            <p className="text-gray-500 mt-1">
              View and manage customer reservations.
            </p>
          </div>

          <button
            onClick={fetchReservations}
            disabled={loading}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60"
          >
            <RefreshCw size={18} />
            Refresh
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-xl shadow-sm mb-6">
          <div className="flex flex-wrap items-center gap-2">
            {['All', 'Pending', 'Confirmed', 'Cancelled', 'Expired'].map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                  filter === status
                    ? 'bg-blue-700 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Reservations Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">

          {loading ? (
            <div className="p-10 text-center text-gray-500">
              Loading reservations...
            </div>
          ) : filteredReservations.length === 0 ? (
            <div className="p-10 text-center">
              <CalendarDays size={40} className="mx-auto text-gray-300 mb-3" />
              <h3 className="text-lg font-semibold text-gray-700">
                No reservations found
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                There are no reservations under this category.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Customer</th>
                    <th className="px-5 py-4 font-semibold">Court</th>
                    <th className="px-5 py-4 font-semibold">Schedule</th>
                    <th className="px-5 py-4 font-semibold">Duration</th>
                    <th className="px-5 py-4 font-semibold">Amount</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 font-semibold">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredReservations.map((reservation) => (
                    <tr
                      key={reservation.reservation_id}
                      className="hover:bg-gray-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-gray-800">
                          {reservation.full_name}
                        </p>
                        <p className="text-gray-500 text-xs mt-1">
                          {reservation.email}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-gray-800">
                          {reservation.court_name}
                        </p>
                        <p className="text-gray-500 text-xs mt-1">
                          {reservation.court_type}
                        </p>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <p className="font-medium text-gray-800">
                          {formatDate(reservation.reservation_date)}
                        </p>
                        <p className="text-gray-500 text-xs mt-1">
                          {formatTime(reservation.start_time)} - {formatTime(reservation.end_time)}
                        </p>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        {reservation.total_hours} hour(s)
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap font-semibold text-gray-800">
                        ₱{Number(reservation.total_amount).toLocaleString('en-PH', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}
                      </td>

                      <td className="px-5 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusStyle(reservation.status)}`}>
                          {reservation.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        {reservation.status === 'Pending' ? (
                          <div className="flex flex-col gap-2 min-w-[100px]">
                            <button
                              onClick={() => handleUpdateStatus(reservation.reservation_id, 'Confirmed')}
                              disabled={updatingId === reservation.reservation_id}
                              className="flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
                            >
                              <CheckCircle2 size={15} />
                              Confirm
                            </button>

                            <button
                              onClick={() => handleUpdateStatus(reservation.reservation_id, 'Cancelled')}
                              disabled={updatingId === reservation.reservation_id}
                              className="flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              <XCircle size={15} />
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <span className="text-gray-400 text-xs">
                            No actions available
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="text-sm text-gray-500 mt-4">
          Showing {filteredReservations.length} of {reservations.length} reservations
        </p>

      </main>
    </div>
  );
}

export default Reservations;
