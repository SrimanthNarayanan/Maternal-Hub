import { Link } from "react-router-dom";
import "../components_css/Header.css";

export default function Header() {
  return (
    <header className="app-header">
      <div className="header-left">
        <div className="logo-circle">🏥</div>
        <div className="app-title">
          <div className="title-main">Hospital Hub</div>
          <div className="title-sub">Maternal & Child Care Dashboard</div>
        </div>
      </div>

      <div className="header-right">
        <Link to="/" className="user-info">Home</Link>
        <Link to="/patients" className="user-info">Patients</Link>
        <Link to="/ongoing-patients" className="user-info">On-going Patients</Link>
        <div className="user-info">AI Chatbot</div>
      </div>
    </header>
  );
}
