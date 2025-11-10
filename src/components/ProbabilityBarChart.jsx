import React from "react";
import "../components_css/ProbabilityBarChart.css";

const ProbabilityBarChart = ({ title, data = {}, color = "#3b82f6" }) => {
  if (!data || Object.keys(data).length === 0) return null;

  return (
    <div className="probability-card">
      <h4 className="prob-card-title">{title}</h4>
      <div className="prob-bar-wrapper">
        {Object.entries(data).map(([key, value]) => {
          // Cap value between 0 and 1
          const safeValue = Math.min(Math.max(value, 0), 1);
          const widthPercent = safeValue * 100;

          return (
            <div className="prob-bar-row" key={key}>
              <div className="prob-bar-label">
                {key.replace(/([A-Z])/g, " $1").trim()}
              </div>
              <div className="prob-bar-track">
                <div
                  className="prob-bar-fill"
                  style={{
                    "--bar-width": `${widthPercent}%`,
                    width: `${widthPercent}%`,
                    background: `linear-gradient(90deg, ${color}, ${color}cc)`,
                  }}
                >
                  <span className="prob-bar-percent">
                    {Math.round(widthPercent)}%
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ProbabilityBarChart;
