
import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  Building2,
  LogOut,
  RefreshCw,
  Search,
  UserRound
} from 'lucide-react';

function Customers() {
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('courtease_admin_token');

      if (!token) {
        navigate('/admin/login');
        return;
      }

      const response = await fetch(
        'https://courtease-production.up.railway.app/api/reservations/admin/customers',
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

        throw new Error(data.message || 'Unable to load customers.');
      }

      setCustomers(data.customers || []);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('courtease_admin_token');
    localStorage.removeItem('courtease_user');
    navigate('/admin/login');
  };

  const filteredCustomers = customers.filter((customer) => {
    const search = searchTerm.toLowerCase();

    return (
      customer.full_name.toLowerCase().includes(search) ||
      customer.email.toLowerCase().includes(search) ||
      customer.contact_number.toLowerCase().includes(search)
    );
  });

  const formatDate = (date) => {
    if (!date) return 'N/A';

    return new Date(date).toLocaleDateString('en-PH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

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
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-blue-700 transition"
          >
            <Building2 size={20} />
            Courts
          </Link>

          <Link
            to="/admin/customers"
            className="flex items-center gap-3 px-4 py-3 rounded-lg bg-blue-50 text-blue-700 font-semibold"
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
              Customers Management
            </h2>
            <p className="text-gray-500 mt-1">
              View and manage your registered customers.
            </p>
          </div>

          <button
            onClick={fetchCustomers}
            disabled={loading}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60"
          >
            <RefreshCw size={18} />
            Refresh
          </button>
        </div>

        {/* Customer Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500 font-medium">
              Total Registered Customers
            </p>

            <h3 className="text-3xl font-bold text-gray-800 mt-2">
              {customers.length}
            </h3>
          </div>

          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500 font-medium">
              Matching Customers
            </p>

            <h3 className="text-3xl font-bold text-blue-700 mt-2">
              {filteredCustomers.length}
            </h3>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Search */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-6">
          <div className="relative">
            <Search
              size={20}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, email, or contact number..."
              className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Customers Table */}
        {loading ? (
          <div className="bg-white rounded-xl p-10 text-center text-gray-500 shadow-sm">
            Loading customers...
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="bg-white rounded-xl p-10 text-center text-gray-500 shadow-sm">
            <UserRound size={40} className="mx-auto mb-3 text-gray-300" />

            {searchTerm
              ? 'No matching customers found.'
              : 'No registered customers found.'}
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                      Customer
                    </th>

                    <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                      Email
                    </th>

                    <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                      Contact Number
                    </th>

                    <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                      Date Registered
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredCustomers.map((customer) => (
                    <tr
                      key={customer.user_id}
                      className="hover:bg-gray-50 transition"
                    >
                      <td className="px-6 py-5">
                        <p className="font-semibold text-gray-800">
                          {customer.full_name}
                        </p>

                        <p className="text-sm text-gray-500 mt-1">
                          Customer #{customer.user_id}
                        </p>
                      </td>

                      <td className="px-6 py-5 text-gray-600">
                        {customer.email}
                      </td>

                      <td className="px-6 py-5 text-gray-600">
                        {customer.contact_number}
                      </td>

                      <td className="px-6 py-5 text-gray-600">
                        {formatDate(customer.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}

export default Customers;
