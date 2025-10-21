import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';

const GroupDashboard = () => {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [completedOrders, setCompletedOrders] = useState([]);
  const [revenue, setRevenue] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderMessage, setOrderMessage] = useState('');
  const [activeTab, setActiveTab] = useState('products');
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [statusUpdateOrder, setStatusUpdateOrder] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [upiId, setUpiId] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    stock: '',
    image: ''
  });
  const { user, API_URL } = useContext(AuthContext);

  useEffect(() => {
    fetchProducts();
    fetchOrders();
    fetchCompletedOrders();
    fetchUpiSettings();
    fetchNotifications(); 
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API_URL}/products/group/my-products`);
      setProducts(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchOrders = async () => {
    try {
      const response = await axios.get(`${API_URL}/orders/group/my-orders`);
      if (response.data.orders) {
        setOrders(response.data.orders);
      } else {
        setOrders(Array.isArray(response.data) ? response.data : []);
      }
    } catch (err) {
      console.error('Fetch orders error:', err);
      setOrders([]);
    }
  };

  const fetchCompletedOrders = async () => {
    try {
      const response = await axios.get(`${API_URL}/orders/group/completed-orders`);
      if (response.data.orders) {
        setCompletedOrders(response.data.orders);
        setRevenue(response.data.analytics?.totalRevenue || response.data.totalRevenue || 0);
      } else {
        setCompletedOrders(Array.isArray(response.data) ? response.data : []);
        setRevenue(0);
      }
    } catch (err) {
      console.error('Fetch completed orders error:', err);
      setCompletedOrders([]);
      setRevenue(0);
    }
  };

  const fetchUpiSettings = async () => {
    try {
      const response = await axios.get(`${API_URL}/group/settings`);
      setUpiId(response.data.upiId || '');
    } catch (err) {
      if (err?.response?.status === 404) {
        try {
          const response = await axios.get(`${API_URL}/groups/settings`);
          setUpiId(response.data.upiId || '');
          return;
        } catch (e2) {
          console.error('fetchUpiSettings fallback failed:', e2);
        }
      } else {
        console.error('fetchUpiSettings error:', err);
      }
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await axios.get(`${API_URL}/group/notifications`);
      setNotifications(response.data);
    } catch (err) {
      if (err?.response?.status === 404) {
        try {
          const response = await axios.get(`${API_URL}/groups/notifications`);
          setNotifications(response.data);
          return;
        } catch (e2) {
          console.error('fetchNotifications fallback failed:', e2);
        }
      } else {
        console.error('fetchNotifications error:', err);
      }
    }
  };

  const isValidUpi = (value) => {
    const v = (value || '').trim();
    const pattern = /^(?:[a-zA-Z0-9._-]{2,}|\d{10})@[a-zA-Z]{2,}$/;
    return pattern.test(v);
  };

  const updateUpiId = async () => {
    const value = (upiId || '').trim();
    if (!value) {
      alert('Please enter your UPI ID');
      return;
    }
    if (!isValidUpi(value)) {
      alert('Invalid UPI ID format. Example: yourname@paytm or 9876543210@ybl');
      return;
    }
    try {
      await axios.put(`${API_URL}/group/settings`, { upiId: value });
      setUpiId(value);
      try {
        await axios.get(`${API_URL}/products/sync-upi-ids`);
      } catch (syncErr) {
        console.error('UPI sync warning:', syncErr);
      }
      alert('UPI ID updated successfully!');
      fetchUpiSettings();
    } catch (err) {
      if (err?.response?.status === 404) {
        try {
          await axios.put(`${API_URL}/groups/settings`, { upiId: value });
          setUpiId(value);
          try {
            await axios.get(`${API_URL}/products/sync-upi-ids`);
          } catch (syncErr2) {
            console.error('UPI sync warning (fallback):', syncErr2);
          }
          alert('UPI ID updated successfully!');
          fetchUpiSettings();
          return;
        } catch (e2) {
          const msg2 = e2?.response?.data?.message || `${e2?.response?.status || ''} Failed to update UPI ID`;
          alert(msg2);
          console.error('Failed to update UPI ID (fallback):', e2);
          return;
        }
      }
      const status = err?.response?.status ? `(${err.response.status}) ` : '';
      const msg = err?.response?.data?.message || err?.message || 'Failed to update UPI ID';
      alert(`${status}${msg}`);
      console.error('Failed to update UPI ID:', err);
    }
  };

  const markAsRead = async (notificationId) => {
    setNotifications((prev) => prev.map(n => n._id === notificationId ? { ...n, read: true } : n));
    try {
      await axios.put(`${API_URL}/group/notifications/${notificationId}/read`);
    } catch (err) {
      if (err?.response?.status === 404) {
        try {
          await axios.put(`${API_URL}/groups/notifications/${notificationId}/read`);
        } catch (e2) {
          console.error('markAsRead fallback failed:', e2);
        }
      } else {
        console.error('markAsRead error:', err);
      }
    } finally {
      fetchNotifications();
    }
  };

  const markAllAsRead = async () => {
    setNotifications((prev) => prev.map(n => ({ ...n, read: true })));
    try {
      await axios.put(`${API_URL}/group/notifications/read-all`);
    } catch (err) {
      if (err?.response?.status === 404) {
        try {
          await axios.put(`${API_URL}/groups/notifications/read-all`);
        } catch (e2) {
          console.error('markAllAsRead fallback failed:', e2);
        }
      } else {
        console.error('markAllAsRead error:', err);
      }
    } finally {
      fetchNotifications();
    }
  };

  const getUnreadCount = () => {
    return notifications.filter(n => !n.read).length;
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingProduct) {
        await axios.put(`${API_URL}/products/${editingProduct._id}`, formData);
        alert('Product updated successfully!');
      } else {
        await axios.post(`${API_URL}/products`, formData);
        alert('Product added successfully!');
      }
      setShowModal(false);
      setEditingProduct(null);
      setFormData({ name: '', description: '', price: '', category: '', stock: '', image: '' });
      fetchProducts();
    } catch (err) {
      alert(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description,
      price: product.price,
      category: product.category,
      stock: product.stock,
      image: product.image || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await axios.delete(`${API_URL}/products/${id}`);
        alert('Product deleted successfully!');
        fetchProducts();
      } catch (err) {
        alert(err.response?.data?.message || 'Delete failed');
      }
    }
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setFormData({ name: '', description: '', price: '', category: '', stock: '', image: '' });
    setShowModal(true);
  };

  const updateOrderStatus = async (orderId, status, message = '') => {
    try {
      await axios.put(`${API_URL}/orders/${orderId}/status`, { 
        status: status,
        updatedBy: 'group',
        message: message
      });
      alert('Order status updated! SMS notification sent to customer.');
      fetchOrders();
    } catch (err) {
      console.error('Status update error:', err);
      alert('Failed to update status: ' + (err.response?.data?.message || err.message));
    }
  };

  const openStatusModal = (order, status) => {
    setStatusUpdateOrder(order);
    setNewStatus(status);
    setStatusMessage('');
    setShowStatusModal(true);
  };

  const submitStatusUpdate = async () => {
    if (!statusMessage.trim()) {
      alert('Please enter a message to send to the customer');
      return;
    }
    
    await updateOrderStatus(statusUpdateOrder._id, newStatus, statusMessage);
    setShowStatusModal(false);
    setStatusUpdateOrder(null);
    setStatusMessage('');
  };

  const openOrderDetails = (order) => {
    setSelectedOrder(order);
    setShowOrderModal(true);
    setOrderMessage('');
  };

  const sendOrderMessage = async () => {
    if (!orderMessage.trim()) {
      alert('Please enter a message');
      return;
    }

    try {
      await axios.post(`${API_URL}/orders/${selectedOrder._id}/message`, {
        message: orderMessage,
        sender: 'Group',
        senderName: user.name
      });
      alert('Message sent to admin!');
      setOrderMessage('');
      fetchOrders();
      setShowOrderModal(false);
    } catch (err) {
      alert('Failed to send message');
    }
  };

  const getLowStockProducts = () => {
    return products.filter(p => p.stock < 10);
  };

  const getStatusClass = (status) => {
    return `order-status status-${status.toLowerCase()}`;
  };

  const generateCSV = () => {
    const headers = ['Order ID', 'Customer Name', 'Phone', 'Order Date', 'Delivery Date', 'Products', 'Quantity', 'Total Amount', 'Payment Method', 'Payment Status', 'Customer Message'];
    
    const rows = completedOrders.map(order => {
      const products = order.products.map(p => p.productName).join('; ');
      const quantities = order.products.map(p => p.quantity).join('; ');
      const lastMessage = order.messages && order.messages.length > 0 
        ? order.messages.filter(m => m.sender === 'User').slice(-1)[0]?.message || 'No message'
        : 'No message';
      
      return [
        order._id.substring(0, 8),
        order.userId?.name || 'N/A',
        order.userId?.phone || 'N/A',
        new Date(order.orderDate).toLocaleDateString(),
        order.deliveryDate ? new Date(order.deliveryDate).toLocaleDateString() : 'N/A',
        products,
        quantities,
        order.totalAmount,
        order.paymentMethod,
        order.paymentStatus,
        lastMessage
      ];
    });

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    return csvContent;
  };

  const downloadCSV = (csv) => {
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `completed_orders_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="logo-icon">G</div>
            <div className="logo-text">
              <h1>Kudumbasree</h1>
              <p>Group Panel</p>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Manage</div>
            <div 
              className={`nav-item ${activeTab === 'products' ? 'active' : ''}`}
              onClick={() => setActiveTab('products')}
            >
              <span className="nav-icon">📦</span>
              <span>Products</span>
            </div>
            <div 
              className={`nav-item ${activeTab === 'orders' ? 'active' : ''}`}
              onClick={() => setActiveTab('orders')}
            >
              <span className="nav-icon">🛍️</span>
              <span>Active Orders</span>
              {orders.length > 0 && <span className="nav-badge">{orders.length}</span>}
            </div>
            <div 
              className={`nav-item ${activeTab === 'completed' ? 'active' : ''}`}
              onClick={() => setActiveTab('completed')}
            >
              <span className="nav-icon">✅</span>
              <span>Completed</span>
            </div>
            <div 
              className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => setActiveTab('settings')}
            >
              <span className="nav-icon">💳</span>
              <span>UPI Settings</span>
            </div>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="user-menu">
            <div className="user-avatar">{user?.name?.charAt(0).toUpperCase() || 'G'}</div>
            <div className="user-info">
              <h4>{user?.name || 'Group'}</h4>
              <p>Group Owner</p>
            </div>
          </div>
        </div>
      </aside>

      <div className="admin-content">
        <header className="top-bar">
          <div className="page-title-bar">
            <h1 className="page-title">
              {activeTab === 'products' && 'Products'}
              {activeTab === 'orders' && 'Active Orders'}
              {activeTab === 'completed' && 'Completed Orders'}
              {activeTab === 'settings' && 'UPI Settings'}
            </h1>
            <span className="page-breadcrumb">Group Dashboard</span>
          </div>
          <div className="top-bar-actions">
            <button 
              className="icon-button"
              title="Notifications"
              aria-label="Notifications"
              onClick={() => setShowNotifications(!showNotifications)}
            >
              🔔
              {getUnreadCount() > 0 && <span className="notification-dot"></span>}
            </button>
          </div>
        </header>

        <main className="main-content">
          <div className="container">
            {getLowStockProducts().length > 0 && (
              <div className="alert-banner" style={{ borderColor: 'var(--yellow-500)' }}>
                <div className="alert-banner-icon">⚠️</div>
                <div className="alert-banner-content">
                  <h3>Low Stock Alert</h3>
                  {getLowStockProducts().map(product => (
                    <p key={product._id} className="alert-banner-description">
                      <strong>{product.name}</strong> - Only {product.stock} items left
                    </p>
                  ))}
                </div>
              </div>
            )}

            <div className="content-card">
              <div className="content-card-header">
                <h2 className="content-card-title">Quick Navigation</h2>
                <div className="content-card-actions">
                  <button className={activeTab === 'products' ? 'btn-success' : 'btn-ghost'} onClick={() => setActiveTab('products')}>Products</button>
                  <button className={activeTab === 'orders' ? 'btn-success' : 'btn-ghost'} onClick={() => setActiveTab('orders')}>Active Orders</button>
                  <button className={activeTab === 'completed' ? 'btn-success' : 'btn-ghost'} onClick={() => setActiveTab('completed')}>Completed</button>
                  <button className={activeTab === 'settings' ? 'btn-success' : 'btn-ghost'} onClick={() => setActiveTab('settings')}>UPI</button>
                </div>
              </div>
            </div>

            {activeTab === 'products' && (
              <div className="products-section">
                <div className="products-header">
                  <h2>My Products</h2>
                  <button className="btn" onClick={openAddModal}>+ Add Product</button>
                </div>

                <div className="product-grid">
                  {products.map(product => (
                    <div key={product._id} className="product-card">
                      {product.image && (
                        <img
                          src={product.image}
                          alt={product.name}
                          style={{
                            width: '100%',
                            height: '150px',
                            objectFit: 'cover',
                            borderRadius: '8px',
                            marginBottom: '10px'
                          }}
                          onError={(e) => e.target.style.display = 'none'}
                        />
                      )}
                      <h3>{product.name}</h3>
                      <p>{product.description}</p>
                      <p className="product-price">₹{product.price}</p>
                      <p>Category: {product.category}</p>
                      <p style={{
                        color: product.stock < 10 ? 'red' : 'green',
                        fontWeight: 'bold'
                      }}>
                        Stock: {product.stock} {product.stock < 10 && '⚠️'}
                      </p>
                      <p>Ward: {product.wardNo}</p>
                      <div className="product-actions">
                        <button className="btn btn-small" onClick={() => handleEdit(product)}>Edit</button>
                        <button className="btn btn-small btn-danger" onClick={() => handleDelete(product._id)}>Delete</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="orders-section">
                <h2>Orders for My Products</h2>
                {orders.length === 0 ? (
                  <p>No orders yet</p>
                ) : (
                  orders.map(order => (
                    <div key={order._id} className="order-card">
                      <div className="order-header">
                        <div>
                          <strong>Order #{order._id.substring(0, 8)}</strong>
                          <p>Customer: {order.userId?.name}</p>
                          <p>Phone: {order.userId?.phone}</p>
                          <p>Date: {new Date(order.orderDate).toLocaleDateString()}</p>
                        </div>
                        <div>
                          <span className={getStatusClass(order.status)}>{order.status}</span>
                          <div style={{ marginTop: '10px' }}>
                            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', fontSize: '0.9rem' }}>
                              Update Status with Message:
                            </label>
                            <select
                              value={order.status}
                              onChange={(e) => {
                                const selectedStatus = e.target.value;
                                if (selectedStatus !== order.status) {
                                  openStatusModal(order, selectedStatus);
                                }
                              }}
                              style={{
                                padding: '0.5rem',
                                borderRadius: '5px',
                                width: '100%',
                                border: '2px solid #667eea',
                                cursor: 'pointer'
                              }}
                            >
                              <option value="Pending">Pending</option>
                              <option value="Confirmed">Confirmed</option>
                              <option value="Processing">Processing</option>
                              <option value="Shipped">Shipped</option>
                              <option value="Delivered">Delivered</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                            <p style={{ fontSize: '0.75rem', color: '#666', marginTop: '5px', fontStyle: 'italic' }}>
                              💬 Changing status will prompt you to send an SMS to the customer
                            </p>
                          </div>
                        </div>
                      </div>

                      <p><strong>Total Amount:</strong> ₹{order.totalAmount}</p>
                      <p><strong>Payment Method:</strong> {order.paymentMethod}</p>
                      <p>
                        <strong>Payment Status:</strong>
                        <span style={{
                          color: order.paymentStatus === 'Paid' ? 'green' : 'orange',
                          fontWeight: 'bold',
                          marginLeft: '5px'
                        }}>
                          {order.paymentStatus}
                        </span>
                      </p>

                      <p><strong>Delivery Address:</strong> {order.deliveryAddress}</p>

                      {order.deliveryLocation?.latitude && (
                        <p>
                          <a
                            href={`https://www.google.com/maps?q=${order.deliveryLocation.latitude},${order.deliveryLocation.longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#667eea' }}
                          >
                            📍 View Location on Map
                          </a>
                        </p>
                      )}

                      <div className="order-products">
                        <strong>Products:</strong>
                        {order.products.map((item, index) => (
                          <div key={index} className="order-product-item">
                            {item.productName} - Qty: {item.quantity} - ₹{item.price} each
                          </div>
                        ))}
                      </div>

                      {order.messages && order.messages.length > 0 && (
                        <div style={{
                          marginTop: '15px',
                          padding: '10px',
                          background: '#f8f9fa',
                          borderRadius: '5px'
                        }}>
                          <strong>Messages:</strong>
                          {order.messages.map((msg, index) => (
                            <div key={index} style={{
                              margin: '10px 0',
                              padding: '8px',
                              background: 'white',
                              borderLeft: `3px solid ${msg.sender === 'User' ? '#667eea' : msg.sender === 'Group' ? '#28a745' : '#ffc107'}`
                            }}>
                              <p style={{ margin: '0', fontSize: '0.85rem', color: '#666' }}>
                                <strong>{msg.sender}</strong> - {new Date(msg.timestamp).toLocaleString()}
                              </p>
                              <p style={{ margin: '5px 0 0 0' }}>{msg.message}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      <div style={{ marginTop: '15px', display: 'flex', gap: '10px' }}>
                        <button
                          className="btn btn-small"
                          onClick={() => openOrderDetails(order)}
                        >
                          💬 Send Message to Admin
                        </button>
                        {order.deliveryConfirmedByUser && (
                          <span style={{
                            padding: '8px 12px',
                            background: '#28a745',
                            color: 'white',
                            borderRadius: '5px',
                            fontSize: '0.9rem'
                          }}>
                            ✓ Delivery Confirmed by Customer
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'completed' && (
              <div className="orders-section">
                <div style={{
                  background: '#d4edda',
                  padding: '15px',
                  borderRadius: '8px',
                  marginBottom: '20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <h3 style={{ margin: '0 0 5px 0', color: '#155724' }}>Total Revenue</h3>
                    <p style={{ fontSize: '2rem', fontWeight: 'bold', color: '#155724', margin: 0 }}>
                      ₹{revenue.toFixed(2)}
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{ margin: '0', color: '#155724' }}>
                      <strong>{completedOrders.length}</strong> completed orders
                    </p>
                  </div>
                </div>

                <h2>Completed & Confirmed Orders</h2>
                <p style={{ color: '#666', marginBottom: '20px' }}>
                  Orders that have been delivered and confirmed by customers
                </p>

                {completedOrders.length === 0 ? (
                  <p>No completed orders yet</p>
                ) : (
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Date</th>
                        <th>Products</th>
                        <th>Total</th>
                        <th>Payment</th>
                        <th>Customer Message</th>
                      </tr>
                    </thead>
                    <tbody>
                      {completedOrders.map(order => (
                        <tr key={order._id}>
                          <td>#{order._id.substring(0, 8)}</td>
                          <td>
                            <strong>{order.userId?.name}</strong><br/>
                            <small>{order.userId?.phone}</small>
                          </td>
                          <td>
                            {new Date(order.orderDate).toLocaleDateString()}<br/>
                            <small style={{ color: '#28a745' }}>
                              Delivered: {new Date(order.deliveryDate).toLocaleDateString()}
                            </small>
                          </td>
                          <td>
                            {order.products.map((item, idx) => (
                              <div key={idx} style={{ marginBottom: '5px' }}>
                                {item.productName} × {item.quantity}
                              </div>
                            ))}
                          </td>
                          <td style={{ fontWeight: 'bold', color: '#28a745' }}>
                            ₹{order.totalAmount}
                          </td>
                          <td>
                            <div>{order.paymentMethod}</div>
                            <span style={{
                              background: '#d4edda',
                              color: '#155724',
                              padding: '2px 8px',
                              borderRadius: '10px',
                              fontSize: '0.85rem'
                            }}>
                              {order.paymentStatus}
                            </span>
                          </td>
                          <td>
                            {order.messages && order.messages.length > 0 ? (
                              <div style={{ maxWidth: '300px' }}>
                                {order.messages
                                  .filter(msg => msg.sender === 'User')
                                  .slice(-1)
                                  .map((msg, idx) => (
                                    <div key={idx} style={{
                                      fontSize: '0.9rem',
                                      fontStyle: 'italic',
                                      color: '#555'
                                    }}>
                                      "{msg.message}"
                                    </div>
                                  ))}
                              </div>
                            ) : (
                              <span style={{ color: '#999' }}>No message</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                <div style={{ marginTop: '20px' }}>
                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      const csv = generateCSV();
                      downloadCSV(csv);
                    }}
                  >
                    📥 Export to CSV
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="products-section">
                <h2>💳 UPI Payment Settings</h2>
                <p style={{ color: '#666', marginBottom: '20px' }}>
                  Set up your UPI ID to receive payments directly from customers
                </p>

                <div style={{ maxWidth: '600px' }}>
                  <div className="form-group">
                    <label>Your UPI ID *</label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="yourname@paytm or 9876543210@ybl"
                    />
                    <p style={{ fontSize: '0.85rem', color: '#666', marginTop: '5px' }}>
                      📌 This UPI ID will be shown as QR code to customers for payment
                    </p>
                  </div>

                  <button className="btn" onClick={updateUpiId}>
                    💾 Save UPI ID
                  </button>

                  {upiId && (
                    <div style={{ marginTop: '30px', textAlign: 'center' }}>
                      <h3>Your QR Code Preview</h3>
                      <p style={{ fontSize: '0.9rem', color: '#666', marginBottom: '15px' }}>
                        Customers will see this QR code when they choose UPI payment
                      </p>
                      <div style={{
                        padding: '20px',
                        background: 'white',
                        border: '2px solid #667eea',
                        borderRadius: '10px',
                        display: 'inline-block'
                      }}>
                        <img
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=upi://pay?pa=${upiId}&pn=${user?.name}`}
                          alt="UPI QR Code"
                          style={{ width: '200px', height: '200px' }}
                        />
                        <p style={{ marginTop: '10px', fontSize: '0.9rem', color: '#667eea', fontWeight: 'bold' }}>
                          {upiId}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </main>

        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <h2>{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Product Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    required
                    rows={3}
                  />
                </div>
                
                <div className="form-group">
                  <label>Price (₹)</label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleChange}
                    required
                    min={0}
                  />
                </div>
                
                <div className="form-group">
                  <label>Category</label>
                  <input
                    type="text"
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label>Stock</label>
                  <input
                    type="number"
                    name="stock"
                    value={formData.stock}
                    onChange={handleChange}
                    required
                    min={0}
                  />
                  {formData.stock && formData.stock < 10 && (
                    <p style={{ color: 'orange', fontSize: '0.85rem', marginTop: '5px' }}>
                      ⚠️ Low stock warning will be shown
                    </p>
                  )}
                </div>
                
                <div className="form-group">
                  <label>Product Image URL</label>
                  <input
                    type="url"
                    name="image"
                    value={formData.image}
                    onChange={handleChange}
                    placeholder="https://i.imgur.com/yourimage.jpg"
                  />
                  <p style={{ fontSize: '0.85rem', color: '#666', marginTop: '5px' }}>
                    📌 Upload image to <a href="https://imgur.com" target="_blank" rel="noopener noreferrer" style={{color: '#667eea'}}>Imgur</a>, then paste the link here
                  </p>
                  {formData.image && (
                    <div style={{ marginTop: '10px' }}>
                      <p style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>Preview:</p>
                      <img 
                        src={formData.image} 
                        alt="Preview"
                        style={{ 
                          width: '100%', 
                          maxHeight: '200px', 
                          objectFit: 'cover',
                          marginTop: '10px',
                          borderRadius: '5px',
                          border: '2px solid #ddd'
                        }}
                        onError={(e) => {
                          e.target.style.display = 'none';
                          alert('⚠️ Image URL is invalid. Please use Imgur or another image hosting service.');
                        }}
                      />
                    </div>
                  )}
                </div>
                
                <div className="modal-actions">
                  <button type="submit" className="btn">
                    {editingProduct ? 'Update' : 'Add'} Product
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {showOrderModal && selectedOrder && (
          <div className="modal-overlay" onClick={() => setShowOrderModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <h2>Send Message to Admin</h2>
              <p><strong>Order ID:</strong> #{selectedOrder._id.substring(0, 8)}</p>
              
              <div className="form-group">
                <label>Your Message</label>
                <textarea
                  value={orderMessage}
                  onChange={(e) => setOrderMessage(e.target.value)}
                  rows={4}
                  placeholder="E.g., Order is ready for delivery, Need more time, etc."
                />
              </div>

              <div className="modal-actions">
                <button className="btn" onClick={sendOrderMessage}>
                  Send Message
                </button>
                <button className="btn btn-secondary" onClick={() => setShowOrderModal(false)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {showStatusModal && statusUpdateOrder && (
          <div className="modal-overlay" onClick={() => setShowStatusModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
              <h2>📱 Update Order Status & Send SMS</h2>
              
              <div style={{ 
                background: '#f8f9fa', 
                padding: '15px', 
                borderRadius: '8px', 
                marginBottom: '20px',
                border: '1px solid #dee2e6'
              }}>
                <p style={{ margin: '5px 0' }}>
                  <strong>Order ID:</strong> #{statusUpdateOrder._id.substring(0, 8)}
                </p>
                <p style={{ margin: '5px 0' }}>
                  <strong>Customer:</strong> {statusUpdateOrder.userId?.name}
                </p>
                <p style={{ margin: '5px 0' }}>
                  <strong>Phone:</strong> {statusUpdateOrder.userId?.phone}
                </p>
                <p style={{ margin: '10px 0 5px 0' }}>
                  <strong>Current Status:</strong> 
                  <span className={getStatusClass(statusUpdateOrder.status)} style={{ marginLeft: '10px' }}>
                    {statusUpdateOrder.status}
                  </span>
                </p>
                <p style={{ margin: '5px 0' }}>
                  <strong>New Status:</strong> 
                  <span style={{ 
                    marginLeft: '10px',
                    padding: '5px 12px',
                    background: '#28a745',
                    color: 'white',
                    borderRadius: '5px',
                    fontWeight: 'bold'
                  }}>
                    {newStatus}
                  </span>
                </p>
              </div>

              <div className="form-group">
                <label style={{ fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>
                  Message to Customer (will be sent via SMS) *
                </label>
                <textarea
                  value={statusMessage}
                  onChange={(e) => setStatusMessage(e.target.value)}
                  rows={4}
                  placeholder={
                    newStatus === 'Processing' ? 'e.g., Your order is being prepared and will be ready soon!' :
                    newStatus === 'Shipped' ? 'e.g., Your order is on the way! Expected delivery today by 5 PM.' :
                    newStatus === 'Delivered' ? 'e.g., Your order has been delivered. Please confirm receipt in the app!' :
                    newStatus === 'Confirmed' ? 'e.g., Your order has been confirmed and will be processed shortly!' :
                    'Enter a message to inform the customer about this status change'
                  }
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '5px',
                    border: '1px solid #ddd',
                    fontSize: '0.95rem',
                    fontFamily: 'inherit'
                  }}
                />
                <div style={{ 
                  marginTop: '10px', 
                  padding: '10px', 
                  background: '#e7f3ff', 
                  borderLeft: '4px solid #2196F3',
                  borderRadius: '4px'
                }}>
                  <p style={{ fontSize: '0.85rem', color: '#1976D2', margin: 0 }}>
                    📱 SMS will be sent to: <strong>{statusUpdateOrder.userId?.phone}</strong>
                  </p>
                  <p style={{ fontSize: '0.8rem', color: '#666', margin: '5px 0 0 0' }}>
                    Message format: "Kudumbasree [Order ID]: Your message - {user?.name}"
                  </p>
                </div>
              </div>

              <div className="modal-actions" style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
                <button 
                  className="btn" 
                  onClick={submitStatusUpdate}
                  style={{ 
                    background: '#28a745',
                    flex: 1,
                    padding: '12px',
                    fontSize: '1rem',
                    fontWeight: 'bold'
                  }}
                >
                  ✓ Update Status & Send SMS
                </button>
                <button 
                  className="btn btn-secondary" 
                  onClick={() => setShowStatusModal(false)}
                  style={{ padding: '12px 20px' }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {showNotifications && (
          <div className="modal-overlay" onClick={() => setShowNotifications(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2>🔔 Notifications</h2>
                {getUnreadCount() > 0 && (
                  <button 
                    className="btn btn-small"
                    onClick={markAllAsRead}
                  >
                    Mark All as Read
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#666', padding: '20px' }}>
                  No notifications yet
                </p>
              ) : (
                <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                  {notifications.map((notification) => (
                    <div 
                      key={notification._id}
                      style={{
                        padding: '15px',
                        marginBottom: '10px',
                        background: notification.read ? '#f8f9fa' : '#fff3cd',
                        border: `1px solid ${
                          notification.type === 'error' ? '#dc3545' :
                          notification.type === 'warning' ? '#ffc107' :
                          notification.type === 'success' ? '#28a745' : '#667eea'
                        }`,
                        borderRadius: '8px',
                        cursor: notification.read ? 'default' : 'pointer'
                      }}
                      onClick={() => !notification.read && markAsRead(notification._id)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div style={{ flex: 1 }}>
                          <p style={{ 
                            fontWeight: notification.read ? 'normal' : 'bold',
                            marginBottom: '5px'
                          }}>
                            {notification.type === 'error' && '❌ '}
                            {notification.type === 'warning' && '⚠️ '}
                            {notification.type === 'success' && '✓ '}
                            {notification.type === 'info' && 'ℹ️ '}
                            {notification.message}
                          </p>
                          {notification.productName && (
                            <p style={{ fontSize: '0.85rem', color: '#666' }}>
                              Product: {notification.productName}
                            </p>
                          )}
                          <p style={{ fontSize: '0.75rem', color: '#999', marginTop: '5px' }}>
                            {new Date(notification.date).toLocaleString()}
                          </p>
                        </div>
                        {!notification.read && (
                          <span style={{
                            width: '10px',
                            height: '10px',
                            background: '#667eea',
                            borderRadius: '50%',
                            marginLeft: '10px'
                          }} />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="modal-actions" style={{ marginTop: '20px' }}>
                <button className="btn btn-secondary" onClick={() => setShowNotifications(false)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GroupDashboard;