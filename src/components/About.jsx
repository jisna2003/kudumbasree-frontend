import React from 'react';

const About = () => {
  return (
    <div className="container">
      <div className="about">
        <h1>About Kudumbasree Connect</h1>
        
        <p>
          Kudumbasree Connect is a comprehensive digital platform designed to bridge 
          the gap between Kudumbasree units and the local community at the panchayath level.
        </p>
        
        <h2>Our Mission</h2>
        <p>
          To empower Kudumbasree groups by providing them with a modern e-commerce platform 
          where they can showcase and sell their products directly to consumers in their locality.
        </p>
        
        <h2>Key Features</h2>
        <ul style={{ lineHeight: '2', marginLeft: '2rem' }}>
          <li>Ward-based product organization for easy local access</li>
          <li>Real-time order tracking for transparency</li>
          <li>Dedicated dashboards for users, groups, and administrators</li>
          <li>Product management tools for Kudumbasree units</li>
          <li>Centralized administrative control at panchayath level</li>
        </ul>
        
        <h2>Who Can Use?</h2>
        <p>
          <strong>Regular Users:</strong> Anyone can register to browse products from local 
          Kudumbasree units, place orders, and track deliveries.
        </p>
        <p>
          <strong>Kudumbasree Groups:</strong> Registered groups can add, update, and manage 
          their product listings, view orders, and update order status.
        </p>
        <p>
          <strong>Administrators:</strong> Panchayath officials can oversee all operations, 
          manage groups, monitor products, and access comprehensive analytics.
        </p>
        
        <h2>Technology</h2>
        <p>
          Built using the MERN stack (MongoDB, Express.js, React, Node.js) to ensure 
          a robust, scalable, and modern web application experience.
        </p>
      </div>
    </div>
  );
};

export default About;