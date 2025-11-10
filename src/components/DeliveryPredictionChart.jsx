import React, { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, CartesianGrid
} from "recharts";
import "../components_css/DeliveryPredictionChart.css";

const DeliveryPredictionChart = ({ visits = [], patient = {} }) => {
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!visits.length) return;
    
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("http://localhost:5000/api/ai/pregnancy-outcome", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visits, patient }),
        });
        
        if (!res.ok) {
          throw new Error(`Server error: ${res.status}`);
        }
        
        const data = await res.json();
        if (data.success) {
          setPrediction(data);
        } else {
          throw new Error(data.error || "Failed to get prediction");
        }
      } catch (err) {
        console.error("Prediction Error:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [visits, patient]);

  // Loading state
  if (loading) {
    return (
      <div className="prediction-container">
        <h3>🤖 Delivery Outcome Prediction</h3>
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Analyzing patient trends and generating predictions...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="prediction-container">
        <h3>🤖 Delivery Outcome Prediction</h3>
        <div className="error-state">
          <p>❌ Unable to generate predictions: {error}</p>
          <button 
            className="retry-button"
            onClick={() => window.location.reload()}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // No prediction data
  if (!prediction) {
    return (
      <div className="prediction-container">
        <h3>🤖 Delivery Outcome Prediction</h3>
        <div className="empty-state">
          <p>No prediction data available. Ensure patient has sufficient visit history.</p>
        </div>
      </div>
    );
  }

  // Process data for charts
  const deliveryData = prediction.deliveryType ? 
    Object.entries(prediction.deliveryType).map(([type, val]) => ({
      name: type.replace(/([A-Z])/g, ' $1').trim(),
      probability: Math.round((val || 0) * 100),
    })) : [];

  const modeData = prediction.deliveryMode ?
    Object.entries(prediction.deliveryMode).map(([type, val]) => ({
      name: type.replace(/([A-Z])/g, ' $1').trim(),
      probability: Math.round((val || 0) * 100),
    })) : [];

  // Prepare actual data from visits
  const actualData = visits
    .filter(v => v.GESTATIONAL_AGE_WEEKS)
    .map(v => ({
      week: v.GESTATIONAL_AGE_WEEKS,
      weight: v.MATERNAL_WEIGHT,
      fundal: v.FUNDAL_HEIGHT,
      hb: v.HEMOGLOBIN_LEVEL,
      systolic: v.SYSTOLIC_BP,
      diastolic: v.DIASTOLIC_BP,
      fetal_hr: v.FETAL_HEART_RATE,
    }))
    .sort((a, b) => a.week - b.week);

  const pred = prediction.progression || {};
  
  // Determine color based on risk
  const getRiskColor = () => {
    if (!prediction.deliveryType) return "#22c55e";
    
    if (prediction.deliveryType.MortalityRisk > 0.3) return "#ef4444";
    if (prediction.deliveryType.Premature > 0.3) return "#facc15";
    return "#22c55e";
  };

  const riskColor = getRiskColor();

  // Chart configuration for predictive metrics
  const metricConfigs = [
    { key: "weight", label: "Maternal Weight", unit: "kg" },
    { key: "fundal", label: "Fundal Height", unit: "cm" },
    { key: "hb", label: "Hemoglobin", unit: "g/dL" },
    { key: "systolic", label: "Systolic BP", unit: "mmHg" },
    { key: "diastolic", label: "Diastolic BP", unit: "mmHg" },
    { key: "fetal_hr", label: "Fetal Heart Rate", unit: "bpm" }
  ];

  return (
    <div className="prediction-container">
      <h3>🤖 Delivery Outcome Prediction</h3>
      
      {/* Summary */}
      {prediction.summary && (
        <div className="prediction-summary">
          <p>{prediction.summary}</p>
        </div>
      )}

      {/* Risk Indicator */}
      <div className="risk-indicator" style={{ borderLeftColor: riskColor }}>
        <strong>Risk Level: </strong>
        {riskColor === "#ef4444" ? "High" : riskColor === "#facc15" ? "Medium" : "Low"}
      </div>

      {/* Probabilities Charts */}
      <div className="charts-row">
        <div className="chart-box">
          <h4>Delivery Type Probability</h4>
          {deliveryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={deliveryData} margin={{ top: 20, right: 30, left: 20, bottom: 40 }}>
                <XAxis 
                  dataKey="name" 
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  tick={{ fontSize: 12 }}
                />
                <YAxis 
                  domain={[0, 100]}
                  tick={{ fontSize: 12 }}
                  label={{ 
                    value: 'Probability (%)', 
                    angle: -90, 
                    position: 'insideLeft',
                    style: { textAnchor: 'middle' }
                  }}
                />
                <Tooltip 
                  formatter={(value) => [`${value}%`, 'Probability']}
                  labelFormatter={(label) => `Type: ${label}`}
                />
                <Bar dataKey="probability" fill={riskColor} name="Probability" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="no-data">No delivery type data available</div>
          )}
        </div>

        <div className="chart-box">
          <h4>Delivery Mode Probability</h4>
          {modeData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={modeData} margin={{ top: 20, right: 30, left: 20, bottom: 40 }}>
                <XAxis 
                  dataKey="name" 
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  tick={{ fontSize: 12 }}
                />
                <YAxis 
                  domain={[0, 100]}
                  tick={{ fontSize: 12 }}
                  label={{ 
                    value: 'Probability (%)', 
                    angle: -90, 
                    position: 'insideLeft',
                    style: { textAnchor: 'middle' }
                  }}
                />
                <Tooltip 
                  formatter={(value) => [`${value}%`, 'Probability']}
                  labelFormatter={(label) => `Mode: ${label}`}
                />
                <Bar dataKey="probability" fill="#3b82f6" name="Probability" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="no-data">No delivery mode data available</div>
          )}
        </div>
      </div>

      {/* Predictive Line Charts */}
      <div className="prediction-grid">
        {metricConfigs.map(({ key, label, unit }) => {
          const hasActualData = actualData.some(item => item[key] != null);
          const hasPredictedData = pred[key] && pred[key].length > 0;

          return (
            <div className="chart-box" key={key}>
              <h4>{label}</h4>
              {hasActualData || hasPredictedData ? (
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart margin={{ top: 20, right: 30, left: 20, bottom: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="week" 
                      label={{ 
                        value: 'Gestational Age (weeks)', 
                        position: 'insideBottom',
                        offset: -5 
                      }}
                    />
                    <YAxis 
                      label={{ 
                        value: unit, 
                        angle: -90, 
                        position: 'insideLeft',
                        style: { textAnchor: 'middle' }
                      }}
                    />
                    <Tooltip 
                      formatter={(value, name) => [
                        `${value} ${unit}`,
                        name
                      ]}
                      labelFormatter={(week) => `Week ${week}`}
                    />
                    <Legend />
                    
                    {/* Actual Data Line */}
                    {hasActualData && (
                      <Line 
                        type="monotone" 
                        dataKey={key} 
                        data={actualData} 
                        stroke="#4f46e5" 
                        name="Actual" 
                        strokeWidth={2}
                        dot={{ r: 4 }}
                        activeDot={{ r: 6 }}
                      />
                    )}
                    
                    {/* Predicted Data Line */}
                    {hasPredictedData && (
                      <Line
                        type="monotone"
                        dataKey="value"
                        data={pred[key]}
                        stroke={riskColor}
                        strokeDasharray="5 5"
                        name="Predicted"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="no-data">No data available for {label.toLowerCase()}</div>
              )}
            </div>
          );
        })}
      </div>

      {/* Additional Prediction Details */}
      {prediction.estimatedDelivery && (
        <div className="prediction-details">
          <h4>Additional Predictions</h4>
          <p><strong>Estimated Delivery:</strong> {prediction.estimatedDelivery}</p>
          {prediction.confidence && (
            <p><strong>Model Confidence:</strong> {Math.round(prediction.confidence * 100)}%</p>
          )}
        </div>
      )}
    </div>
  );
};

export default DeliveryPredictionChart;