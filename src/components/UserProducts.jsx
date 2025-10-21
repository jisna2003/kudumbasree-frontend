import React, { useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const UserProducts = () => {
  const { API_URL, user } = useContext(AuthContext);
  const { cart, addToCart: ctxAddToCart, removeFromCart: ctxRemoveFromCart, updateQuantity: ctxUpdateQuantity } = useCart();

  const [products, setProducts] = useState([]);
  const [filters, setFilters] = useState({ wardNo: '', groupName: '', search: '' });

  const [showCart, setShowCart] = useState(false);
  const [showPayment, setShowPayment] = useState(false);

  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [userRating, setUserRating] = useState(0);
  const [userReview, setUserReview] = useState('');

  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [location, setLocation] = useState({ latitude: '', longitude: '', placeName: '' });
  const [paymentMethod, setPaymentMethod] = useState('');
  const [upiTransactionId, setUpiTransactionId] = useState('');

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.wardNo) params.append('wardNo', filters.wardNo);
      if (filters.groupName) params.append('groupName', filters.groupName);
      if (filters.search) params.append('search', filters.search);

      const response = await axios.get(`${API_URL}/products?${params}`);
      setProducts(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddToCart = (product) => {
    ctxAddToCart(product);
  };

  const removeFromCart = (productId) => {
    ctxRemoveFromCart(productId);
  };

  const updateQuantity = (productId, newQuantity) => {
    if (newQuantity < 1) return;
    ctxUpdateQuantity(productId, newQuantity);
  };

  const proceedToPayment = () => {
    // Open the shared checkout modal's payment step
    window.dispatchEvent(new Event('proceed-to-payment'));
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            placeName: 'Current Location',
          });
          alert('Location captured successfully!');
        },
        () => {
          alert('Unable to get location. Please enter manually.');
        }
      );
    } else {
      alert('Geolocation is not supported by your browser');
    }
  };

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
        upiTransactionId: paymentMethod === 'UPI' ? upiTransactionId : null,
      });
      alert('Order placed successfully!');
      setCart([]);
      setShowPayment(false);
      setDeliveryAddress('');
      setLocation({ latitude: '', longitude: '', placeName: '' });
      setPaymentMethod('');
      setUpiTransactionId('');
    } catch (err) {
      console.error('Order error:', err);
      const errorMessage = err.response?.data?.message || 'Failed to place order. Please try again.';
      alert(errorMessage);
    }
  };

  const openRatingModal = (product) => {
    setSelectedProduct(product);
    const existingRating = product.ratings?.find((r) => r.userId === user.id);
    if (existingRating) {
      setUserRating(existingRating.rating);
      setUserReview(existingRating.review || '');
    } else {
      setUserRating(0);
      setUserReview('');
    }
    setShowRatingModal(true);
  };

  const submitRating = async () => {
    if (userRating === 0) {
      alert('Please select a rating');
      return;
    }
    try {
      await axios.post(`${API_URL}/products/${selectedProduct._id}/rate`, {
        rating: userRating,
        review: userReview,
      });
      alert('Thank you for your rating!');
      setShowRatingModal(false);
      setUserRating(0);
      setUserReview('');
      fetchProducts();
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to submit rating. Please try again.';
      alert(errorMessage);
    }
  };

  const renderStars = (rating, interactive = false, onRate = null) => (
    <div style={{ display: 'flex', gap: '5px' }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          onClick={() => interactive && onRate && onRate(star)}
          style={{
            fontSize: interactive ? '2rem' : '1.2rem',
            color: star <= rating ? '#ffc107' : '#ddd',
            cursor: interactive ? 'pointer' : 'default',
            transition: 'color 0.2s',
          }}
        >
          ★
        </span>
      ))}
    </div>
  );

  return (
    <div className="section">
      <div className="section-header">
        <h2 className="section-title">Products</h2>
        <p className="section-subtitle">Browse and filter products, manage your cart</p>
      </div>

      <div className="products-header">
        <button className="btn" onClick={fetchProducts}>Refresh</button>
        <button className="btn" onClick={() => window.dispatchEvent(new Event('open-checkout'))}>🛒 Cart ({cart.length})</button>
      </div>

      <div className="filter-section">
        <input
          type="number"
          placeholder="Filter by Ward No"
          value={filters.wardNo}
          onChange={(e) => setFilters({ ...filters, wardNo: e.target.value })}
        />
        <input
          type="text"
          placeholder="Filter by Group Name"
          value={filters.groupName}
          onChange={(e) => setFilters({ ...filters, groupName: e.target.value })}
        />
        <input
          type="text"
          placeholder="Search products..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />
        <button className="btn btn-small" onClick={fetchProducts}>Apply Filters</button>
      </div>

      <div className="product-grid">
        {products.map((product) => (
          <div key={product._id} className="product-card">
            {product.image && (
              <img
                src={product.image}
                alt={product.name}
                className="product-image"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            )}
            <h3>{product.name}</h3>
            <p>{product.description}</p>

            {product.averageRating > 0 && (
              <div className="star-row">
                {renderStars(Math.round(product.averageRating))}
                <p className="star-subtext">
                  {product.averageRating} ({product.totalRatings} {product.totalRatings === 1 ? 'review' : 'reviews'})
                </p>
              </div>
            )}

            <p className="product-price">₹{product.price}</p>
            <p><strong>Group:</strong> {product.groupName}</p>
            <p><strong>Ward:</strong> {product.wardNo}</p>
            <p><strong>Stock:</strong> {product.stock}</p>

            <div className="product-actions">
              <button
                className="btn btn-small"
                onClick={() => handleAddToCart(product)}
                disabled={product.stock === 0}
              >
                {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
              </button>
              <button
                className="btn btn-small btn-secondary"
                onClick={() => openRatingModal(product)}
              >
                ⭐ Rate
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Cart Modal */}
      {false && (
        <div className="modal-overlay" onClick={() => setShowCart(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Your Cart</h2>
            {cart.length === 0 ? (
              <p>Cart is empty</p>
            ) : (
              <>
                {cart.map((item) => (
                  <div key={item.productId} className="cart-item-row">
                    <div style={{ flex: 1 }}>
                      <strong>{item.productName}</strong>
                      <p>₹{item.price} each</p>
                    </div>
                    <div className="cart-item-actions">
                      <button onClick={() => updateQuantity(item.productId, item.quantity - 1)}>-</button>
                      <span>{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.productId, item.quantity + 1)}>+</button>
                      <strong style={{ marginLeft: '10px' }}>₹{item.price * item.quantity}</strong>
                      <button className="btn-danger btn-small" onClick={() => removeFromCart(item.productId)}>
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
                <div className="cart-total">
                  <strong>Total: ₹{cart.reduce((sum, item) => sum + item.price * item.quantity, 0)}</strong>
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
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={getCurrentLocation}
                    style={{ width: '100%', marginBottom: '10px' }}
                  >
                    📍 Get Current Location
                  </button>
                  {location.latitude && (
                    <div className="location-captured">
                      <p><strong>Location Captured:</strong></p>
                      <p>Latitude: {location.latitude}</p>
                      <p>Longitude: {location.longitude}</p>
                    </div>
                  )}
                </div>

                <div className="modal-actions">
                  <button className="btn" onClick={proceedToPayment}>Proceed to Payment</button>
                  <button className="btn btn-secondary" onClick={() => setShowCart(false)}>Close</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {false && (
        <div className="modal-overlay" onClick={() => setShowPayment(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Select Payment Method</h2>

            <div className="payment-options">
              <div
                className={`payment-option ${paymentMethod === 'Cash on Delivery' ? 'active' : ''}`}
                onClick={() => setPaymentMethod('Cash on Delivery')}
              >
                <h3>💵 Cash on Delivery</h3>
                <p>Pay when your order is delivered</p>
                <p className="muted">Payment status will show as "Pending" until delivery</p>
              </div>

              <div
                className={`payment-option ${paymentMethod === 'UPI' ? 'active' : ''}`}
                onClick={() => setPaymentMethod('UPI')}
              >
                <h3>📱 UPI Payment</h3>
                <p>Pay now using UPI</p>
                <p className="muted">Payment status will show as "Paid" immediately</p>
              </div>
            </div>

            {paymentMethod === 'UPI' && (
              <div className="upi-section">
                <h3>Scan QR Code to Pay</h3>
                <p className="muted" style={{ marginBottom: '20px' }}>
                  {cart.length > 0 && (() => {
                    const groups = {};
                    cart.forEach((item) => {
                      const product = products.find((p) => p._id === item.productId);
                      if (product && !groups[product.groupId]) {
                        groups[product.groupId] = {
                          name: product.groupName,
                          upiId: product.groupUpiId || 'kudumbasree@upi',
                        };
                      }
                    });
                    const groupCount = Object.keys(groups).length;
                    return groupCount > 1
                      ? `Your order has products from ${groupCount} groups. Pay each group separately.`
                      : `Pay to ${Object.values(groups)[0]?.name}`;
                  })()}
                </p>

                {cart.length > 0 && (() => {
                  const groupedCart = {};
                  cart.forEach((item) => {
                    const product = products.find((p) => p._id === item.productId);
                    if (product) {
                      if (!groupedCart[product.groupId]) {
                        groupedCart[product.groupId] = {
                          groupName: product.groupName,
                          upiId: product.groupUpiId || 'kudumbasree@upi',
                          items: [],
                          total: 0,
                        };
                      }
                      groupedCart[product.groupId].items.push({
                        name: item.productName,
                        quantity: item.quantity,
                        price: item.price,
                      });
                      groupedCart[product.groupId].total += item.price * item.quantity;
                    }
                  });

                  return Object.values(groupedCart).map((group, index) => (
                    <div key={index} className="upi-group-card">
                      <h4 className="upi-group-title">{group.groupName}</h4>
                      <div className="upi-items">
                        {group.items.map((item, idx) => (
                          <p key={idx} className="upi-item">
                            • {item.name} x {item.quantity} = ₹{item.price * item.quantity}
                          </p>
                        ))}
                        <p className="upi-subtotal">Subtotal: ₹{group.total}</p>
                      </div>
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=upi://pay?pa=${group.upiId}&pn=${group.groupName}&am=${group.total}`}
                        alt={`QR Code for ${group.groupName}`}
                        className="upi-qr"
                      />
                      <p className="muted">UPI ID: <strong>{group.upiId}</strong></p>
                      <p className="upi-pay">Pay: ₹{group.total}</p>
                    </div>
                  ));
                })()}

                <div className="form-group" style={{ marginTop: '20px' }}>
                  <label>Enter UPI Transaction ID *</label>
                  <input
                    type="text"
                    value={upiTransactionId}
                    onChange={(e) => setUpiTransactionId(e.target.value)}
                    placeholder="Enter transaction ID (e.g., 123456789012)"
                  />
                  <p className="muted" style={{ marginTop: '5px' }}>
                    After scanning and paying, check your UPI app for the 12-digit transaction ID
                  </p>
                </div>
              </div>
            )}

            <div className="order-summary">
              <h3>Order Summary</h3>
              <p><strong>Total Items:</strong> {cart.reduce((sum, item) => sum + item.quantity, 0)}</p>
              <p><strong>Total Amount:</strong> ₹{cart.reduce((sum, item) => sum + item.price * item.quantity, 0)}</p>
              <p><strong>Payment Method:</strong> {paymentMethod || 'Not selected'}</p>
              {paymentMethod && (
                <p><strong>Payment Status After Order:</strong> {paymentMethod === 'UPI' ? 'Paid ✓' : 'Pending (Pay on Delivery)'}</p>
              )}
            </div>

            <div className="modal-actions">
              <button className="btn" onClick={placeOrder} disabled={!paymentMethod}>
                Confirm Order
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setShowPayment(false);
                  setShowCart(true);
                }}
              >
                Back to Cart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rating Modal */}
      {showRatingModal && selectedProduct && (
        <div className="modal-overlay" onClick={() => setShowRatingModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Rate Product</h2>
            <p style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '20px' }}>
              {selectedProduct.name}
            </p>
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <p style={{ marginBottom: '10px' }} className="muted">Click on stars to rate</p>
              {renderStars(userRating, true, setUserRating)}
            </div>
            <div className="form-group">
              <label>Write a Review (Optional)</label>
              <textarea
                value={userReview}
                onChange={(e) => setUserReview(e.target.value)}
                rows={4}
                placeholder="Share your experience with this product..."
              />
            </div>
            <div className="modal-actions">
              <button className="btn" onClick={submitRating}>Submit Rating</button>
              <button className="btn btn-secondary" onClick={() => setShowRatingModal(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserProducts;
