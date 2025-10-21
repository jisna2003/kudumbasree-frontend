import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';

const UserDashboard = () => {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [filters, setFilters] = useState({ wardNo: '', groupName: '', search: '' });
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [userRating, setUserRating] = useState(0);
  const [userReview, setUserReview] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [userMessage, setUserMessage] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [location, setLocation] = useState({ latitude: '', longitude: '', placeName: '' });
  const [paymentMethod, setPaymentMethod] = useState('');
  const [upiTransactionId, setUpiTransactionId] = useState('');
  // Map latest UPI IDs per groupId for accurate payment QR
  const [groupUpiMap, setGroupUpiMap] = useState({});
  
  // ML Recommendation States
  const [recommendedProducts, setRecommendedProducts] = useState([]);
  const [trendingProducts, setTrendingProducts] = useState([]);
  const [showRecommendations, setShowRecommendations] = useState(true);
  
  const { user, API_URL } = useContext(AuthContext);

  useEffect(() => {
    fetchProducts();
    fetchOrders();
    fetchRecommendations();
    fetchTrending();
  }, []);

  // Fetch ML-based recommendations
  const fetchRecommendations = async () => {
    try {
      const response = await axios.get(`${API_URL}/recommendations/ml-personalized?limit=6`);
      setRecommendedProducts(response.data);
    } catch (err) {
      console.error('Error fetching recommendations:', err);
    }
  };

  // Fetch trending products
  const fetchTrending = async () => {
    try {
      const response = await axios.get(`${API_URL}/recommendations/trending?limit=6`);
      setTrendingProducts(response.data);
    } catch (err) {
      console.error('Error fetching trending:', err);
    }
  };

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

  const fetchOrders = async () => {
    try {
      const response = await axios.get(`${API_URL}/orders/my-orders`);
      setOrders(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const addToCart = (product) => {
    const existing = cart.find(item => item.productId === product._id);
    if (existing) {
      setCart(cart.map(item => 
        item.productId === product._id 
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setCart([...cart, { 
        productId: product._id, 
        productName: product.name, 
        quantity: 1, 
        price: product.price 
      }]);
    }
    
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.productId !== productId));
  };

  const updateQuantity = (productId, newQuantity) => {
    if (newQuantity < 1) return;
    setCart(cart.map(item => 
      item.productId === productId 
        ? { ...item, quantity: newQuantity }
        : item
    ));
  };

  const proceedToPayment = () => {
    if (!deliveryAddress) {
      alert('Please enter delivery address');
      return;
    }
    setShowCart(false);
    setShowPayment(true);
    // Prefetch latest UPI IDs for all groups in the cart
    prefetchGroupUpisForCart();
  };

  const prefetchGroupUpisForCart = async () => {
    try {
      const groupIds = Array.from(new Set(cart.map(item => {
        const product = products.find(p => p._id === item.productId);
        return product?.groupId;
      }).filter(Boolean)));

      await Promise.all(groupIds.map(id => fetchGroupUpi(id)));
    } catch (e) {
      console.error('Prefetch group UPI error:', e);
    }
  };

  const fetchGroupUpi = async (groupId) => {
    if (!groupId) return null;
    if (groupUpiMap[groupId]) return groupUpiMap[groupId];
    try {
      // Try plural route first
      const res = await axios.get(`${API_URL}/groups/${groupId}/settings`);
      const upi = res.data?.upiId || null;
      setGroupUpiMap(prev => ({ ...prev, [groupId]: upi }));
      return upi;
    } catch (err1) {
      try {
        // Fallback: singular route
        const res2 = await axios.get(`${API_URL}/group/${groupId}/settings`);
        const upi2 = res2.data?.upiId || null;
        setGroupUpiMap(prev => ({ ...prev, [groupId]: upi2 }));
        return upi2;
      } catch (err2) {
        try {
          // Fallback: query param pattern
          const res3 = await axios.get(`${API_URL}/group/settings`, { params: { groupId } });
          const upi3 = res3.data?.upiId || null;
          setGroupUpiMap(prev => ({ ...prev, [groupId]: upi3 }));
          return upi3;
        } catch (err3) {
          console.error('fetchGroupUpi failed for', groupId, err1, err2, err3);
          return null;
        }
      }
    }
  };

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
        (error) => {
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
      const response = await axios.post(`${API_URL}/orders`, {
        products: cart,
        deliveryAddress,
        deliveryLocation: location,
        paymentMethod,
        upiTransactionId: paymentMethod === 'UPI' ? upiTransactionId : null
      });
      
      alert('Order placed successfully!');
      setCart([]);
      setShowPayment(false);
      setDeliveryAddress('');
      setLocation({ latitude: '', longitude: '', placeName: '' });
      setPaymentMethod('');
      setUpiTransactionId('');
      fetchOrders();
      fetchRecommendations(); // Refresh recommendations after order
    } catch (err) {
      console.error('Order error:', err);
      const errorMessage = err.response?.data?.message || 'Failed to place order. Please try again.';
      alert(errorMessage);
    }
  };

  const confirmDelivery = async (orderId) => {
    setSelectedOrder(orders.find(o => o._id === orderId));
    setUserMessage('');
    setShowMessageModal(true);
  };

  const submitDeliveryConfirmation = async () => {
    try {
      await axios.put(`${API_URL}/orders/${selectedOrder._id}/confirm-delivery`, {
        message: userMessage || 'Product received successfully. Thank you!'
      });
      alert('Delivery confirmed! Message sent to admin and group.');
      setShowMessageModal(false);
      fetchOrders();
    } catch (err) {
      alert('Failed to confirm delivery');
    }
  };

  const sendMessageToAdmin = async (orderId) => {
    setSelectedOrder(orders.find(o => o._id === orderId));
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
        senderName: user.name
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
    const order = orders.find(o => o._id === orderId);
    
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
          reason: reason || 'Customer requested cancellation'
        });
        alert('Order cancelled successfully! Stock has been restored.');
        fetchOrders();
      } catch (err) {
        console.error('Cancel error:', err);
        alert(err.response?.data?.message || 'Failed to cancel order');
      }
    }
  };

  const openRatingModal = (product) => {
    setSelectedProduct(product);
    
    const existingRating = product.ratings?.find(r => r.userId === user.id);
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
      const response = await axios.post(`${API_URL}/products/${selectedProduct._id}/rate`, {
        rating: userRating,
        review: userReview
      });
      
      alert('Thank you for your rating!');
      setShowRatingModal(false);
      setUserRating(0);
      setUserReview('');
      fetchProducts();
      fetchRecommendations(); // Refresh recommendations
    } catch (err) {
      console.error('Rating error:', err);
      const errorMessage = err.response?.data?.message || 'Failed to submit rating. Please try again.';
      alert(errorMessage);
    }
  };

  const renderStars = (rating, interactive = false, onRate = null) => {
    return (
      <div style={{ display: 'flex', gap: '5px' }}>
        {[1, 2, 3, 4, 5].map(star => (
          <span
            key={star}
            onClick={() => interactive && onRate && onRate(star)}
            style={{
              fontSize: interactive ? '2rem' : '1.2rem',
              color: star <= rating ? '#ffc107' : '#ddd',
              cursor: interactive ? 'pointer' : 'default',
              transition: 'color 0.2s'
            }}
          >
            â˜…
          </span>
        ))}
      </div>
    );
  };

  const getStatusClass = (status) => {
    return `order-status status-${status.toLowerCase()}`;
  };

  const getPaymentStatusBadge = (status) => {
    const colors = {
      'Paid': { bg: '#d4edda', text: '#155724' },
      'Pending': { bg: '#fff3cd', text: '#856404' },
      'Failed': { bg: '#f8d7da', text: '#721c24' }
    };
    const color = colors[status] || colors['Pending'];
    
    return (
      <span style={{
        background: color.bg,
        color: color.text,
        padding: '4px 12px',
        borderRadius: '12px',
        fontSize: '0.85rem',
        fontWeight: 'bold'
      }}>
        {status}
      </span>
    );
  };

  return (
    <div className="dashboard">
      <div className="container">
        <div className="dashboard-header">
          <h1>Welcome, {user?.name}!</h1>
          <p>Browse products and place your orders</p>
          <button className="btn" onClick={() => setShowCart(!showCart)}>
            ðŸ›’ Cart ({cart.length})
          </button>
        </div>

        {/* ML RECOMMENDATIONS SECTION - NEW! */}
        {showRecommendations && recommendedProducts.length > 0 && (
          <div className="products-section" style={{ 
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            padding: '30px',
            borderRadius: '15px',
            marginBottom: '30px',
            color: 'white'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h2 style={{ color: 'white', margin: '0 0 10px 0' }}>
                  ðŸŽ¯ Recommended For You
                </h2>
                <p style={{ margin: 0, opacity: 0.9 }}>
                  Personalized picks based on your preferences (ML-Powered)
                </p>
              </div>
              <button 
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: '1px solid white',
                  color: 'white',
                  padding: '8px 16px',
                  borderRadius: '5px',
                  cursor: 'pointer'
                }}
                onClick={() => setShowRecommendations(false)}
              >
                âœ• Hide
              </button>
            </div>
            
            <div className="product-grid">
              {recommendedProducts.map(product => (
                <div key={product._id} className="product-card" onClick={() => product.stock === 0 ? null : addToCart(product)} style={{ position: 'relative', border: '2px solid rgba(255,255,255,0.3)', cursor: product.stock === 0 ? 'not-allowed' : 'pointer' }} title={product.stock === 0 ? 'Out of Stock' : 'Click to add to cart' }>
                  <div style={{
                    position: 'absolute',
                    top: '10px',
                    right: '10px',
                    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                    color: 'white',
                    padding: '5px 10px',
                    borderRadius: '15px',
                    fontSize: '0.75rem',
                    fontWeight: 'bold',
                    zIndex: 1
                  }}>
                    ðŸ¤– ML Pick
                  </div>
                  
                  {product.image && (
                    <img 
                      src={product.image} 
                      alt={product.name}
                      style={{
                        width: '100%',
                        height: '200px',
                        objectFit: 'cover',
                        borderRadius: '8px',
                        marginBottom: '10px'
                      }}
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  )}
                  <h3>{product.name}</h3>
                  <p>{product.description}</p>
                  
                  {product.averageRating > 0 && (
                    <div style={{ marginBottom: '10px' }}>
                      {renderStars(Math.round(product.averageRating))}
                      <p style={{ fontSize: '0.9rem', color: '#666', margin: '5px 0' }}>
                        {product.averageRating} ({product.totalRatings} reviews)
                      </p>
                    </div>
                  )}
                  
                  <p className="product-price">â‚¹{product.price}</p>
                  <p><strong>Group:</strong> {product.groupName}</p>
                  <p><strong>Ward:</strong> {product.wardNo}</p>
                  <p><strong>Stock:</strong> {product.stock}</p>
                  
                  <div style={{ display: 'flex', gap: '5px', marginTop: '10px' }}>
                    <button 
                      className="btn btn-small" 
                      onClick={(e) => { e.stopPropagation(); addToCart(product); }}
                      disabled={product.stock === 0}
                      style={{ flex: 1 }}
                    >
                      {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                    </button>
                    
                    <button 
                      className="btn btn-small btn-secondary"
                      onClick={(e) => { e.stopPropagation(); openRatingModal(product); }}
                      style={{ flex: 1 }}
                    >
                      â­ Rate
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TRENDING PRODUCTS SECTION - NEW! */}
        {trendingProducts.length > 0 && (
          <div className="products-section" style={{ 
            background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            padding: '30px',
            borderRadius: '15px',
            marginBottom: '30px',
            color: 'white'
          }}>
            <div style={{ marginBottom: '20px' }}>
              <h2 style={{ color: 'white', margin: '0 0 10px 0' }}>
                ðŸ”¥ Trending Now
              </h2>
              <p style={{ margin: 0, opacity: 0.9 }}>
                Most popular products in your community
              </p>
            </div>
            
            <div className="product-grid">
              {trendingProducts.map(product => (
                <div key={product._id} className="product-card" onClick={() => product.stock === 0 ? null : addToCart(product)} style={{ position: 'relative', border: '2px solid rgba(255,255,255,0.3)', cursor: product.stock === 0 ? 'not-allowed' : 'pointer' }} title={product.stock === 0 ? 'Out of Stock' : 'Click to add to cart' }>
                  <div style={{
                    position: 'absolute',
                    top: '10px',
                    right: '10px',
                    background: 'rgba(255,255,255,0.9)',
                    color: '#f5576c',
                    padding: '5px 10px',
                    borderRadius: '15px',
                    fontSize: '0.75rem',
                    fontWeight: 'bold',
                    zIndex: 1
                  }}>
                    ðŸ”¥ Trending
                  </div>
                  
                  {product.image && (
                    <img 
                      src={product.image} 
                      alt={product.name}
                      style={{
                        width: '100%',
                        height: '200px',
                        objectFit: 'cover',
                        borderRadius: '8px',
                        marginBottom: '10px'
                      }}
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  )}
                  <h3>{product.name}</h3>
                  <p>{product.description}</p>
                  
                  {product.averageRating > 0 && (
                    <div style={{ marginBottom: '10px' }}>
                      {renderStars(Math.round(product.averageRating))}
                      <p style={{ fontSize: '0.9rem', color: '#666', margin: '5px 0' }}>
                        {product.averageRating} ({product.totalRatings} reviews)
                      </p>
                    </div>
                  )}
                  
                  <p className="product-price">â‚¹{product.price}</p>
                  <p><strong>Group:</strong> {product.groupName}</p>
                  <p><strong>Ward:</strong> {product.wardNo}</p>
                  <p><strong>Stock:</strong> {product.stock}</p>
                  
                  <div style={{ display: 'flex', gap: '5px', marginTop: '10px' }}>
                    <button 
                      className="btn btn-small" 
                      onClick={(e) => { e.stopPropagation(); addToCart(product); }}
                      disabled={product.stock === 0}
                      style={{ flex: 1 }}
                    >
                      {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                    </button>
                    
                    <button 
                      className="btn btn-small btn-secondary"
                      onClick={(e) => { e.stopPropagation(); openRatingModal(product); }}
                      style={{ flex: 1 }}
                    >
                      â­ Rate
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ALL PRODUCTS SECTION */}
        <div className="products-section">
          <div className="products-header">
            <h2>All Available Products</h2>
            <button className="btn" onClick={fetchProducts}>Refresh</button>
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
            {products.map(product => (
              <div key={product._id} className="product-card">
                {product.image && (
                  <img 
                    src={product.image} 
                    alt={product.name}
                    style={{
                      width: '100%',
                      height: '200px',
                      objectFit: 'cover',
                      borderRadius: '8px',
                      marginBottom: '10px'
                    }}
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                )}
                <h3>{product.name}</h3>
                <p>{product.description}</p>
                
                {product.averageRating > 0 && (
                  <div style={{ marginBottom: '10px' }}>
                    {renderStars(Math.round(product.averageRating))}
                    <p style={{ fontSize: '0.9rem', color: '#666', margin: '5px 0' }}>
                      {product.averageRating} ({product.totalRatings} {product.totalRatings === 1 ? 'review' : 'reviews'})
                    </p>
                  </div>
                )}
                
                <p className="product-price">â‚¹{product.price}</p>
                <p><strong>Group:</strong> {product.groupName}</p>
                <p><strong>Ward:</strong> {product.wardNo}</p>
                <p><strong>Stock:</strong> {product.stock}</p>
                
                <div style={{ display: 'flex', gap: '5px', marginTop: '10px' }}>
                  <button 
                    className="btn btn-small" 
                    onClick={(e) => { e.stopPropagation(); addToCart(product); }}
                    disabled={product.stock === 0}
                    style={{ flex: 1 }}
                  >
                    {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                  </button>
                  
                  <button 
                    className="btn btn-small btn-secondary"
                    onClick={(e) => { e.stopPropagation(); openRatingModal(product); }}
                    style={{ flex: 1 }}
                  >
                    â­ Rate
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Keep all your existing modals and orders section below... */}
        {/* Cart Modal, Payment Modal, Rating Modal, Message Modal, Orders Section */}
        {/* (I'll continue in next message due to length) */}

        {/* Cart Modal */}
        {showCart && (
          <div className="modal-overlay" onClick={() => setShowCart(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <h2>Your Cart</h2>
              {cart.length === 0 ? (
                <p>Cart is empty</p>
              ) : (
                <>
                  {cart.map(item => (
                    <div key={item.productId} style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center',
                      padding: '10px', 
                      borderBottom: '1px solid #ddd' 
                    }}>
                      <div style={{ flex: 1 }}>
                        <strong>{item.productName}</strong>
                        <p>â‚¹{item.price} each</p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <button 
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                          style={{ padding: '5px 10px', cursor: 'pointer' }}
                        >
                          -
                        </button>
                        <span>{item.quantity}</span>
                        <button 
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                          style={{ padding: '5px 10px', cursor: 'pointer' }}
                        >
                          +
                        </button>
                        <strong style={{ marginLeft: '10px' }}>â‚¹{item.price * item.quantity}</strong>
                        <button 
                          className="btn-danger btn-small" 
                          onClick={() => removeFromCart(item.productId)}
                          style={{ marginLeft: '10px' }}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                  <div style={{ marginTop: '20px', fontSize: '1.2rem' }}>
                    <strong>Total: â‚¹{cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)}</strong>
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
                      ðŸ“ Get Current Location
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
                    <button className="btn" onClick={proceedToPayment}>
                      Proceed to Payment
                    </button>
                    <button className="btn btn-secondary" onClick={() => setShowCart(false)}>
                      Close
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Payment Modal */}
        {showPayment && (
          <div className="modal-overlay" onClick={() => setShowPayment(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <h2>Select Payment Method</h2>
              
              <div style={{ marginTop: '20px' }}>
                <div 
                  style={{ 
                    border: paymentMethod === 'Cash on Delivery' ? '2px solid #667eea' : '1px solid #ddd',
                    padding: '15px',
                    borderRadius: '8px',
                    marginBottom: '15px',
                    cursor: 'pointer',
                    background: paymentMethod === 'Cash on Delivery' ? '#f0f4ff' : 'white'
                  }}
                  onClick={() => setPaymentMethod('Cash on Delivery')}
                >
                  <h3>ðŸ’µ Cash on Delivery</h3>
                  <p>Pay when your order is delivered</p>
                  <p style={{ fontSize: '0.85rem', color: '#666' }}>Payment status will show as "Pending" until delivery</p>
                </div>

                <div 
                  style={{ 
                    border: paymentMethod === 'UPI' ? '2px solid #667eea' : '1px solid #ddd',
                    padding: '15px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    background: paymentMethod === 'UPI' ? '#f0f4ff' : 'white'
                  }}
                  onClick={() => setPaymentMethod('UPI')}
                >
                  <h3>ðŸ“± UPI Payment</h3>
                  <p>Pay now using UPI</p>
                  <p style={{ fontSize: '0.85rem', color: '#666' }}>Payment status will show as "Paid" immediately</p>
                </div>
              </div>

              {paymentMethod === 'UPI' && (
  <div style={{ marginTop: '20px' }}>
    <h3>Scan QR Code to Pay</h3>
    <p style={{ fontSize: '0.9rem', color: '#666', marginBottom: '20px' }}>
      {cart.length > 0 && (() => {
        // Get unique groups from cart
        const groups = {};
        cart.forEach(item => {
          const product = products.find(p => p._id === item.productId);
          if (product && !groups[product.groupId]) {
            groups[product.groupId] = {
              name: product.groupName,
              upiId: groupUpiMap[product.groupId] || product.groupUpiId || 'kudumbasree@upi'
            };
          }
        });
        const groupCount = Object.keys(groups).length;
        return groupCount > 1 
          ? `Your order has products from ${groupCount} groups. Pay each group separately.`
          : `Pay to ${Object.values(groups)[0]?.name}`;
      })()}
    </p>

    {/* Show QR code for each group */}
    {cart.length > 0 && (() => {
      const groupedCart = {};
      
      // Group cart items by group
      cart.forEach(item => {
        const product = products.find(p => p._id === item.productId);
        if (product) {
          if (!groupedCart[product.groupId]) {
            groupedCart[product.groupId] = {
              groupName: product.groupName,
              upiId: groupUpiMap[product.groupId] || product.groupUpiId || 'kudumbasree@upi',
              items: [],
              total: 0
            };
          }
          groupedCart[product.groupId].items.push({
            name: item.productName,
            quantity: item.quantity,
            price: item.price
          });
          groupedCart[product.groupId].total += item.price * item.quantity;
        }
      });

      return Object.values(groupedCart).map((group, index) => (
        <div key={index} style={{ 
          padding: '20px', 
          background: 'white', 
          border: '2px solid #667eea',
          borderRadius: '10px',
          margin: '15px 0',
          textAlign: 'center'
        }}>
          <h4 style={{ color: '#667eea', marginBottom: '10px' }}>
            {group.groupName}
          </h4>
          
          {/* Products from this group */}
          <div style={{ 
            background: '#f8f9fa', 
            padding: '10px', 
            borderRadius: '5px',
            marginBottom: '15px',
            textAlign: 'left'
          }}>
            {group.items.map((item, idx) => (
              <p key={idx} style={{ margin: '5px 0', fontSize: '0.9rem' }}>
                â€¢ {item.name} x {item.quantity} = â‚¹{item.price * item.quantity}
              </p>
            ))}
            <p style={{ 
              marginTop: '10px', 
              paddingTop: '10px', 
              borderTop: '1px solid #ddd',
              fontWeight: 'bold',
              fontSize: '1.1rem',
              color: '#667eea'
            }}>
              Subtotal: â‚¹{group.total}
            </p>
          </div>

          {/* QR Code */}
          <img 
            src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=upi://pay?pa=${group.upiId}&pn=${group.groupName}&am=${group.total}`}
            alt={`QR Code for ${group.groupName}`}
            style={{ width: '200px', height: '200px', marginBottom: '10px' }}
          />
          <p style={{ fontSize: '0.9rem', color: '#666' }}>
            UPI ID: <strong>{group.upiId}</strong>
          </p>
          <p style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#667eea' }}>
            Pay: â‚¹{group.total}
          </p>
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
      <p style={{ fontSize: '0.85rem', color: '#666', marginTop: '5px' }}>
        After scanning and paying, check your UPI app for the 12-digit transaction ID
      </p>
    </div>
  </div>
)}

              <div style={{ marginTop: '20px', padding: '15px', background: '#f0f4ff', borderRadius: '8px' }}>
                <h3>Order Summary</h3>
                <p><strong>Total Items:</strong> {cart.reduce((sum, item) => sum + item.quantity, 0)}</p>
                <p><strong>Total Amount:</strong> â‚¹{cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)}</p>
                <p><strong>Payment Method:</strong> {paymentMethod || 'Not selected'}</p>
                {paymentMethod && (
                  <p><strong>Payment Status After Order:</strong> {paymentMethod === 'UPI' ? 'Paid âœ“' : 'Pending (Pay on Delivery)'}</p>
                )}
              </div>

              <div className="modal-actions">
                <button 
                  className="btn" 
                  onClick={placeOrder}
                  disabled={!paymentMethod}
                >
                  Confirm Order
                </button>
                <button className="btn btn-secondary" onClick={() => {
                  setShowPayment(false);
                  setShowCart(true);
                }}>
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
                <p style={{ marginBottom: '10px', fontSize: '0.9rem', color: '#666' }}>
                  Click on stars to rate
                </p>
                {renderStars(userRating, true, setUserRating)}
                {userRating > 0 && (
                  <p style={{ marginTop: '10px', color: '#667eea', fontWeight: 'bold' }}>
                    {userRating === 1 && 'Poor'}
                    {userRating === 2 && 'Below Average'}
                    {userRating === 3 && 'Average'}
                    {userRating === 4 && 'Good'}
                    {userRating === 5 && 'Excellent'}
                  </p>
                )}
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

              {selectedProduct.ratings && selectedProduct.ratings.length > 0 && (
                <div style={{ 
                  marginTop: '20px', 
                  maxHeight: '200px', 
                  overflowY: 'auto',
                  background: '#f8f9fa',
                  padding: '10px',
                  borderRadius: '5px'
                }}>
                  <h4 style={{ marginBottom: '10px' }}>Other Reviews:</h4>
                  {selectedProduct.ratings.map((rating, index) => (
                    <div key={index} style={{ 
                      marginBottom: '10px', 
                      padding: '10px',
                      background: 'white',
                      borderRadius: '5px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>{rating.userName}</strong>
                        {renderStars(rating.rating)}
                      </div>
                      {rating.review && (
                        <p style={{ marginTop: '5px', fontSize: '0.9rem', color: '#666' }}>
                          {rating.review}
                        </p>
                      )}
                      <p style={{ fontSize: '0.75rem', color: '#999', marginTop: '5px' }}>
                        {new Date(rating.date).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="modal-actions">
                <button className="btn" onClick={submitRating}>
                  Submit Rating
                </button>
                <button className="btn btn-secondary" onClick={() => setShowRatingModal(false)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* User Message Modal */}
        {showMessageModal && selectedOrder && (
          <div className="modal-overlay" onClick={() => setShowMessageModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <h2>
                {selectedOrder.status === 'Delivered' && !selectedOrder.deliveryConfirmedByUser 
                  ? 'Confirm Delivery' 
                  : 'Send Message'}
              </h2>
              <p><strong>Order ID:</strong> #{selectedOrder._id.substring(0, 8)}</p>
              
              <div className="form-group">
                <label>Your Message</label>
                <textarea
                  value={userMessage}
                  onChange={(e) => setUserMessage(e.target.value)}
                  rows={4}
                  placeholder={
                    selectedOrder.status === 'Delivered' && !selectedOrder.deliveryConfirmedByUser
                      ? "E.g., Product received in good condition. Thank you!"
                      : "E.g., When will my order be delivered? / Need to change address, etc."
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
                    ? 'âœ“ Confirm Delivery'
                    : 'Send Message'}
                </button>
                <button className="btn btn-secondary" onClick={() => setShowMessageModal(false)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Orders Section */}
        <div className="orders-section">
          <h2>My Orders</h2>
          {orders.length === 0 ? (
            <p>No orders yet</p>
          ) : (
            orders.map(order => (
              <div key={order._id} className="order-card">
                <div className="order-header">
                  <div>
                    <strong>Order #{order._id.substring(0, 8)}</strong>
                    <p>Date: {new Date(order.orderDate).toLocaleDateString()}</p>
                  </div>
                  <span className={getStatusClass(order.status)}>{order.status}</span>
                </div>
                
                <p><strong>Total Amount:</strong> â‚¹{order.totalAmount}</p>
                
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
                      ðŸ“ View on Map
                    </a>
                  </p>
                )}
                
                <div className="order-products">
                  <strong>Products:</strong>
                  {order.products.map((item, index) => (
                    <div key={index} className="order-product-item">
                      {item.productName} - Qty: {item.quantity} - â‚¹{item.price} each - From: {item.groupName}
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
                    <strong>Communication:</strong>
                    {order.messages.map((msg, index) => (
                      <div key={index} style={{ 
                        margin: '10px 0', 
                        padding: '8px',
                        background: 'white',
                        borderLeft: `3px solid ${
                          msg.sender === 'User' ? '#667eea' : 
                          msg.sender === 'Group' ? '#28a745' : '#ffc107'
                        }`
                      }}>
                        <p style={{ margin: '0', fontSize: '0.85rem', color: '#666' }}>
                          <strong>{msg.sender}</strong> - {new Date(msg.timestamp).toLocaleString()}
                        </p>
                        <p style={{ margin: '5px 0 0 0' }}>{msg.message}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Action Buttons */}
<div style={{ marginTop: '15px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
  {/* Cancel Order Button - Only show if Pending or Confirmed */}
  {(order.status === 'Pending' || order.status === 'Confirmed') && (
    <button 
      className="btn btn-small btn-danger"
      onClick={() => cancelOrder(order._id)}
    >
      âœ• Cancel Order
    </button>
  )}

  {order.status === 'Delivered' && !order.deliveryConfirmedByUser && (
    <button 
      className="btn btn-small"
      style={{ background: '#28a745' }}
      onClick={() => confirmDelivery(order._id)}
    >
      âœ“ Confirm Delivery Received
    </button>
  )}
  
  {order.deliveryConfirmedByUser && (
    <span style={{ 
      padding: '8px 12px',
      background: '#28a745',
      color: 'white',
      borderRadius: '5px',
      fontSize: '0.9rem'
    }}>
      âœ“ Delivery Confirmed
    </span>
  )}

  {order.status === 'Cancelled' && (
    <span style={{ 
      padding: '8px 12px',
      background: '#dc3545',
      color: 'white',
      borderRadius: '5px',
      fontSize: '0.9rem'
    }}>
      âœ• Order Cancelled
    </span>
  )}
  
  {order.status !== 'Cancelled' && (
    <button 
      className="btn btn-small btn-secondary"
      onClick={() => sendMessageToAdmin(order._id)}
    >
      ðŸ’¬ Send Message
    </button>
  )}
</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;





