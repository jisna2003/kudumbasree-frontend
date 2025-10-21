import React, { useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const UserRecommendations = () => {
  const { API_URL } = useContext(AuthContext);
  const { addToCart } = useCart();
  const [recommendedProducts, setRecommendedProducts] = useState([]);
  const [trendingProducts, setTrendingProducts] = useState([]);

  useEffect(() => {
    fetchRecommendations();
    fetchTrending();
  }, []);

  const fetchRecommendations = async () => {
    try {
      const response = await axios.get(`${API_URL}/recommendations/ml-personalized?limit=6`);
      setRecommendedProducts(response.data);
    } catch (err) {
      console.error('Error fetching recommendations:', err);
    }
  };

  const fetchTrending = async () => {
    try {
      const response = await axios.get(`${API_URL}/recommendations/trending?limit=6`);
      setTrendingProducts(response.data);
    } catch (err) {
      console.error('Error fetching trending:', err);
    }
  };

  const renderStars = (rating) => (
    <div style={{ display: 'flex', gap: '5px' }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} style={{ fontSize: '1.1rem', color: star <= rating ? '#ffc107' : '#ddd' }}>★</span>
      ))}
    </div>
  );

  return (
    <div className="section">
      <div className="section-header">
        <h2 className="section-title">Recommendations</h2>
        <p className="section-subtitle">ML-based personal picks and trending products</p>
      </div>

      {recommendedProducts.length > 0 && (
        <div className="products-section" style={{ borderColor: 'transparent' }}>
          <div className="section-header">
            <div>
              <h3 className="section-title">🎯 Recommended For You</h3>
              <p className="section-subtitle">Personalized picks based on your preferences</p>
            </div>
            <button className="btn btn-ghost" onClick={fetchRecommendations}>Refresh</button>
          </div>
          <div className="product-grid">
            {recommendedProducts.map((product) => (
              <div
                key={product._id}
                className="product-card"
                onClick={() => product.stock === 0 ? null : addToCart(product)}
                title={product.stock === 0 ? 'Out of Stock' : 'Click to add to cart'}
                style={{ cursor: product.stock === 0 ? 'not-allowed' : 'pointer' }}
              >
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
                    <p className="star-subtext">{product.averageRating} ({product.totalRatings} reviews)</p>
                  </div>
                )}
                <p className="product-price">₹{product.price}</p>
                <p><strong>Group:</strong> {product.groupName}</p>
                <div className="product-actions">
                  <button
                    className="btn btn-small"
                    disabled={product.stock === 0}
                    onClick={(e) => { e.stopPropagation(); addToCart(product); }}
                  >
                    {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {trendingProducts.length > 0 && (
        <div className="products-section" style={{ borderColor: 'transparent' }}>
          <div className="section-header">
            <div>
              <h3 className="section-title">🔥 Trending Now</h3>
              <p className="section-subtitle">Most popular products in your community</p>
            </div>
            <button className="btn btn-ghost" onClick={fetchTrending}>Refresh</button>
          </div>
          <div className="product-grid">
            {trendingProducts.map((product) => (
              <div
                key={product._id}
                className="product-card"
                onClick={() => product.stock === 0 ? null : addToCart(product)}
                title={product.stock === 0 ? 'Out of Stock' : 'Click to add to cart'}
                style={{ cursor: product.stock === 0 ? 'not-allowed' : 'pointer' }}
              >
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
                    <p className="star-subtext">{product.averageRating} ({product.totalRatings} reviews)</p>
                  </div>
                )}
                <p className="product-price">₹{product.price}</p>
                <p><strong>Group:</strong> {product.groupName}</p>
                <div className="product-actions">
                  <button
                    className="btn btn-small"
                    disabled={product.stock === 0}
                    onClick={(e) => { e.stopPropagation(); addToCart(product); }}
                  >
                    {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default UserRecommendations;
