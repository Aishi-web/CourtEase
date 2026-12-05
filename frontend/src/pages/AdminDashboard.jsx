
import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  ClipboardList,
  Building2,
  LogOut,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw
} from 'lucide-react';

function AdminDashboard() {
  const navigate = useNavigate();

  const [summary, setSummary] = useState({
    totalReservations: 0,
    pendingReservations: 0,
    confirmedReservations: 0,
    cancelledReservations: 0,
    expiredReservations: 0,
    activeCourts: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('courtease_admin_token');

      if (!token) {
        navigate('/admin/login');
        return;
      }

      const response = await fetch(
        'https://courtease-production.up.railway.app/api/reservations/admin/dashboard',
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load dashboard.');
      }

      setSummary(data.summary);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('courtease_admin_token');
    localStorage.removeItem('courtease_user');
    navigate('/admin/login');
  };

  const stats = [
    {
      title: 'Total Reservations',
      value: summary.totalReservations,
      icon: CalendarDays,
      color: 'bg-blue-100 text-blue-600'
    },
    {
      title: 'Pending',
      value: summary.pendingReservations,
      icon: Clock,
      color: 'bg-yellow-100 text-yellow-600'
    },
    {
      title: 'Confirmed',
      value: summary.confirmedReservations,
      icon: CheckCircle2,
      color: 'bg-green-100 text-green-600'
    },
    {
      title: 'Cancelled',
      value: summary.cancelledReservations,
      icon: XCircle,
      color: 'bg-red-100 text-red-600'
    },
    {
      title: 'Expired',
      value: summary.expiredReservations,
      icon: AlertCircle,
      color: 'bg-gray-100 text-gray-600'
    },
    {
      title: 'Active Courts',
      value: summary.activeCourts,
      icon: Building2,
      color: 'bg-purple-100 text-purple-600'
    }
  ];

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
            className="flex items-center gap-3 px-4 py-3 rounded-lg bg-blue-50 text-blue-700 font-semibold"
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
              Dashboard
            </h2>
            <p className="text-gray-500 mt-1">
              Welcome to your CourtEase administration panel.
            </p>
          </div>

          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60"
          >
            <RefreshCw size={18} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mb-6">
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-xl p-10 text-center text-gray-500 shadow-sm">
            Loading dashboard data...
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.title}
                  className="bg-white p-6 rounded-xl shadow-sm border border-gray-100"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500 font-medium">
                        {stat.title}
                      </p>

                      <h3 className="text-3xl font-bold text-gray-800 mt-3">
                        {stat.value}
                      </h3>
                    </div>

                    <div className={`p-4 rounded-xl ${stat.color}`}>
                      <Icon size={25} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </main>
    </div>
  );
}

export default AdminDashboard;
