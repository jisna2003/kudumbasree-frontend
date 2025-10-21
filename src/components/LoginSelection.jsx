import React from 'react';
import { Link } from 'react-router-dom';

const LoginSelection = () => {
  return (
    <div className="login-selection">
      <div className="container">
        <h1>Choose Login Type</h1>
        
        <div className="login-options">
          <Link to="/login/user" className="login-option">
            <h2>👤 User Login</h2>
            <p>For community members who want to browse and order products</p>
          </Link>
          
          <Link to="/login/group" className="login-option">
            <h2>👥 Group Login</h2>
            <p>For Kudumbasree units to manage their products and orders</p>
          </Link>
          
          <Link to="/login/admin" className="login-option">
            <h2>🔐 Admin Login</h2>
            <p>For panchayath officials to oversee and manage the platform</p>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LoginSelection;