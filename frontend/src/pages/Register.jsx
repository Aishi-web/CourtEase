import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff
} from 'lucide-react';

function Register() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister(e) {
    e.preventDefault();

    setError('');
    setSuccess('');

    // Password must contain letters and numbers only
    const passwordRegex = /^(?=.*[A-Za-z])(?=.*[0-9])[A-Za-z0-9]{8,}$/;

    if (!passwordRegex.test(password)) {
      setError('Password must be at least 8 characters and contain only letters and numbers.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('http://https://courtease-production.up.railway.app/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          full_name: fullName,
          email,
          contact_number: contactNumber,
          password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed.');
      }

      setSuccess('Account created successfully! You can now log in.');

      setFullName('');
      setEmail('');
      setContactNumber('');
      setPassword('');
      setConfirmPassword('');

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
              <User size={26} />
            </div>

            <h1 className="text-2xl font-bold text-gray-900">
              Create an Account
            </h1>

            <p className="text-sm text-gray-500 mt-2">
              Sign up to start booking your court
            </p>
          </div>

          <form onSubmit={handleRegister} className="space-y-5">

            {/* FULL NAME */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Full Name
              </label>

              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />

                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                  className="w-full border border-gray-200 rounded-lg pl-10 pr-4 py-3 text-sm outline-none focus:border-[#245f47] focus:ring-2 focus:ring-[#245f47]/10"
                />
              </div>
            </div>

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

            {/* CONTACT NUMBER */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Contact Number
              </label>

              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />

                <input
                  type="tel"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  placeholder="Enter your contact number"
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
                  placeholder="Create a password"
                  minLength={8}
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

              <p className="text-xs text-gray-400 mt-2">
                Password must be at least 8 characters and contain letters and numbers only.
              </p>
            </div>

            {/* CONFIRM PASSWORD */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Confirm Password
              </label>

              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />

                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  required
                  className="w-full border border-gray-200 rounded-lg pl-10 pr-11 py-3 text-sm outline-none focus:border-[#245f47] focus:ring-2 focus:ring-[#245f47]/10"
                />

                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#245f47]"
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 rounded-lg p-3">
                {error}
              </p>
            )}

            {success && (
              <p className="text-sm text-green-700 bg-green-50 rounded-lg p-3">
                {success}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#245f47] hover:bg-[#194a36] disabled:opacity-60 text-white font-semibold py-3 rounded-lg transition"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>

          </form>

          <p className="text-center text-sm text-gray-500 mt-7">
            Already have an account?{' '}
            <Link
              to="/login"
              className="text-[#245f47] font-semibold hover:underline"
            >
              Login
            </Link>
          </p>

        </div>
      </main>

      <footer className="text-center text-xs text-gray-400 py-5">
        © {new Date().getFullYear()} CourtEase. All rights reserved.
      </footer>

    </div>
  );
}

export default Register;