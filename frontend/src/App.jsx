import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import MyReservations from './pages/MyReservations';

import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import Reservations from './pages/Reservations';
import Courts from './pages/Courts';
import Customers from './pages/Customers';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Default Route */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Customer Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/home" element={<Home />} />
        <Route path="/my-reservations" element={<MyReservations />} />

        {/* Admin Routes */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/reservations" element={<Reservations />} />
        <Route path="/admin/courts" element={<Courts />} />
        <Route path="/admin/customers" element={<Customers />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;