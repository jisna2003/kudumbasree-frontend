import React, { useContext, useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import KudumbasreeLogo from '../assets/logo.jpeg';
import { useCart } from '../context/CartContext';
import axios from 'axios';

const UserShell = () => {
  const { user } = useContext(AuthContext);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [location, setLocation] = useState({ latitude: '', longitude: '', placeName: '' });
  const [paymentMethod, setPaymentMethod] = useState('');
  const [upiTransactionId, setUpiTransactionId] = useState('');
  
  React.useEffect(() => {
    const open = () => { setShowCheckout(true); setShowPayment(false); };
    const proceed = () => { setShowCheckout(true); setShowPayment(true); };
    window.addEventListener('open-checkout', open);
    window.addEventListener('proceed-to-payment', proceed);
    return () => {
      window.removeEventListener('open-checkout', open);
      window.removeEventListener('proceed-to-payment', proceed);
    };
  }, []);

  return (
    <div className="admin-layout user-layout">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="sidebar-header">
          <Link to="/" className="sidebar-logo">
            <span className="logo-icon">KC</span>
            <div className="logo-text">
              <h1>Kudumbasree Connect</h1>
              <p>User Portal</p>
            </div>
          </Link>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Overview</div>
            <Link to="products" className="nav-item">
              <span className="nav-icon">🛍️</span>
              Products
            </Link>
            <Link to="orders" className="nav-item">
              <span className="nav-icon">📦</span>
              Orders
            </Link>
            <Link to="recommendations" className="nav-item">
              <span className="nav-icon">⭐</span>
              Recommendations
            </Link>
          </div>

          <div className="nav-section">
            <div className="nav-section-title">Account</div>
            <div className="nav-item">
              <span className="nav-icon">⚙️</span>
              Settings
            </div>
            <div className="nav-item">
              <span className="nav-icon">❓</span>
              Help
            </div>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="user-menu">
            <div className="user-avatar">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="user-info">
              <h4>{user?.name || 'User'}</h4>
              <p>{user?.email || ''}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Content */}
      <main className="admin-content">
        <div className="top-bar">
          <div className="page-title-bar">
            <h2 className="page-title">User Dashboard</h2>
            <span className="page-breadcrumb">Dashboard</span>
          </div>
          <div className="top-bar-actions">
            <CartButton onOpen={() => setShowCheckout(true)} />
            <button className="btn">New Order</button>
            <button className="icon-button" title="Notifications" aria-label="Notifications">🔔<span className="notification-dot"></span></button>
          </div>
        </div>

        <div className="main-content">
          <div className="container">
            <Outlet />
          </div>
        </div>

        {showCheckout && (
          <CheckoutModal
            onClose={() => { setShowCheckout(false); setShowPayment(false); }}
            showPayment={showPayment}
            setShowPayment={setShowPayment}
            deliveryAddress={deliveryAddress}
            setDeliveryAddress={setDeliveryAddress}
            location={location}
            setLocation={setLocation}
            paymentMethod={paymentMethod}
            setPaymentMethod={setPaymentMethod}
            upiTransactionId={upiTransactionId}
            setUpiTransactionId={setUpiTransactionId}
          />
        )}
      </main>
    </div>
  );
};

// Small button component to show cart count in the top bar
const CartButton = ({ onOpen }) => {
  const { cart } = useCart();
  return (
    <button onClick={onOpen} className="btn" style={{ width: 'auto', padding: '0.5rem 1rem' }}>
      🛒 Cart ({cart.length})
    </button>
  );
};

