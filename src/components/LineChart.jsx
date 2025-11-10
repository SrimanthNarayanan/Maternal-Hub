import React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

const CustomLineChart = ({
  title,
  data = [],
  xField,
  yField,
  yFields,
  unit = "",
  xAxisLabel = "",
  predicted = [] // Add predicted data prop
}) => {
  // Support multiple Y fields
  const lines = yFields || [yField];

  // Format data
  const chartData = data?.map((visit) => {
    const formatted = { ...visit };

    // Format X-axis (if date)
    if (xField === "VISIT_DATE" && visit[xField]) {
      formatted[xField] = new Date(visit[xField]).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    }

      lines.forEach((f) => {
    if (formatted[f] && !isNaN(formatted[f])) {
      formatted[f] = Number(parseFloat(formatted[f]).toFixed(2));
    } else if (typeof formatted[f] === 'string' && formatted[f].includes("/")) {
      // For blood pressure, keep as string but ensure numbers are clean
      const parts = formatted[f].split("/").map(part => {
        const num = parseInt(part);
        return isNaN(num) ? part : num.toString();
      });
      formatted[f] = parts.join("/");
    } else {
      formatted[f] = 0;
    }
  });

  return formatted;
}) || [];

  // Combine actual and predicted data for display
  const combinedData = [...chartData];
  
  // Add predicted data points if they don't overlap with actual data
  predicted?.forEach(predPoint => {
    if (!combinedData.find(item => item[xField] === predPoint.week)) {
      combinedData.push({
        [xField]: predPoint.week,
        [`predicted_${yField}`]: predPoint.value
      });
    }
  });

  // Sort by xField (gestational age or date)
  combinedData.sort((a, b) => {
    if (xField === "VISIT_DATE") {
      return new Date(a[xField]) - new Date(b[xField]);
    }
    return (a[xField] || 0) - (b[xField] || 0);
  });

  const colors = ["#8884d8", "#82ca9d", "#ffc658", "#ff7300", "#ff4d4f"];

  return (
    <div className="chart-card">
      <h4 className="chart-title">{title}</h4>
      {combinedData.length > 0 ? (
        <ResponsiveContainer width="100%" height={320}>
          <LineChart 
            data={combinedData}
            margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey={xField} 
              tick={{ fontSize: 12 }}
              label={
                xAxisLabel
                  ? {
                      value: xAxisLabel,
                      position: "insideBottom",
                      offset: -5,
                      style: { 
                        textAnchor: "middle",
                        fontSize: 12,
                        fontWeight: 500
                      },
                    }
                  : null
              }
            />
            <YAxis
              tick={{ fontSize: 12 }}
              label={
                unit
                  ? {
                      value: `Value (${unit})`,
                      angle: -90,
                      position: "insideLeft",
                      offset: 10,
                      style: { 
                        textAnchor: "middle",
                        fontSize: 12,
                        fontWeight: 500
                      },
                    }
                  : null
              }
            />
            <Tooltip
              formatter={(value, name) => {
                const displayName = name.replace('predicted_', '').replaceAll("_", " ");
                return [`${value}${unit ? " " + unit : ""}`, displayName];
              }}
              labelFormatter={(label) =>
                xField === "VISIT_DATE"
                  ? `Visit: ${label}`
                  : `Week: ${label}`
              }
            />
            <Legend 
              verticalAlign="top"
              height={36}
              wrapperStyle={{ 
                paddingBottom: 10 
              }}
            />
            
            {/* Actual Data Lines */}
            {lines.map((field, index) => (
              <Line
                key={field}
                type="monotone"
                dataKey={field}
                stroke={colors[index % colors.length]}
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
                name={field.replace(/_/g, " ")}
              />
            ))}
            
            {/* Predicted Data Line */}
            {predicted && predicted.length > 0 && (
              <Line
                type="monotone"
                dataKey={`predicted_${yField}`}
                stroke="#f59e0b"
                strokeDasharray="5 5"
                name="Predicted"
                strokeWidth={2}
                dot={{ r: 3 }}
                connectNulls
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      ) : (
        <p style={{ textAlign: "center", color: "#666", marginTop: "40px" }}>
          No data available for this chart.
        </p>
      )}
    </div>
  );
};

export default CustomLineChart;