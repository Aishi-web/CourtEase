
import { useEffect, useState, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  Clock,
  MapPin,
  ArrowLeft,
  RefreshCw,
  XCircle
} from 'lucide-react';

const API_URL = 'https://courtease-production.up.railway.app';

function MyReservations() {
  const navigate = useNavigate();
  const isFetchingRef = useRef(false);

  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [cancellingId, setCancellingId] = useState(null);
  const [sortBy, setSortBy] = useState('newest');

  // LOAD CUSTOMER RESERVATIONS
  const loadReservations = useCallback(async (showLoading = true) => {
    if (isFetchingRef.current) return;

    const token = localStorage.getItem('courtease_customer_token');

    if (!token) {
      navigate('/login', { replace: true });
      return;
    }

    isFetchingRef.current = true;

    if (showLoading) {
      setLoading(true);
    }

    setError('');

    try {
      const response = await fetch(
        `${API_URL}/api/reservations/my`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        localStorage.removeItem('courtease_customer_token');
        navigate('/login', { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to load reservations.'
        );
      }

      setReservations(data.reservations || []);

    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      isFetchingRef.current = false;

      if (showLoading) {
        setLoading(false);
      }
    }
  }, [navigate]);

  // INITIAL LOAD + AUTOMATIC REFRESH
  useEffect(() => {
    loadReservations();

    // Refresh every 10 seconds
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadReservations(false);
      }
    }, 10000);

    // Refresh when customer returns to the browser tab
    const handleFocus = () => {
      loadReservations(false);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadReservations(false);
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    );

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      );
    };
  }, [loadReservations]);

  // CANCEL RESERVATION
  async function handleCancelReservation(reservationId) {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this reservation?'
    );

    if (!confirmed) return;

    try {
      setCancellingId(reservationId);
      setError('');
      setSuccess('');

      const token = localStorage.getItem('courtease_customer_token');

      const response = await fetch(
        `${API_URL}/api/reservations/my/${reservationId}/cancel`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        localStorage.removeItem('courtease_customer_token');
        navigate('/login', { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to cancel reservation.'
        );
      }

      setSuccess(data.message || 'Reservation cancelled successfully.');

      await loadReservations();

    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setCancellingId(null);
    }
  }

  // FORMAT DATE WITHOUT TIMEZONE CONVERSION
  function formatDate(date) {
    if (!date) return '';

    const dateOnly = String(date).slice(0, 10);

    const [year, month, day] = dateOnly.split('-').map(Number);

    return new Date(year, month - 1, day).toLocaleDateString(
      'en-US',
      {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      }
    );
  }

  function formatTime(time) {
    if (!time) return '';

    const [hours, minutes] = String(time).slice(0, 5).split(':');
    const date = new Date();

    date.setHours(Number(hours), Number(minutes));

    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit'
    });
  }

  // SORT RESERVATIONS
  function getSortedReservations() {
    const sorted = [...reservations];

    sorted.sort((a, b) => {
      const dateA = String(a.reservation_date).slice(0, 10);
      const dateB = String(b.reservation_date).slice(0, 10);

      const timeA = String(a.start_time || '');
      const timeB = String(b.start_time || '');

      const bookingA = a.created_at
        ? new Date(String(a.created_at).replace(' ', 'T')).getTime()
        : Number(a.reservation_id);

      const bookingB = b.created_at
        ? new Date(String(b.created_at).replace(' ', 'T')).getTime()
        : Number(b.reservation_id);

      switch (sortBy) {
        case 'oldest':
          return bookingA - bookingB;

        case 'upcoming':
          return (
            dateA.localeCompare(dateB) ||
            timeA.localeCompare(timeB)
          );

        case 'latest':
          return (
            dateB.localeCompare(dateA) ||
            timeB.localeCompare(timeA)
          );

        case 'newest':
        default:
          return bookingB - bookingA;
      }
    });

    return sorted;
  }

  function getStatusStyle(status) {
    switch (status?.toLowerCase()) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-700';

      case 'confirmed':
        return 'bg-green-100 text-green-700';

      case 'cancelled':
        return 'bg-red-100 text-red-700';

      default:
        return 'bg-gray-100 text-gray-700';
    }
  }

  const sortedReservations = getSortedReservations();

  return (
    <div className="min-h-screen bg-[#f7f8f6] text-[#202820]">

      {/* NAVBAR */}
      <nav className="border-b border-gray-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-8">

          <Link to="/home" className="text-xl font-bold">
            Court<span className="text-[#357653]">Ease</span>
          </Link>

          <Link
            to="/home"
            className="flex items-center gap-2 text-sm font-semibold text-[#245c43] hover:text-[#357653]"
          >
            <ArrowLeft size={18} />
            Back to Home
          </Link>

        </div>
      </nav>

      {/* MAIN CONTENT */}
      <main className="mx-auto max-w-7xl px-5 py-12 md:px-8">

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">

          <div>
            <p className="text-sm font-bold tracking-wider text-[#357653]">
              CUSTOMER ACCOUNT
            </p>

            <h1 className="mt-2 text-3xl font-bold">
              My Reservations
            </h1>

            <p className="mt-2 text-gray-500">
              View your booking history and reservation status.
            </p>
          </div>

          <button
            onClick={() => loadReservations()}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

        </div>

        {/* SUCCESS */}
        {!loading && success && (
          <div className="mb-6 rounded-xl border border-green-200 bg-green-50 p-5 text-green-700">
            {success}
          </div>
        )}

        {/* LOADING */}
        {loading && (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
            <p className="text-gray-500">
              Loading your reservations...
            </p>
          </div>
        )}

        {/* ERROR */}
        {!loading && error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
            <p>{error}</p>

            <button
              onClick={() => loadReservations()}
              className="mt-3 font-semibold underline"
            >
              Try Again
            </button>
          </div>
        )}

        {/* EMPTY STATE */}
        {!loading && !error && reservations.length === 0 && (
          <div className="rounded-2xl bg-white px-6 py-16 text-center shadow-sm">

            <CalendarDays
              size={48}
              className="mx-auto text-gray-300"
            />

            <h2 className="mt-5 text-xl font-bold">
              No Reservations Yet
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              You haven't made any court reservations yet.
            </p>

            <Link
              to="/home"
              className="mt-6 inline-flex rounded-lg bg-[#245c43] px-6 py-3 font-semibold text-white transition hover:bg-[#194a36]"
            >
              Book a Court
            </Link>

          </div>
        )}

        {/* RESERVATION LIST */}
        {!loading && !error && reservations.length > 0 && (

          <div className="space-y-5">

            <div className="flex flex-wrap items-center justify-between gap-4">

              <p className="text-sm text-gray-500">
                Total Reservations:{' '}
                <strong className="text-[#245c43]">
                  {reservations.length}
                </strong>
              </p>

              {/* SORTING */}
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="reservation-sort"
                  className="text-sm font-semibold text-gray-600"
                >
                  Sort by:
                </label>

                <select
                  id="reservation-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 outline-none transition focus:border-[#357653] focus:ring-2 focus:ring-[#357653]/20"
                >
                  <option value="newest">Newest Booking</option>
                  <option value="oldest">Oldest Booking</option>
                  <option value="upcoming">Upcoming Reservation</option>
                  <option value="latest">Latest Reservation</option>
                </select>
              </div>

            </div>

            {sortedReservations.map((reservation) => (

              <div
                key={reservation.reservation_id}
                className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:shadow-md"
              >

                <div className="flex flex-wrap items-start justify-between gap-4">

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                      Reservation #{reservation.reservation_id}
                    </p>

                    <h2 className="mt-2 text-xl font-bold">
                      {reservation.court_name}
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                      {reservation.court_type} Court
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-4 py-2 text-xs font-bold ${getStatusStyle(reservation.status)}`}
                  >
                    {reservation.status}
                  </span>

                </div>

                <div className="my-5 grid gap-4 border-y border-gray-100 py-5 sm:grid-cols-2 lg:grid-cols-3">

                  <div className="flex items-start gap-3">
                    <CalendarDays className="mt-1 text-[#357653]" size={19} />

                    <div>
                      <p className="text-xs text-gray-400">BOOKING DATE</p>
                      <p className="mt-1 text-sm font-semibold">
                        {formatDate(reservation.reservation_date)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="mt-1 text-[#357653]" size={19} />

                    <div>
                      <p className="text-xs text-gray-400">BOOKING TIME</p>
                      <p className="mt-1 text-sm font-semibold">
                        {formatTime(reservation.start_time)}
                        {' - '}
                        {formatTime(reservation.end_time)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <MapPin className="mt-1 text-[#357653]" size={19} />

                    <div>
                      <p className="text-xs text-gray-400">DURATION</p>
                      <p className="mt-1 text-sm font-semibold">
                        {reservation.total_hours} hour(s)
                      </p>
                    </div>
                  </div>

                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">

                  <div>
                    <p className="text-xs text-gray-400">
                      TOTAL AMOUNT
                    </p>

                    <p className="mt-1 text-xl font-bold text-[#245c43]">
                      ₱{Number(reservation.total_amount).toLocaleString('en-PH', {
                        minimumFractionDigits: 2
                      })}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-3">

                    <p className="text-xs text-gray-400">
                      Reservation ID: #{reservation.reservation_id}
                    </p>

                    {reservation.status === 'Pending' && (
                      <button
                        onClick={() => handleCancelReservation(reservation.reservation_id)}
                        disabled={cancellingId === reservation.reservation_id}
                        className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <XCircle size={17} />
                        {cancellingId === reservation.reservation_id
                          ? 'Cancelling...'
                          : 'Cancel Reservation'}
                      </button>
                    )}

                  </div>

                </div>

              </div>

            ))}

          </div>

        )}

      </main>

      {/* FOOTER */}
      <footer className="mt-12 bg-[#1e392b] px-5 py-8 text-center text-sm text-white">
        <p className="font-bold">
          Court<span className="text-[#a8d5b5]">Ease</span>
        </p>

        <p className="mt-2 text-white/60">
          Making badminton court reservations easier.
        </p>
      </footer>

    </div>
  );
}

export default MyReservations;
