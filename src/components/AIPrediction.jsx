import React, { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "../components_css/AIPrediction.css";

const AIPrediction = ({ visits = [], deliveries = [], babies = [], patient = {} }) => {
  const [insight, setInsight] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!patient?.PATIENT_ID || (!visits.length && !deliveries.length)) return;

    const fetchInsight = async () => {
      setLoading(true);
      setError(null);
      setInsight("");

      try {
        const isDelivered =
          deliveries?.length > 0 && deliveries[deliveries.length - 1]?.DELIVERY_DATE;

        const payload = {
          visits,
          patient,
          deliveries,
          babies,
          analysisType: isDelivered ? "postDelivery" : "ongoing",
        };

        const response = await fetch("http://localhost:5000/api/ai/insight", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to fetch AI insight");
        }

        const data = await response.json();
        setInsight(data.insight?.trim() || "No insight generated.");
      } catch (err) {
        console.error("❌ AI Insight Error:", err);
        setError("Error generating insights. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchInsight();
  }, [visits, deliveries, babies, patient]);

  return (
    <div className="ai-insight-card">
      <h3 className="ai-title">🤖 AI Health Insights</h3>

      {loading && (
        <div className="ai-loading">
          <div className="spinner"></div>
          <p>Analyzing patient data and generating predictive insights...</p>
        </div>
      )}

      {!loading && error && <p className="ai-error">{error}</p>}

      {!loading && !error && (
        <div className="ai-output">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              p: ({ node, ...props }) => <p style={{ lineHeight: "1.6" }} {...props} />,
              strong: ({ node, ...props }) => (
                <strong style={{ color: "#111827" }} {...props} />
              ),
              li: ({ node, ...props }) => (
                <li style={{ marginBottom: "6px", color: "#374151" }} {...props} />
              ),
            }}
          >
            {insight || "No AI insight available for this patient."}
          </ReactMarkdown>
        </div>
      )}
    </div>
  );
};

export default AIPrediction;
