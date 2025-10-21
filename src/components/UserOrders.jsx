import React, { useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';

const UserOrders = () => {
  const { API_URL, user } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [userMessage, setUserMessage] = useState('');

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
  try {
    const response = await axios.get(`${API_URL}/orders/my-orders`);
    // Handle new API response format with pagination
    if (response.data.orders) {
      setOrders(response.data.orders);
    } else {
      // Fallback for old API format (direct array)
      setOrders(Array.isArray(response.data) ? response.data : []);
    }
  } catch (err) {
    console.error('Fetch orders error:', err);
    setOrders([]); // Set empty array on error
  }
};

  const getStatusClass = (status) => `order-status status-${status.toLowerCase()}`;

  const getPaymentStatusBadge = (status) => {
    const colors = {
      Paid: { bg: '#d4edda', text: '#155724' },
      Pending: { bg: '#fff3cd', text: '#856404' },
      Failed: { bg: '#f8d7da', text: '#721c24' },
    };
    const color = colors[status] || colors['Pending'];
    return (
      <span
        style={{
          background: color.bg,
          color: color.text,
          padding: '4px 12px',
          borderRadius: '12px',
          fontSize: '0.85rem',
          fontWeight: 'bold',
        }}
      >
        {status}
      </span>
    );
  };

  const confirmDelivery = async (orderId) => {
    setSelectedOrder(orders.find((o) => o._id === orderId));
    setUserMessage('');
    setShowMessageModal(true);
  };

  const submitDeliveryConfirmation = async () => {
    try {
      await axios.put(`${API_URL}/orders/${selectedOrder._id}/confirm-delivery`, {
        message: userMessage || 'Product received successfully. Thank you!',
      });
      alert('Delivery confirmed! Message sent to admin and group.');
      setShowMessageModal(false);
      fetchOrders();
    } catch (err) {
      alert('Failed to confirm delivery');
    }
  };

  const sendMessageToAdmin = async (orderId) => {
    setSelectedOrder(orders.find((o) => o._id === orderId));
    setUserMessage('');
    setShowMessageModal(true);
  };

  const submitMessage = async () => {
    if (!userMessage.trim()) {
      alert('Please enter a message');
      return;
    }
    try {
      await axios.post(`${API_URL}/orders/${selectedOrder._id}/message`, {
        message: userMessage,
        sender: 'User',
        senderName: user.name,
      });
      alert('Message sent successfully!');
      setShowMessageModal(false);
      setUserMessage('');
      fetchOrders();
    } catch (err) {
      alert('Failed to send message');
    }
  };

  const cancelOrder = async (orderId) => {
    const order = orders.find((o) => o._id === orderId);
    if (order.status === 'Processing' || order.status === 'Shipped' || order.status === 'Delivered') {
      alert('Cannot cancel order. It is already being processed or delivered.');
      return;
    }
    if (order.status === 'Cancelled') {
      alert('Order is already cancelled');
      return;
    }
    const reason = prompt('Please provide a reason for cancellation (optional):');
    if (window.confirm('Are you sure you want to cancel this order?')) {
      try {
        await axios.put(`${API_URL}/orders/${orderId}/cancel`, {
          reason: reason || 'Customer requested cancellation',
        });
        alert('Order cancelled successfully! Stock has been restored.');
        fetchOrders();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to cancel order');
      }
    }
  };

  return (
    <div className="section">
      <div className="section-header">
        <h2 className="section-title">My Orders</h2>
        <p className="section-subtitle">View order status, send messages, confirm delivery</p>
      </div>

      <div className="orders-section" style={{ padding: 0, boxShadow: 'none', border: 'none' }}>
        {orders.length === 0 ? (
          <p>No orders yet</p>
        ) : (
          orders.map((order) => (
            <div key={order._id} className="order-card">
              <div className="order-header">
                <div>
                  <strong>Order #{order._id.substring(0, 8)}</strong>
                  <p>Date: {new Date(order.orderDate).toLocaleDateString()}</p>
                </div>
                <span className={getStatusClass(order.status)}>{order.status}</span>
              </div>

              <p><strong>Total Amount:</strong> ₹{order.totalAmount}</p>

              <p>
                <strong>Payment Method:</strong> {order.paymentMethod}
                {' | '}
                <strong>Payment Status:</strong> {getPaymentStatusBadge(order.paymentStatus)}
              </p>

              {order.paymentMethod === 'UPI' && order.upiTransactionId && (
                <p><strong>Transaction ID:</strong> {order.upiTransactionId}</p>
              )}

              <p><strong>Delivery Address:</strong> {order.deliveryAddress}</p>

              {order.deliveryLocation?.latitude && (
                <p>
                  <strong>Location:</strong>
                  <a
                    href={`https://www.google.com/maps?q=${order.deliveryLocation.latitude},${order.deliveryLocation.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ marginLeft: '5px', color: '#667eea' }}
                  >
                    📍 View on Map
                  </a>
                </p>
              )}

              <div className="order-products">
                <strong>Products:</strong>
                {order.products.map((item, index) => (
                  <div key={index} className="order-product-item">
                    {item.productName} - Qty: {item.quantity} - ₹{item.price} each - From: {item.groupName}
                  </div>
                ))}
              </div>

              {order.messages && order.messages.length > 0 && (
                <div className="message-thread" style={{ marginTop: '15px' }}>
                  <strong>Communication:</strong>
                  {order.messages.map((msg, index) => (
                    <div
                      key={index}
                      className="message-item"
                      style={{
                        borderLeft: `3px solid ${
                          msg.sender === 'User' ? '#667eea' : msg.sender === 'Group' ? '#28a745' : '#ffc107'
                        }`,
                      }}
                    >
                      <p className="muted" style={{ margin: 0 }}>
                        <strong>{msg.sender}</strong> - {new Date(msg.timestamp).toLocaleString()}
                      </p>
                      <p style={{ margin: '5px 0 0 0' }}>{msg.message}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="order-actions">
                {(order.status === 'Pending' || order.status === 'Confirmed') && (
                  <button className="btn btn-small btn-danger" onClick={() => cancelOrder(order._id)}>
                    Cancel
                  </button>
                )}

                {order.status === 'Delivered' && !order.deliveryConfirmedByUser && (
                  <button className="btn btn-small" style={{ background: '#28a745' }} onClick={() => confirmDelivery(order._id)}>
                    ✓ Confirm Delivery Received
                  </button>
                )}

                {order.deliveryConfirmedByUser && (
                  <span
                    style={{
                      padding: '8px 12px',
                      background: '#28a745',
                      color: 'white',
                      borderRadius: '5px',
                      fontSize: '0.9rem',
                    }}
                  >
                    ✓ Delivery Confirmed
                  </span>
                )}

                {order.status === 'Cancelled' && (
                  <span
                    style={{
                      padding: '8px 12px',
                      background: '#dc3545',
                      color: 'white',
                      borderRadius: '5px',
                      fontSize: '0.9rem',
                    }}
                  >
                    ✕ Order Cancelled
                  </span>
                )}

                {order.status !== 'Cancelled' && (
                  <button className="btn btn-small btn-secondary" onClick={() => sendMessageToAdmin(order._id)}>
                    💬 Send Message
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* User Message Modal */}
      {showMessageModal && selectedOrder && (
        <div className="modal-overlay" onClick={() => setShowMessageModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>
              {selectedOrder.status === 'Delivered' && !selectedOrder.deliveryConfirmedByUser
                ? 'Confirm Delivery'
                : 'Send Message'}
            </h2>
            <p>
              <strong>Order ID:</strong> #{selectedOrder._id.substring(0, 8)}
            </p>

            <div className="form-group">
              <label>Your Message</label>
              <textarea
                value={userMessage}
                onChange={(e) => setUserMessage(e.target.value)}
                rows={4}
                placeholder={
                  selectedOrder.status === 'Delivered' && !selectedOrder.deliveryConfirmedByUser
                    ? 'E.g., Product received in good condition. Thank you!'
                    : 'E.g., When will my order be delivered? / Need to change address, etc.'
                }
              />
            </div>

            <div className="modal-actions">
              <button
                className="btn"
                onClick={
                  selectedOrder.status === 'Delivered' && !selectedOrder.deliveryConfirmedByUser
                    ? submitDeliveryConfirmation
                    : submitMessage
                }
              >
                {selectedOrder.status === 'Delivered' && !selectedOrder.deliveryConfirmedByUser
                  ? '✓ Confirm Delivery'
                  : 'Send Message'}
              </button>
              <button className="btn btn-secondary" onClick={() => setShowMessageModal(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserOrders;
