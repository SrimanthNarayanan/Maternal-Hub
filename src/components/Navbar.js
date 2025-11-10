import React from "react";
import "../components_css/Navbar.css";

const Navbar = () => {
  return (
    <nav className="navbar">
      <div className="navbar-logo">🏥 Hospital Hub</div>
      <ul className="navbar-links">
        <li>Dashboard</li>
        <li>Reports</li>
        <li>Analytics</li>
        <li>Profile</li>
      </ul>
    </nav>
  );
};

export default Navbar;
