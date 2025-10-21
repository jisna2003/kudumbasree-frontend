import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import KudumbasreeLogo from '../assets/logo.jpeg';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login'); // Redirect to login page after logout
  };

  return (
    <nav className="navbar">
      <div className="navbar-content">
        <Link to="/" className="navbar-brand" style={{display:'flex',alignItems:'center',gap:'12px'}}>
          <span className="brand-badge">
            <img src={KudumbasreeLogo} alt="Kudumbasree" className="brand-logo-img" />
          </span>
          <span className="navbar-brand-text">Kudumbasree Connect</span>
        </Link>
        <ul className="navbar-links">
          <li><Link to="/">Home</Link></li>
          <li><Link to="/about">About</Link></li>
          {!user ? (
            <li><Link to="/login">Login</Link></li>
          ) : (
            <>
              <li>
                <Link to={`/dashboard/${user.role}`}>Dashboard</Link>
              </li>
              <li>
                <button onClick={handleLogout} className="logout-btn">
                  Logout
                </button>
              </li>
            </>
          )}
        </ul>
      </div>
    </nav>
  );
};

export default Navbar;