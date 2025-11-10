import React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Line,
} from "recharts";

const CustomAreaChart = ({
  title,
  data = [],
  xField,
  yField,
  yFields,
  unit = "",
  xAxisLabel = "",
  predicted = [],
  referenceData = [],
}) => {
  const lines = yFields || [yField];
  
  // A consistent, sortable key to use for merging all data points.
  // We'll use a Unix timestamp (or the week string if not a date).
  const xFieldKey = xField;

  // --- 1. Normalize and Format Actual Data ---
  const chartDataMap = new Map();

  data?.forEach((visit) => {
    const formatted = { ...visit };
    let key;

    // Normalize date field for a consistent key and display format
    if (xField === "VISIT_DATE" && visit[xField]) {
      const date = new Date(visit[xField]);
      // Use Unix timestamp (milliseconds) for a reliable, sortable key
      key = date.getTime(); 
      // Set the display format on a separate field for XAxis tick
      formatted.DISPLAY_DATE = date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    } else {
      key = visit[xField];
      formatted.DISPLAY_DATE = visit[xField];
    }
    
    // Convert all Y-fields to numbers and fix precision
    lines.forEach((f) => {
      if (formatted[f] && !isNaN(formatted[f])) {
        formatted[f] = Number(parseFloat(formatted[f]).toFixed(2));
      } else {
          // Explicitly set null to allow 'connectNulls' or interpolation if needed
          formatted[f] = null; 
      }
    });

    chartDataMap.set(key, { ...formatted, [xFieldKey]: key });
  });

  // --- 2. Merge Predicted and Reference Data ---
  // The predicted and reference data must have a 'week' field that corresponds
  // to the numerical or string value of the xField in the actual data.
  
  predicted.forEach((item) => {
    const key = xField === "VISIT_DATE" ? new Date(item.week).getTime() : item.week;
    
    const existing = chartDataMap.get(key) || { [xFieldKey]: key };
    
    // Add display date if only a predicted point exists
    if (!existing.DISPLAY_DATE && xField === "VISIT_DATE") {
        existing.DISPLAY_DATE = new Date(item.week).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
        });
    } else if (!existing.DISPLAY_DATE) {
        existing.DISPLAY_DATE = item.week;
    }
    
    existing[`predicted_${yField}`] = Number(parseFloat(item.value).toFixed(2));
    
    chartDataMap.set(key, existing);
  });

  referenceData.forEach((item) => {
    const key = xField === "VISIT_DATE" ? new Date(item.week).getTime() : item.week;
    
    const existing = chartDataMap.get(key) || { [xFieldKey]: key };

    // Add display date if only a reference point exists
    if (!existing.DISPLAY_DATE && xField === "VISIT_DATE") {
        existing.DISPLAY_DATE = new Date(item.week).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
        });
    } else if (!existing.DISPLAY_DATE) {
        existing.DISPLAY_DATE = item.week;
    }

    existing[`reference_${yField}`] = Number(parseFloat(item.value).toFixed(2));
    
    chartDataMap.set(key, existing);
  });
  
  // Final data array, sorted by the consistent xFieldKey
  const combinedData = Array.from(chartDataMap.values()).sort(
    (a, b) => a[xFieldKey] - b[xFieldKey]
  );

  const colors = ["#8884d8", "#82ca9d", "#ffc658", "#ff7300", "#ff4d4f"];

  // Custom Tooltip formatter for consistent display name
  const getDisplayName = (name) => {
    if (name.includes('reference_')) {
        return 'Reference Average';
    }
    if (name.includes('predicted_')) {
        return 'Predicted';
    }
    return name.replaceAll("_", " ");
  }

  return (
    <div
      className="chart-card"
      style={{
        background: "white",
        borderRadius: "8px",
        padding: "5px",
        marginBottom: "20px",
        marginTop: "15px"
      }}
    >
      <h4
        className="chart-title"
        style={{
          margin: "0 0 16px 0",
          fontSize: "16px",
          fontWeight: "600",
          color: "#1f2937",
        }}
      >
        {title}
      </h4>

      {combinedData.length > 0 ? (
        <ResponsiveContainer width="100%" height={250}>
          <AreaChart
            data={combinedData}
            // Reduced top/bottom margin for better height utilization
            margin={{ top: 10, right: 30, left: 20, bottom: 20 }} 
          >
            <defs>
              {/* Using a color for actual data */}
              <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#8884d8" stopOpacity={0.1} />
              </linearGradient>
              {/* Using a distinct color for predicted data */}
              <linearGradient id="colorPredicted" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.1} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />

            <XAxis
              // Use the DISPLAY_DATE field for ticks to show formatted date/week
              dataKey="DISPLAY_DATE" 
              tick={{ fontSize: 11 }}
              interval="preserveStartEnd" // Helps prevent overlapping ticks
              label={{
                value: xAxisLabel,
                position: "insideBottom",
                offset: -10,
                style: { fontSize: 12, fontWeight: "500" },
              }}
              axisLine={{ stroke: "#e0e0e0" }}
              tickLine={{ stroke: '#e0e0e0' }}
              // Use scale='time' if xFieldKey is always a timestamp/number
              scale={xField === "VISIT_DATE" ? 'time' : 'point'}
            />

            <YAxis
              tick={{ fontSize: 11 }}
              label={{
                value: unit ? `Value (${unit})` : "Value",
                angle: -90,
                position: "insideLeft",
                offset: 10,
                style: { fontSize: 12, fontWeight: "500" },
              }}
              axisLine={{ stroke: "#e0e0e0" }}
              tickLine={{ stroke: '#e0e0e0' }}
            />

            <Tooltip
              formatter={(value, name) => {
                const displayName = getDisplayName(name);
                return [`${value}${unit ? " " + unit : ""}`, displayName];
              }}
              // Label formatter now uses the DISPLAY_DATE field
              labelFormatter={(label) => `Date/Week: ${label}`}
              contentStyle={{
                fontSize: "12px",
                borderRadius: "6px",
                border: "1px solid #e0e0e0",
              }}
            />

            <Legend
              verticalAlign="top"
              height={30} // Slightly reduced legend height
              wrapperStyle={{
                paddingBottom: "10px",
                fontSize: "12px",
              }}
              iconSize={10}
              formatter={getDisplayName} // Use formatter to clean up legend names
            />

            {/* Actual Data Area */}
            {lines.map((field, index) => (
              <Area
                key={field}
                type="monotone"
                dataKey={field}
                stroke={colors[index % colors.length]}
                strokeWidth={2}
                fill={`url(#colorActual)`}
                fillOpacity={0.6}
                name={getDisplayName(field)}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
                connectNulls // Added to bridge gaps in actual data
              />
            ))}

            {/* Predicted Data Area (Now uses the same Area component but different style) */}
            {predicted.length > 0 && (
              <Area
                type="monotone"
                dataKey={`predicted_${yField}`}
                stroke="#f59e0b"
                strokeWidth={2}
                strokeDasharray="4 2"
                fill="url(#colorPredicted)"
                fillOpacity={0.3}
                name="Predicted"
                dot={{ r: 2, fill: '#f59e0b' }}
                connectNulls // Added to bridge gaps in predicted data
              />
            )}

            {/* Reference Data Line (Line component is better for reference marks) */}
            {referenceData.length > 0 && (
              <Line
                type="monotone"
                dataKey={`reference_${yField}`}
                stroke="#ef4444"
                strokeWidth={2}
                strokeDasharray="5 3"
                dot={{ fill: '#ef4444', r: 2, strokeWidth: 0 }}
                name="Reference Average"
                connectNulls
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      ) : (
        <div
          style={{
            textAlign: "center",
            color: "#6b7280",
            padding: "40px 20px",
            fontSize: "14px",
            height: "300px", // Maintain placeholder height
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          No data available for this chart.
        </div>
      )}
    </div>
  );
};

export default CustomAreaChart;