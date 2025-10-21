import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import Home from './components/Home';
import About from './components/About';
import LoginSelection from './components/LoginSelection';
import UserLogin from './components/UserLogin';
import GroupLogin from './components/GroupLogin';
import AdminLogin from './components/AdminLogin';
import UserDashboard from './components/UserDashboard';
import UserShell from './components/UserShell';
import UserProducts from './components/UserProducts';
import UserOrders from './components/UserOrders';
import UserRecommendations from './components/UserRecommendations';
import GroupDashboard from './components/GroupDashboard';
import AdminDashboard from './components/AdminDashboard';

function AppRoutes() {
  return (
    <>
      <Navbar />
      <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/login" element={<LoginSelection />} />
          <Route path="/login/user" element={<UserLogin />} />
          <Route path="/login/group" element={<GroupLogin />} />
          <Route path="/login/admin" element={<AdminLogin />} />
          <Route path="/dashboard/user" element={<UserShell />}>
            <Route index element={<Navigate to="products" replace />} />
            <Route path="products" element={<UserProducts />} />
            <Route path="orders" element={<UserOrders />} />
            <Route path="recommendations" element={<UserRecommendations />} />
          </Route>
          <Route path="/dashboard/group" element={<GroupDashboard />} />
          <Route path="/dashboard/admin" element={<AdminDashboard />} />
          <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Router>
          <AppRoutes />
        </Router>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;