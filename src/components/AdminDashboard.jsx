import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';

const AdminDashboard = () => {
  const [stats, setStats] = useState({});
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [groups, setGroups] = useState([]);
  const [users, setUsers] = useState([]);
  const [pendingGroups, setPendingGroups] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [activeSection, setActiveSection] = useState('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  
  // Modals
  const [deleteMessage, setDeleteMessage] = useState('');
  const [productToDelete, setProductToDelete] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [groupToDelete, setGroupToDelete] = useState(null);
  const [showDeleteGroupModal, setShowDeleteGroupModal] = useState(false);
  const [deletionReason, setDeletionReason] = useState('');
  const [selectedGroupDetails, setSelectedGroupDetails] = useState(null);
  const [showGroupDetailsModal, setShowGroupDetailsModal] = useState(false);
  
  const { user, API_URL } = useContext(AuthContext);

  useEffect(() => {
    fetchStats();
    fetchProducts();
    fetchOrders();
    fetchGroups();
    fetchUsers();
    fetchPendingGroups();
    fetchNotifications();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API_URL}/admin/stats`);
      setStats(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API_URL}/admin/products`);
      setProducts(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchOrders = async () => {
    try {
      const response = await axios.get(`${API_URL}/admin/orders`);
      setOrders(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchGroups = async () => {
    try {
      const response = await axios.get(`${API_URL}/admin/all-groups`);
      setGroups(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API_URL}/admin/users`);
      setUsers(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPendingGroups = async () => {
    try {
      const response = await axios.get(`${API_URL}/admin/pending-groups`);
      setPendingGroups(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await axios.get(`${API_URL}/admin/notifications`);
      setNotifications(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const markNotificationAsRead = async (notificationId) => {
    try {
      await axios.put(`${API_URL}/admin/notifications/${notificationId}/read`);
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const markAllNotificationsAsRead = async () => {
    try {
      await axios.put(`${API_URL}/admin/notifications/read-all`);
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const getUnreadCount = () => {
    return notifications.filter(n => !n.read).length;
  };

  const approveGroup = async (groupId) => {
    if (window.confirm('Approve this group registration?')) {
      try {
        await axios.put(`${API_URL}/admin/groups/${groupId}/approve`);
        alert('Group approved successfully');
        fetchPendingGroups();
        fetchGroups();
        fetchNotifications();
        fetchStats();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to approve group');
      }
    }
  };

  const openRejectModal = (group) => {
    setSelectedGroup(group);
    setRejectionReason('');
    setShowApprovalModal(true);
  };

  const rejectGroup = async () => {
    if (!rejectionReason.trim()) {
      alert('Please provide a reason for rejection');
      return;
    }

    try {
      await axios.put(`${API_URL}/admin/groups/${selectedGroup._id}/reject`, {
        reason: rejectionReason
      });
      alert('Group registration rejected');
      setShowApprovalModal(false);
      setSelectedGroup(null);
      setRejectionReason('');
      fetchPendingGroups();
      fetchGroups();
      fetchNotifications();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reject group');
    }
  };

  const deleteProduct = async (id) => {
    const product = products.find(p => p._id === id);
    setProductToDelete(product);
    setDeleteMessage('');
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteMessage.trim()) {
      alert('Please enter a reason for deletion');
      return;
    }

    try {
      await axios.delete(`${API_URL}/admin/products/${productToDelete._id}`, {
        data: { message: deleteMessage }
      });
      alert('Product deleted and notification sent to group');
      setShowDeleteModal(false);
      setProductToDelete(null);
      setDeleteMessage('');
      fetchProducts();
      fetchStats();
    } catch (err) {
      alert('Delete failed');
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      await axios.put(`${API_URL}/orders/${orderId}/status`, { status });
      alert('Order status updated');
      fetchOrders();
    } catch (err) {
      alert('Update failed');
    }
  };

  const openDeleteGroupModal = (group) => {
    setGroupToDelete(group);
    setDeletionReason('');
    setShowDeleteGroupModal(true);
  };

  const confirmDeleteGroup = async () => {
    if (!deletionReason.trim()) {
      alert('Please enter a reason for deletion');
      return;
    }

    try {
      await axios.delete(`${API_URL}/admin/groups/${groupToDelete._id}`, {
        data: { reason: deletionReason }
      });
      alert('Group deleted successfully. Email notification sent.');
      setShowDeleteGroupModal(false);
      setGroupToDelete(null);
      setDeletionReason('');
      fetchGroups();
      fetchPendingGroups();
      fetchProducts();
      fetchStats();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete group');
    }
  };

  const viewGroupDetails = async (groupId) => {
    try {
      const response = await axios.get(`${API_URL}/admin/groups/${groupId}`);
      setSelectedGroupDetails(response.data);
      setShowGroupDetailsModal(true);
    } catch (err) {
      alert('Failed to load group details');
      console.error(err);
    }
  };

  const getFilteredGroups = () => {
    let filtered = groups;
    
    if (filterStatus !== 'all') {
      filtered = filtered.filter(g => g.approvalStatus === filterStatus);
    }
    
    if (searchTerm) {
      filtered = filtered.filter(g => 
        g.groupName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        g.contactPerson.toLowerCase().includes(searchTerm.toLowerCase()) ||
        g.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    return filtered;
  };

  const getFilteredProducts = () => {
    if (searchTerm) {
      return products.filter(p => 
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.groupName.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    return products;
  };
  return (
    <div className="admin-layout">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="logo-icon">K</div>
            <div className="logo-text">
              <h1>Kudumbasree</h1>
              <p>Admin Panel</p>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Main</div>
            <div 
              className={`nav-item ${activeSection === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveSection('overview')}
            >
              <span className="nav-icon">📊</span>
              <span>Dashboard</span>
            </div>
          </div>

          <div className="nav-section">
            <div className="nav-section-title">Management</div>
            <div 
              className={`nav-item ${activeSection === 'pending-groups' ? 'active' : ''}`}
              onClick={() => setActiveSection('pending-groups')}
            >
              <span className="nav-icon">⏳</span>
              <span>Pending Approvals</span>
              {pendingGroups.length > 0 && (
                <span className="nav-badge">{pendingGroups.length}</span>
              )}
            </div>
            <div 
              className={`nav-item ${activeSection === 'groups' ? 'active' : ''}`}
              onClick={() => setActiveSection('groups')}
            >
              <span className="nav-icon">👥</span>
              <span>Groups</span>
            </div>
            <div 
              className={`nav-item ${activeSection === 'products' ? 'active' : ''}`}
              onClick={() => setActiveSection('products')}
            >
              <span className="nav-icon">📦</span>
              <span>Products</span>
            </div>
            <div 
              className={`nav-item ${activeSection === 'orders' ? 'active' : ''}`}
              onClick={() => setActiveSection('orders')}
            >
              <span className="nav-icon">🛍️</span>
              <span>Orders</span>
            </div>
            <div 
              className={`nav-item ${activeSection === 'users' ? 'active' : ''}`}
              onClick={() => setActiveSection('users')}
            >
              <span className="nav-icon">👤</span>
              <span>Users</span>
            </div>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="user-menu">
            <div className="user-avatar">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="user-info">
              <h4>{user?.name}</h4>
              <p>Administrator</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="admin-content">
        {/* Top Bar */}
        <header className="top-bar">
          <div className="page-title-bar">
            <h1 className="page-title">
              {activeSection === 'overview' && 'Dashboard'}
              {activeSection === 'pending-groups' && 'Pending Approvals'}
              {activeSection === 'groups' && 'Groups'}
              {activeSection === 'products' && 'Products'}
              {activeSection === 'orders' && 'Orders'}
              {activeSection === 'users' && 'Users'}
            </h1>
          </div>
          <div className="top-bar-actions">
            <button 
              className="icon-button"
              onClick={() => setShowNotifications(!showNotifications)}
            >
              🔔
              {getUnreadCount() > 0 && <span className="notification-dot"></span>}
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="main-content">
          {/* Alert Banner */}
          {pendingGroups.length > 0 && activeSection !== 'pending-groups' && (
            <div className="alert-banner">
              <div className="alert-banner-icon">⚠️</div>
              <div className="alert-banner-content">
                <h3>Pending Group Registrations</h3>
                <p>{pendingGroups.length} group(s) waiting for approval</p>
              </div>
              <button 
                className="alert-banner-action"
                onClick={() => setActiveSection('pending-groups')}
              >
                Review Now
              </button>
            </div>
          )}

          {/* Overview Section */}
          {activeSection === 'overview' && (
            <>
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-card-header">
                    <h3 className="stat-card-title">Total Products</h3>
                    <div className="stat-card-icon blue">📦</div>
                  </div>
                  <p className="stat-card-value">{stats.totalProducts || 0}</p>
                  <div className="stat-card-footer">
                    <span className="stat-trend up">↑ Active listings</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-card-header">
                    <h3 className="stat-card-title">Total Orders</h3>
                    <div className="stat-card-icon green">🛍️</div>
                  </div>
                  <p className="stat-card-value">{stats.totalOrders || 0}</p>
                  <div className="stat-card-footer">
                    <span className="stat-trend up">↑ All time orders</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-card-header">
                    <h3 className="stat-card-title">Active Groups</h3>
                    <div className="stat-card-icon yellow">👥</div>
                  </div>
                  <p className="stat-card-value">{stats.totalGroups || 0}</p>
                  <div className="stat-card-footer">
                    <span className="stat-trend">Registered groups</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-card-header">
                    <h3 className="stat-card-title">Total Users</h3>
                    <div className="stat-card-icon blue">👤</div>
                  </div>
                  <p className="stat-card-value">{stats.totalUsers || 0}</p>
                  <div className="stat-card-footer">
                    <span className="stat-trend up">↑ Platform users</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-card-header">
                    <h3 className="stat-card-title">Revenue</h3>
                    <div className="stat-card-icon green">💰</div>
                  </div>
                  <p className="stat-card-value">₹{stats.totalRevenue || 0}</p>
                  <div className="stat-card-footer">
                    <span className="stat-trend up">↑ Total revenue</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-card-header">
                    <h3 className="stat-card-title">Pending</h3>
                    <div className="stat-card-icon red">⏳</div>
                  </div>
                  <p className="stat-card-value">{pendingGroups.length}</p>
                  <div className="stat-card-footer">
                    <span className="stat-trend">Awaiting approval</span>
                  </div>
                </div>
              </div>

              <div className="content-card">
                <div className="content-card-header">
                  <div>
                    <h2 className="content-card-title">Recent Orders</h2>
                    <p className="content-card-subtitle">Latest orders from customers</p>
                  </div>
                </div>
                <div className="content-card-body">
                  {orders.slice(0, 5).length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-state-icon">🛍️</div>
                      <h3 className="empty-state-title">No orders yet</h3>
                      <p className="empty-state-description">Orders will appear here once customers start purchasing</p>
                    </div>
                  ) : (
                    <table className="modern-table">
                      <thead>
                        <tr>
                          <th>Order ID</th>
                          <th>Customer</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.slice(0, 5).map(order => (
                          <tr key={order._id}>
                            <td><strong>#{order._id.substring(0, 8)}</strong></td>
                            <td>{order.userId?.name}</td>
                            <td><strong>₹{order.totalAmount}</strong></td>
                            <td>
                              <span className={`status-badge ${order.status.toLowerCase()}`}>
                                {order.status}
                              </span>
                            </td>
                            <td>{new Date(order.orderDate).toLocaleDateString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Pending Groups Section */}
          {activeSection === 'pending-groups' && (
            <div className="content-card">
              <div className="content-card-header">
                <div>
                  <h2 className="content-card-title">Pending Registrations</h2>
                  <p className="content-card-subtitle">Review and approve new group applications</p>
                </div>
              </div>
              <div className="content-card-body">
                {pendingGroups.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon">✅</div>
                    <h3 className="empty-state-title">All caught up</h3>
                    <p className="empty-state-description">No pending group registrations to review</p>
                  </div>
                ) : (
                  <div>
                    {pendingGroups.map(group => (
                      <div key={group._id} className="pending-group-card">
                        <div className="pending-group-header">
                          <div>
                            <h3 className="pending-group-title">{group.groupName}</h3>
                            <p className="pending-group-meta">
                              Registered {new Date(group.createdAt).toLocaleDateString()} at {new Date(group.createdAt).toLocaleTimeString()}
                            </p>
                          </div>
                          <div className="pending-group-actions">
                            <button 
                              className="btn-success"
                              onClick={() => approveGroup(group._id)}
                            >
                              Approve
                            </button>
                            <button 
                              className="btn-danger"
                              onClick={() => openRejectModal(group)}
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                        <div className="pending-group-details">
                          <div className="detail-item">
                            <span className="detail-label">Contact Person</span>
                            <span className="detail-value">{group.contactPerson}</span>
                          </div>
                          <div className="detail-item">
                            <span className="detail-label">Ward Number</span>
                            <span className="detail-value">Ward {group.wardNo}</span>
                          </div>
                          <div className="detail-item">
                            <span className="detail-label">Email</span>
                            <span className="detail-value">{group.email}</span>
                          </div>
                          <div className="detail-item">
                            <span className="detail-label">Phone</span>
                            <span className="detail-value">{group.phone}</span>
                          </div>
                          <div className="detail-item">
                            <span className="detail-label">Address</span>
                            <span className="detail-value">{group.address}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Groups Section */}
          {activeSection === 'groups' && (
            <div className="content-card">
              <div className="content-card-header">
                <div>
                  <h2 className="content-card-title">All Groups</h2>
                  <p className="content-card-subtitle">{groups.length} total groups</p>
                </div>
              </div>
              <div className="toolbar">
                <div className="search-box">
                  <span className="search-icon">🔍</span>
                  <input
                    type="text"
                    placeholder="Search groups..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <select
                  className="filter-select"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="all">All Status</option>
                  <option value="Approved">Approved</option>
                  <option value="Pending">Pending</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
              <div className="content-card-body">
                {getFilteredGroups().length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon">🔍</div>
                    <h3 className="empty-state-title">No groups found</h3>
                    <p className="empty-state-description">Try adjusting your search filters</p>
                  </div>
                ) : (
                  <table className="modern-table">
                    <thead>
                      <tr>
                        <th>Group Name</th>
                        <th>Contact</th>
                        <th>Ward</th>
                        <th>Email</th>
                        <th>Status</th>
                        <th>Registered</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getFilteredGroups().map(group => (
                        <tr key={group._id}>
                          <td><strong>{group.groupName}</strong></td>
                          <td>{group.contactPerson}</td>
                          <td>Ward {group.wardNo}</td>
                          <td>{group.email}</td>
                          <td>
                            <span className={`status-badge ${group.approvalStatus.toLowerCase()}`}>
                              {group.approvalStatus}
                            </span>
                          </td>
                          <td>{new Date(group.createdAt).toLocaleDateString()}</td>
                          <td>
                            <button 
                              className="btn-ghost"
                              onClick={() => viewGroupDetails(group._id)}
                              style={{ fontSize: '13px', padding: '6px 12px', marginRight: '8px' }}
                            >
                              View
                            </button>
                            <button 
                              className="btn-danger"
                              onClick={() => openDeleteGroupModal(group)}
                              style={{ fontSize: '13px', padding: '6px 12px' }}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* Products Section */}
          {activeSection === 'products' && (
            <div className="content-card">
              <div className="content-card-header">
                <div>
                  <h2 className="content-card-title">All Products</h2>
                  <p className="content-card-subtitle">{products.length} total products</p>
                </div>
              </div>
              <div className="toolbar">
                <div className="search-box">
                  <span className="search-icon">🔍</span>
                  <input
                    type="text"
                    placeholder="Search products..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
              <div className="content-card-body">
                {getFilteredProducts().length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon">📦</div>
                    <h3 className="empty-state-title">No products found</h3>
                    <p className="empty-state-description">No products match your search</p>
                  </div>
                ) : (
                  <table className="modern-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Group</th>
                        <th>Ward</th>
                        <th>Price</th>
                        <th>Stock</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getFilteredProducts().map(product => (
                        <tr key={product._id}>
                          <td><strong>{product.name}</strong></td>
                          <td>{product.groupName}</td>
                          <td>Ward {product.wardNo}</td>
                          <td><strong>₹{product.price}</strong></td>
                          <td>
                            <span style={{ 
                              color: product.stock < 10 ? 'var(--red-500)' : 'var(--green-500)',
                              fontWeight: 600
                            }}>
                              {product.stock}
                            </span>
                          </td>
                          <td>
                            <button 
                              className="btn-danger"
                              onClick={() => deleteProduct(product._id)}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* Orders Section */}
          {activeSection === 'orders' && (
            <div className="content-card">
              <div className="content-card-header">
                <div>
                  <h2 className="content-card-title">All Orders</h2>
                  <p className="content-card-subtitle">{orders.length} total orders</p>
                </div>
              </div>
              <div className="content-card-body">
                {orders.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon">🛍️</div>
                    <h3 className="empty-state-title">No orders yet</h3>
                    <p className="empty-state-description">Orders will appear here once customers start purchasing</p>
                  </div>
                ) : (
                  <table className="modern-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Amount</th>
                        <th>Payment</th>
                        <th>Status</th>
                        <th>Date</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map(order => (
                        <tr key={order._id}>
                          <td><strong>#{order._id.substring(0, 8)}</strong></td>
                          <td>
                            <div>
                              <strong>{order.userId?.name}</strong>
                              <br />
                              <span style={{ fontSize: '12px', color: 'var(--gray-500)' }}>
                                {order.userId?.phone}
                              </span>
                            </div>
                          </td>
                          <td><strong>₹{order.totalAmount}</strong></td>
                          <td>
                            <div>
                              {order.paymentMethod}
                              <br />
                              <span className={`status-badge ${order.paymentStatus.toLowerCase()}`}>
                                {order.paymentStatus}
                              </span>
                            </div>
                          </td>
                          <td>
                            <select 
                              value={order.status}
                              onChange={(e) => updateOrderStatus(order._id, e.target.value)}
                              className="filter-select"
                              style={{ height: '36px', fontSize: '13px' }}
                            >
                              <option value="Pending">Pending</option>
                              <option value="Confirmed">Confirmed</option>
                              <option value="Processing">Processing</option>
                              <option value="Shipped">Shipped</option>
                              <option value="Delivered">Delivered</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                          <td>{new Date(order.orderDate).toLocaleDateString()}</td>
                          <td>
                            {order.deliveryLocation?.latitude && (
                              <a 
                                href={`https://www.google.com/maps?q=${order.deliveryLocation.latitude},${order.deliveryLocation.longitude}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn-ghost"
                              >
                                View Map
                              </a>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* Users Section */}
          {activeSection === 'users' && (
            <div className="content-card">
              <div className="content-card-header">
                <div>
                  <h2 className="content-card-title">All Users</h2>
                  <p className="content-card-subtitle">{users.length} registered users</p>
                </div>
              </div>
              <div className="content-card-body">
                {users.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon">👤</div>
                    <h3 className="empty-state-title">No users yet</h3>
                    <p className="empty-state-description">Registered users will appear here</p>
                  </div>
                ) : (
                  <table className="modern-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Ward</th>
                        <th>Registered</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map(u => (
                        <tr key={u._id}>
                          <td><strong>{u.name}</strong></td>
                          <td>{u.email}</td>
                          <td>{u.phone}</td>
                          <td>Ward {u.wardNo}</td>
                          <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Notifications Modal */}
      {showNotifications && (
        <div className="modal-overlay" onClick={() => setShowNotifications(false)}>
          <div className="modern-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Notifications</h2>
              <p className="modal-subtitle">{getUnreadCount()} unread</p>
            </div>
            <div className="modal-body">
              {notifications.length === 0 ? (
                <div className="empty-state">
                 <div className="empty-state-icon">🔔</div>
                  <h3 className="empty-state-title">No notifications</h3>
                  <p className="empty-state-description">You're all caught up!</p>
                </div>
              ) : (
                <>
                  {getUnreadCount() > 0 && (
                    <button 
                      className="btn-secondary"
                      onClick={markAllNotificationsAsRead}
                      style={{ marginBottom: '16px', width: '100%' }}
                    >
                      Mark all as read
                    </button>
                  )}
                  {notifications.map((notification) => (
                    <div 
                      key={notification._id}
                      style={{
                        padding: '16px',
                        marginBottom: '12px',
                        background: notification.read ? 'var(--gray-50)' : 'var(--yellow-50)',
                        border: `1px solid ${notification.read ? 'var(--gray-200)' : 'var(--yellow-500)'}`,
                        borderRadius: '8px',
                        cursor: notification.read ? 'default' : 'pointer'
                      }}
                      onClick={() => !notification.read && markNotificationAsRead(notification._id)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div style={{ flex: 1 }}>
                          <p style={{ 
                            fontWeight: notification.read ? 500 : 600,
                            marginBottom: '8px',
                            color: 'var(--gray-900)',
                            fontSize: '14px'
                          }}>
                            {notification.message}
                          </p>
                          <p style={{ fontSize: '12px', color: 'var(--gray-500)', margin: 0 }}>
                            {new Date(notification.date).toLocaleString()}
                          </p>
                          {notification.type === 'approval_request' && notification.relatedId && (
                            <button
                              className="btn-primary"
                              style={{ marginTop: '12px', height: '32px', fontSize: '13px' }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveSection('pending-groups');
                                setShowNotifications(false);
                              }}
                            >
                              Review Now
                            </button>
                          )}
                        </div>
                        {!notification.read && (
                          <div style={{
                            width: '8px',
                            height: '8px',
                            background: 'var(--yellow-500)',
                            borderRadius: '50%',
                            marginLeft: '12px',
                            flexShrink: 0
                          }} />
                        )}
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setShowNotifications(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Group Details Modal */}
      {showGroupDetailsModal && selectedGroupDetails && (
        <div className="modal-overlay" onClick={() => setShowGroupDetailsModal(false)}>
          <div className="modern-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Group Details</h2>
              <p className="modal-subtitle">Overview and products for this group</p>
            </div>
            <div className="modal-body">
              <div style={{ 
                padding: '12px 16px', 
                background: 'var(--gray-50)', 
                borderRadius: '8px',
                marginBottom: '20px'
              }}>
                <strong style={{ fontSize: '14px' }}>{selectedGroupDetails.group.groupName}</strong>
                <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: 'var(--gray-600)' }}>
                  Ward {selectedGroupDetails.group.wardNo} • {selectedGroupDetails.group.contactPerson} • {selectedGroupDetails.group.email}
                </p>
              </div>

              <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', marginBottom: '16px' }}>
                <div className="stat-card">
                  <div className="stat-card-header">
                    <h3 className="stat-card-title">Products</h3>
                    <div className="stat-card-icon blue">📦</div>
                  </div>
                  <p className="stat-card-value">{selectedGroupDetails.stats.totalProducts}</p>
                </div>
                <div className="stat-card">
                  <div className="stat-card-header">
                    <h3 className="stat-card-title">Orders</h3>
                    <div className="stat-card-icon green">🛍️</div>
                  </div>
                  <p className="stat-card-value">{selectedGroupDetails.stats.totalOrders}</p>
                </div>
                <div className="stat-card">
                  <div className="stat-card-header">
                    <h3 className="stat-card-title">Active</h3>
                    <div className="stat-card-icon yellow">✅</div>
                  </div>
                  <p className="stat-card-value">{selectedGroupDetails.stats.activeProducts}</p>
                </div>
                <div className="stat-card">
                  <div className="stat-card-header">
                    <h3 className="stat-card-title">Low Stock</h3>
                    <div className="stat-card-icon red">⚠️</div>
                  </div>
                  <p className="stat-card-value">{selectedGroupDetails.stats.lowStockProducts}</p>
                </div>
              </div>

              <h3 style={{ margin: '12px 0' }}>Products</h3>
              {selectedGroupDetails.products.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">📦</div>
                  <h3 className="empty-state-title">No products</h3>
                  <p className="empty-state-description">This group has not added any products yet</p>
                </div>
              ) : (
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Rating</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedGroupDetails.products.map(p => (
                      <tr key={p._id}>
                        <td><strong>{p.name}</strong></td>
                        <td>{p.category}</td>
                        <td>₹{p.price}</td>
                        <td>{p.stock}</td>
                        <td>{p.averageRating?.toFixed(1) || 0} ⭐</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setShowGroupDetailsModal(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Modal */}
      {showApprovalModal && selectedGroup && (
        <div className="modal-overlay" onClick={() => setShowApprovalModal(false)}>
          <div className="modern-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reject Group Registration</h2>
              <p className="modal-subtitle">This action will notify the group</p>
            </div>
            <div className="modal-body">
              <div style={{ 
                padding: '12px 16px', 
                background: 'var(--gray-50)', 
                borderRadius: '8px',
                marginBottom: '20px'
              }}>
                <strong style={{ fontSize: '14px' }}>{selectedGroup.groupName}</strong>
                <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: 'var(--gray-600)' }}>
                  Ward {selectedGroup.wardNo} • {selectedGroup.contactPerson}
                </p>
              </div>

              <div className="form-group">
                <label className="form-label">Reason for Rejection *</label>
                <textarea
                  className="form-textarea"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="E.g., Incomplete information, duplicate registration, does not meet requirements..."
                  rows={4}
                />
                <p className="form-hint">
                  This reason will be sent to the group via notification
                </p>
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn-danger" 
                onClick={rejectGroup}
              >
                Reject Registration
              </button>
              <button 
                className="btn-secondary" 
                onClick={() => setShowApprovalModal(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Group Modal */}
      {showDeleteGroupModal && groupToDelete && (
        <div className="modal-overlay" onClick={() => setShowDeleteGroupModal(false)}>
          <div className="modern-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Delete Group</h2>
              <p className="modal-subtitle">This action will send an email notification to the group</p>
            </div>
            <div className="modal-body">
              <div style={{ 
                padding: '12px 16px', 
                background: 'var(--red-50)', 
                border: '1px solid var(--red-200)',
                borderRadius: '8px',
                marginBottom: '20px'
              }}>
                <strong style={{ fontSize: '14px', color: 'var(--red-700)' }}>{groupToDelete.groupName}</strong>
                <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: 'var(--red-600)' }}>
                  Ward {groupToDelete.wardNo} • {groupToDelete.contactPerson} • {groupToDelete.email}
                </p>
              </div>

              <div style={{
                padding: '12px 16px',
                background: 'var(--yellow-50)',
                border: '1px solid var(--yellow-500)',
                borderRadius: '8px',
                marginBottom: '20px'
              }}>
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--gray-800)' }}>
                  ⚠️ <strong>Warning:</strong> This will permanently delete the group and all its products. This action cannot be undone.
                </p>
              </div>

              <div className="form-group">
                <label className="form-label">Reason for Deletion *</label>
                <textarea
                  className="form-textarea"
                  value={deletionReason}
                  onChange={(e) => setDeletionReason(e.target.value)}
                  placeholder="E.g., Violation of terms, inactive group, fraudulent activity, duplicate registration..."
                  rows={4}
                />
                <p className="form-hint">
                  This reason will be sent to the group via email notification
                </p>
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn-danger" 
                onClick={confirmDeleteGroup}
              >
                Delete Group Permanently
              </button>
              <button 
                className="btn-secondary" 
                onClick={() => setShowDeleteGroupModal(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Product Modal */}
      {showDeleteModal && productToDelete && (
        <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="modern-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Delete Product</h2>
              <p className="modal-subtitle">This action will notify the group</p>
            </div>
            <div className="modal-body">
              <div style={{ 
                padding: '12px 16px', 
                background: 'var(--gray-50)', 
                borderRadius: '8px',
                marginBottom: '20px'
              }}>
                <strong style={{ fontSize: '14px' }}>{productToDelete.name}</strong>
                <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: 'var(--gray-600)' }}>
                  {productToDelete.groupName} • Ward {productToDelete.wardNo}
                </p>
              </div>

              <div className="form-group">
                <label className="form-label">Reason for Deletion *</label>
                <textarea
                  className="form-textarea"
                  value={deleteMessage}
                  onChange={(e) => setDeleteMessage(e.target.value)}
                  placeholder="E.g., Product violates guidelines, low quality, duplicate listing..."
                  rows={4}
                />
                <p className="form-hint">
                  This message will be sent to the group as a notification
                </p>
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn-danger" 
                onClick={confirmDelete}
              >
                Delete Product
              </button>
              <button 
                className="btn-secondary" 
                onClick={() => setShowDeleteModal(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;