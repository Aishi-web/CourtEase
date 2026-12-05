
import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  ClipboardList,
  Building2,
  LogOut,
  RefreshCw,
  CheckCircle2,
  XCircle,
  ToggleLeft,
  ToggleRight
} from 'lucide-react';

function Courts() {
  const navigate = useNavigate();

  const [courts, setCourts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const fetchCourts = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');

      const token = localStorage.getItem('courtease_admin_token');

      if (!token) {
        navigate('/admin/login');
        return;
      }

      const response = await fetch(
        'https://courtease-production.up.railway.app/api/reservations/admin/courts',
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem('courtease_admin_token');
          localStorage.removeItem('courtease_user');
          navigate('/admin/login');
          return;
        }

        throw new Error(data.message || 'Unable to load courts.');
      }

      setCourts(data.courts || []);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourts();
  }, []);

  const handleCourtStatus = async (court) => {
    try {
      setUpdatingId(court.court_id);
      setError('');
      setSuccess('');

      const token = localStorage.getItem('courtease_admin_token');
      const newStatus = Number(court.is_active) === 1 ? 0 : 1;

      const response = await fetch(
        `https://courtease-production.up.railway.app/api/reservations/admin/courts/${court.court_id}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            is_active: newStatus
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update court status.');
      }

      setSuccess(data.message || 'Court status updated successfully.');

      await fetchCourts();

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

  const activeCourts = courts.filter(
    (court) => Number(court.is_active) === 1
  ).length;

  const inactiveCourts = courts.length - activeCourts;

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
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-blue-700 transition"
          >
            <ClipboardList size={20} />
            Reservations
          </Link>

          <Link
            to="/admin/courts"
            className="flex items-center gap-3 px-4 py-3 rounded-lg bg-blue-50 text-blue-700 font-semibold"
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
              Courts Management
            </h2>
            <p className="text-gray-500 mt-1">
              Manage your badminton courts and their availability.
            </p>
          </div>

          <button
            onClick={fetchCourts}
            disabled={loading}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60"
          >
            <RefreshCw size={18} />
            Refresh
          </button>
        </div>

        {/* Court Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500 font-medium">
              Total Courts
            </p>
            <h3 className="text-3xl font-bold text-gray-800 mt-2">
              {courts.length}
            </h3>
          </div>

          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500 font-medium">
              Active Courts
            </p>
            <h3 className="text-3xl font-bold text-green-600 mt-2">
              {activeCourts}
            </h3>
          </div>

          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500 font-medium">
              Inactive Courts
            </p>
            <h3 className="text-3xl font-bold text-red-600 mt-2">
              {inactiveCourts}
            </h3>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mb-6">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 p-4 rounded-lg mb-6">
            {success}
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-xl p-10 text-center text-gray-500 shadow-sm">
            Loading courts...
          </div>
        ) : courts.length === 0 ? (
          <div className="bg-white rounded-xl p-10 text-center text-gray-500 shadow-sm">
            No courts found.
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                      Court
                    </th>
                    <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                      Type
                    </th>
                    <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                      Rate / Hour
                    </th>
                    <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                      Status
                    </th>
                    <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {courts.map((court) => {
                    const isActive = Number(court.is_active) === 1;
                    const isUpdating = updatingId === court.court_id;

                    return (
                      <tr
                        key={court.court_id}
                        className="hover:bg-gray-50 transition"
                      >
                        <td className="px-6 py-5">
                          <p className="font-semibold text-gray-800">
                            {court.court_name}
                          </p>
                          <p className="text-sm text-gray-500 mt-1">
                            {court.description}
                          </p>
                        </td>

                        <td className="px-6 py-5">
                          <span
                            className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${
                              court.court_type === 'Premium'
                                ? 'bg-purple-100 text-purple-700'
                                : 'bg-blue-100 text-blue-700'
                            }`}
                          >
                            {court.court_type}
                          </span>
                        </td>

                        <td className="px-6 py-5 text-gray-700 font-medium">
                          ₱{Number(court.hourly_rate).toFixed(2)}
                        </td>

                        <td className="px-6 py-5">
                          {isActive ? (
                            <span className="inline-flex items-center gap-1.5 text-green-700 text-sm font-semibold">
                              <CheckCircle2 size={17} />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-red-600 text-sm font-semibold">
                              <XCircle size={17} />
                              Inactive
                            </span>
                          )}
                        </td>

                        <td className="px-6 py-5">
                          <button
                            onClick={() => handleCourtStatus(court)}
                            disabled={isUpdating}
                            className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition disabled:opacity-50 ${
                              isActive
                                ? 'bg-red-50 text-red-600 hover:bg-red-100'
                                : 'bg-green-50 text-green-700 hover:bg-green-100'
                            }`}
                          >
                            {isActive ? (
                              <ToggleRight size={19} />
                            ) : (
                              <ToggleLeft size={19} />
                            )}

                            {isUpdating
                              ? 'Updating...'
                              : isActive
                                ? 'Deactivate'
                                : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}

export default Courts;
