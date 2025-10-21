import React from 'react';
import { Link } from 'react-router-dom';
import KudumbasreeLogo from '../assets/logo.jpeg';

const Home = () => {
  return (
    <>
      {/* Hero section for a polished landing look */}
      <section className="hero">
        <div className="hero-inner">
          <div>
            <h1 className="brand-headline">Kudumbasree Connect</h1>
            <p>
              Discover, support, and shop from local Kudumbasree units across your
              panchayath — all in one trusted marketplace.
            </p>
            <div className="hero-cta">
              <Link to="/login" className="btn">Get Started</Link>
              <Link to="/about" className="btn btn-secondary">Learn More</Link>
            </div>
          </div>
          <div className="hero-illustration">
            <img src={KudumbasreeLogo} alt="Kudumbasree" />
          </div>
        </div>
      </section>

      {/* Features section */}
      <div className="home">
        <div className="container">
          <h1>Welcome to Kudumbasree Connect</h1>
          <p>Connecting Communities with Local Products at Panchayath Level</p>

          <div className="home-features">
            <div className="feature-card">
              <h3>🛍️ Browse Products</h3>
              <p>Explore products from various Kudumbasree units in your panchayath</p>
            </div>

            <div className="feature-card">
              <h3>📍 Ward-wise Selection</h3>
              <p>Filter products by ward number and select from nearby units</p>
            </div>

            <div className="feature-card">
              <h3>📦 Track Orders</h3>
              <p>Monitor your order status in real-time from placement to delivery</p>
            </div>

            <div className="feature-card">
              <h3>👥 Group Management</h3>
              <p>Kudumbasree groups can manage their products efficiently</p>
            </div>

            <div className="feature-card">
              <h3>🔐 Secure Platform</h3>
              <p>Separate login portals for users, groups, and administrators</p>
            </div>

            <div className="feature-card">
              <h3>⚡ Easy to Use</h3>
              <p>Simple and intuitive interface for everyone</p>
            </div>
          </div>

          <div className="hero-cta" style={{ marginTop: '3rem', justifyContent: 'center' }}>
            <Link to="/login" className="btn">Get Started</Link>
          </div>
        </div>
      </div>

      {/* Section divider */}
      <div className="section-divider"></div>

      {/* Contact section at end of Home */}
      <section className="contact-section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Contact</h2>
            <p className="section-subtitle">Reach your Panchayath administrator</p>
          </div>
          <div className="contact-grid">
            <div className="contact-card">
              <h3>🏛️ Panchayath</h3>
              <p className="contact-value">[Your Panchayath Name]</p>
            </div>
            <div className="contact-card">
              <h3>👤 Admin</h3>
              <p className="contact-value">[Admin Name]</p>
            </div>
            <div className="contact-card">
              <h3>✉️ Email</h3>
              <a className="contact-link" href="mailto:admin@example.com">admin@example.com</a>
            </div>
            <div className="contact-card">
              <h3>📞 Phone</h3>
              <a className="contact-link" href="tel:+910000000000">+91 00000 00000</a>
            </div>
            <div className="contact-card">
              <h3>📍 Location</h3>
              <a className="contact-link" href="https://maps.google.com/?q=Your+Panchayath" target="_blank" rel="noreferrer">View on Google Maps</a>
            </div>
          </div>
          <div className="contact-cta">
            <a href="mailto:admin@example.com" className="btn">Email Us</a>
          </div>
        </div>
      </section>
    </>
  );
};

export default Home;
