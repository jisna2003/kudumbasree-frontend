import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';

const GroupLogin = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    groupName: '',
    email: '',
    password: '',
    wardNo: '',
    contactPerson: '',
    phone: '',
    address: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login, API_URL } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = isLogin ? '/auth/group/login' : '/auth/group/register';
      const payload = isLogin 
        ? { email: formData.email, password: formData.password }
        : formData;
      
      const response = await axios.post(`${API_URL}${endpoint}`, payload);
      
      if (!isLogin) {
        // Registration successful
        alert(response.data.message || 'Registration submitted! Please wait for admin approval.');
        setIsLogin(true); // Switch to login form
        setFormData({
          groupName: '',
          email: '',
          password: '',
          wardNo: '',
          contactPerson: '',
          phone: '',
          address: ''
        });
      } else {
        // Login successful
        login(response.data.token, response.data.user);
        navigate('/dashboard/group');
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'An error occurred';
      setError(errorMsg);
      
      // Show specific messages for approval status
      if (err.response?.data?.approvalStatus === 'Pending') {
        alert('Your registration is pending admin approval. Please check back later.');
      } else if (err.response?.data?.approvalStatus === 'Rejected') {
        alert(errorMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-form-container">
      <form className="login-form" onSubmit={handleSubmit}>
        <h2>{isLogin ? 'Group Login' : 'Group Registration'}</h2>
        
        {error && <div className="error-message">{error}</div>}
        
        {!isLogin && (
          <>
            <div className="form-group">
              <label>Kudumbasree Unit Name</label>
              <input
                type="text"
                name="groupName"
                value={formData.groupName}
                onChange={handleChange}
                required
              />
            </div>
            
            <div className="form-group">
              <label>Ward Number</label>
              <input
                type="number"
                name="wardNo"
                value={formData.wardNo}
                onChange={handleChange}
                required
                min={1}
              />
            </div>
            
            <div className="form-group">
              <label>Contact Person Name</label>
              <input
                type="text"
                name="contactPerson"
                value={formData.contactPerson}
                onChange={handleChange}
                required
              />
            </div>
            
            <div className="form-group">
              <label>Phone Number</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                required
              />
            </div>
          </>
        )}
        
        <div className="form-group">
          <label>Email</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
          />
        </div>
        
        <div className="form-group">
          <label>Password</label>
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            required
            minLength={6}
          />
        </div>
        
        {!isLogin && (
          <div className="form-group">
            <label>Address</label>
            <textarea
              name="address"
              value={formData.address}
              onChange={handleChange}
              required
              rows={3}
            />
          </div>
        )}
        
        <button type="submit" className="btn" disabled={loading}>
          {loading ? 'Please wait...' : (isLogin ? 'Login' : 'Register')}
        </button>
        
        <div className="toggle-form">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button type="button" onClick={() => setIsLogin(!isLogin)}>
            {isLogin ? 'Register' : 'Login'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default GroupLogin;