
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarDays, Lock, Mail, Eye, EyeOff } from 'lucide-react';

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('https://courtease-production.up.railway.app/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email,
          password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed.');
      }

      localStorage.setItem('courtease_customer_token', data.token);

      navigate('/home');

    } catch (err) {
      setError(err.message || 'Unable to connect to the server.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f8f6] flex flex-col">
      <header className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-6 py-5">
          <Link to="/login" className="flex items-center gap-3 w-fit">
            <div className="bg-[#245f47] text-white p-2.5 rounded-xl">
              <CalendarDays size={23} />
            </div>

            <span className="text-xl font-bold text-gray-900">
              Court<span className="text-[#245f47]">Ease</span>
            </span>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-12">
        <div className="bg-white w-full max-w-md rounded-2xl shadow-sm border border-gray-100 p-8">

          <div className="text-center mb-8">
            <div className="mx-auto bg-[#eaf3ed] text-[#245f47] w-14 h-14 rounded-xl flex items-center justify-center mb-4">
              <Lock size={26} />
            </div>

            <h1 className="text-2xl font-bold text-gray-900">
              Welcome back!
            </h1>

            <p className="text-sm text-gray-500 mt-2">
              Sign in to your CourtEase account
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">

            {/* EMAIL */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>

              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  required
                  className="w-full border border-gray-200 rounded-lg pl-10 pr-4 py-3 text-sm outline-none focus:border-[#245f47] focus:ring-2 focus:ring-[#245f47]/10"
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>

              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />

                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full border border-gray-200 rounded-lg pl-10 pr-11 py-3 text-sm outline-none focus:border-[#245f47] focus:ring-2 focus:ring-[#245f47]/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#245f47]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 rounded-lg p-3">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#245f47] hover:bg-[#194a36] disabled:opacity-60 text-white font-semibold py-3 rounded-lg transition"
            >
              {loading ? 'Signing in...' : 'Login'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-7">
            Don't have an account?{' '}
            <Link
              to="/register"
              className="text-[#245f47] font-semibold hover:underline"
            >
              Create Account
            </Link>
          </p>

          <div className="border-t border-gray-100 mt-6 pt-5 text-center">
            <Link
              to="/admin/login"
              className="text-sm text-gray-500 hover:text-[#245f47] font-medium transition"
            >
              Admin Login
            </Link>
          </div>

        </div>
      </main>

      <footer className="text-center text-xs text-gray-400 py-5">
        © {new Date().getFullYear()} CourtEase. All rights reserved.
      </footer>
    </div>
  );
}

export default Login;