// Checkout modal that mirrors the normal products payment flow
const CheckoutModal = ({
  onClose,
  showPayment,
  setShowPayment,
  deliveryAddress,
  setDeliveryAddress,
  location,
  setLocation,
  paymentMethod,
  setPaymentMethod,
  upiTransactionId,
  setUpiTransactionId
}) => {
  const { API_URL, user } = useContext(AuthContext);
  const { cart, removeFromCart, updateQuantity, clearCart } = useCart();
  // Map productId -> { groupId, groupName, groupUpiId } fetched live for stale cart items
  const [cartProductInfoMap, setCartProductInfoMap] = useState({});

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            placeName: 'Current Location'
          });
          alert('Location captured successfully!');
        },
        () => alert('Unable to get location. Please enter manually.')
      );
    } else {
      alert('Geolocation is not supported by your browser');
    }
  };

  const proceedToPayment = () => {
    if (!deliveryAddress) {
      alert('Please enter delivery address');
      return;
    }
    setShowPayment(true);
  };

  // When entering payment step or cart changes, fetch product info for all items to avoid stale UPI
  React.useEffect(() => {
    const fetchMissing = async () => {
      if (cart.length === 0) return;
      try {
        const entries = await Promise.all(
          cart.map(async (it) => {
            try {
              const res = await axios.get(`${API_URL}/products/${it.productId}`);
              const p = res.data || {};
              return [it.productId, { groupId: p.groupId, groupName: p.groupName, groupUpiId: p.groupUpiId }];
            } catch (e) {
              return [it.productId, null];
            }
          })
        );
        const map = {};
        entries.forEach(([pid, info]) => {
          if (info) map[pid] = info;
        });
        if (Object.keys(map).length > 0) {
          setCartProductInfoMap((prev) => ({ ...prev, ...map }));
        }
      } catch (e) {
        // non-blocking
      }
    };
    if (showPayment && paymentMethod === 'UPI') {
      fetchMissing();
    }
  }, [showPayment, paymentMethod, cart, API_URL]);

  const placeOrder = async () => {
    if (!paymentMethod) {
      alert('Please select a payment method');
      return;
    }
    if (paymentMethod === 'UPI' && !upiTransactionId) {
      alert('Please enter UPI Transaction ID');
      return;
    }

    try {
      await axios.post(`${API_URL}/orders`, {
        products: cart,
        deliveryAddress,
        deliveryLocation: location,
        paymentMethod,
        upiTransactionId: paymentMethod === 'UPI' ? upiTransactionId : null
      });
      alert('Order placed successfully!');
      // Clear cart now that order is placed
      clearCart();
      // Close modal and reset payment step
      setShowPayment(false);
      onClose();
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to place order. Please try again.';
      alert(errorMessage);
    }
  };

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        {!showPayment ? (
          <>
            <h2>Your Cart</h2>
            {cart.length === 0 ? (
              <p>Cart is empty</p>
            ) : (
              <>
                {cart.map((item) => (
                  <div key={item.productId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', borderBottom: '1px solid #ddd' }}>
                    <div style={{ flex: 1 }}>
                      <strong>{item.productName}</strong>
                      <p>₹{item.price} each</p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <button aria-label="Decrease quantity" onClick={() => updateQuantity(item.productId, item.quantity - 1)} style={{ padding: '5px 10px', cursor: 'pointer' }}>-</button>
                      <span>{item.quantity}</span>
                      <button aria-label="Increase quantity" onClick={() => updateQuantity(item.productId, item.quantity + 1)} style={{ padding: '5px 10px', cursor: 'pointer' }}>+</button>
                      <strong style={{ marginLeft: '10px' }}>₹{item.price * item.quantity}</strong>
                      <button className="btn-danger btn-small" onClick={() => removeFromCart(item.productId)} style={{ marginLeft: '10px' }}>Remove</button>
                    </div>
                  </div>
                ))}
                <div style={{ marginTop: '20px', fontSize: '1.2rem' }}>
                  <strong>Total: ₹{total}</strong>
                </div>

                <div className="form-group" style={{ marginTop: '20px' }}>
                  <label>Delivery Address *</label>
                  <textarea
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    rows={3}
                    placeholder="Enter your complete delivery address"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Add Location (Optional)</label>
                  <button type="button" className="btn btn-secondary" onClick={getCurrentLocation} style={{ width: '100%', marginBottom: '10px' }}>
                    📍 Get Current Location
                  </button>
                  {location.latitude && (
                    <div style={{ padding: '10px', background: '#e8f5e9', borderRadius: '5px' }}>
                      <p><strong>Location Captured:</strong></p>
                      <p>Latitude: {location.latitude}</p>
                      <p>Longitude: {location.longitude}</p>
                    </div>
                  )}
                </div>

                <div className="modal-actions">
                  <button className="btn" onClick={proceedToPayment}>Proceed to Payment</button>
                  <button className="btn btn-danger" onClick={onClose} aria-label="Cancel" title="Cancel">Cancel</button>
                </div>
              </>
            )}
          </>
        ) : (
          <>
            <h2>Select Payment Method</h2>
            <div style={{ marginTop: '20px' }}>
              <div style={{ border: paymentMethod === 'Cash on Delivery' ? '2px solid #667eea' : '1px solid #ddd', padding: '15px', borderRadius: '8px', marginBottom: '15px', cursor: 'pointer', background: paymentMethod === 'Cash on Delivery' ? '#f0f4ff' : 'white' }} onClick={() => setPaymentMethod('Cash on Delivery')}>
                <h3>💵 Cash on Delivery</h3>
                <p>Pay when your order is delivered</p>
                <p style={{ fontSize: '0.85rem', color: '#666' }}>Payment status will show as "Pending" until delivery</p>
              </div>
              <div style={{ border: paymentMethod === 'UPI' ? '2px solid #667eea' : '1px solid #ddd', padding: '15px', borderRadius: '8px', cursor: 'pointer', background: paymentMethod === 'UPI' ? '#f0f4ff' : 'white' }} onClick={() => setPaymentMethod('UPI')}>
                <h3>📱 UPI Payment</h3>
                <p>Pay now using UPI</p>
                <p style={{ fontSize: '0.85rem', color: '#666' }}>Payment status will show as "Paid" immediately</p>
              </div>
            </div>

            {paymentMethod === 'UPI' && (
              <div style={{ marginTop: '20px' }}>
                <h3>Scan QR Code to Pay</h3>
                <p style={{ fontSize: '0.9rem', color: '#666', marginBottom: '20px' }}>
                  {cart.length > 0 && (() => {
                    // Group cart items by groupId using info enriched in CartContext
                    const groups = {};
                    cart.forEach(item => {
                      const gid = item.groupId || 'default';
                      if (!groups[gid]) {
                        groups[gid] = {
                          name: item.groupName || 'Kudumbasree Group',
                          upiId: item.groupUpiId || 'kudumbasree@upi',
                          total: 0,
                        };
                      }
                      groups[gid].total += item.price * item.quantity;
                    });
                    const groupCount = Object.keys(groups).length;
                    return groupCount > 1
                      ? `Your order has products from ${groupCount} groups. Pay each group separately.`
                      : `Pay to ${Object.values(groups)[0]?.name}`;
                  })()}
                </p>

                {/* Render one QR per group with correct UPI and subtotal */}
                {(() => {
                  const groups = {};
                  cart.forEach(item => {
                    const live = cartProductInfoMap[item.productId] || {};
                    const gid = live.groupId || item.groupId || 'default';
                    const gname = live.groupName || item.groupName || 'Kudumbasree Group';
                    const gupi = live.groupUpiId || item.groupUpiId || 'kudumbasree@upi';
                    if (!groups[gid]) {
                      groups[gid] = {
                        name: gname,
                        upiId: gupi,
                        total: 0,
                      };
                    }
                    groups[gid].total += item.price * item.quantity;
                  });
                  return Object.values(groups).map((g, idx) => {
                    const amount = g.total.toFixed(2);
                    const note = encodeURIComponent('Kudumbasree Order Payment');
                    const upiIntent = `upi://pay?pa=${encodeURIComponent(g.upiId)}&pn=${encodeURIComponent(g.name)}&am=${amount}&cu=INR&tn=${note}`;
                    const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiIntent)}`;
                    return (
                      <div key={idx} style={{ padding: '20px', background: 'white', border: '2px solid #667eea', borderRadius: '10px', margin: '15px 0', textAlign: 'center' }}>
                        <h4 style={{ margin: 0 }}>{g.name}</h4>
                        <img src={qrSrc} alt={`UPI QR Code for ${g.name}`} width={220} height={220} />
                        <p style={{ marginTop: '10px' }}>UPI ID: <strong>{g.upiId}</strong></p>
                        <p className="upi-pay">Pay: ₹{g.total}</p>
                        <p style={{ fontSize: '0.9rem', color: '#666' }}>Scan with your UPI app or enter the UPI transaction ID after payment.</p>
                      </div>
                    );
                  });
                })()}

                <div className="form-group">
                  <label>UPI Transaction ID</label>
                  <input value={upiTransactionId} onChange={(e) => setUpiTransactionId(e.target.value)} placeholder="Enter UPI transaction reference" />
                </div>
              </div>
            )}

            <div className="modal-actions">
              <button className="btn" onClick={placeOrder}>Place Order</button>
              <button className="btn btn-secondary" onClick={() => setShowPayment(false)}>Back</button>
              <button className="btn btn-danger" onClick={onClose} aria-label="Cancel" title="Cancel">Cancel</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default UserShell;
