import React from "react";
import "../components_css/KPIBox.css";

const KPIBox = ({ title, value, unit, status = "neutral", small = false }) => (
  <div className={`kpi-box ${status} ${small ? 'small' : ''}`}>
    <div className="kpi-title">{title}</div>
    <div className="kpi-value">
      {value} {unit && <span className="kpi-unit">{unit}</span>}
    </div>
    {status !== 'neutral' && (
      <div className={`status-indicator ${status}`}></div>
    )}
  </div>
);

export default KPIBox;