import React from "react";
import KPIBox from "./KPIBox.jsx";
import LineChart from "./LineChart.jsx";
import "../components_css/Charts.css";

const ChartsSection = ({ visits, deliveries, babies }) => {
  return (
    <div className="charts-section">
      <div className="kpi-row">
        <KPIBox title="Visit Count" value={visits?.length || 0} unit="" />
        <KPIBox title="Delivery Date" value={deliveries?.[0]?.DELIVERY_DATE || '—'} unit="" />
        <KPIBox title="Fundal Height" value={visits?.[0]?.FUNDAL_HEIGHT || '--'} unit="cm" />
        <KPIBox title="Maternal Weight" value={visits?.[0]?.MATERNAL_WEIGHT || '--'} unit="kg" />
      </div>

      <div className="chart-grid">
        <LineChart
          title="Maternal Weight by Gestational Age"
          xField="GESTATIONAL_AGE_WEEKS"
          yField="MATERNAL_WEIGHT"
          data={visits}
        />
        <LineChart
          title="Fundal Height Over Time"
          xField="VISIT_DATE"
          yField="FUNDAL_HEIGHT"
          data={visits}
        />
        <LineChart
          title="Hemoglobin Level Trend"
          xField="VISIT_DATE"
          yField="HB_LEVEL"
          data={visits}
        />
        <LineChart
          title="BP (Systolic & Diastolic)"
          xField="VISIT_DATE"
          yFields={["SYSTOLIC_BP", "DIASTOLIC_BP"]}
          data={visits}
        />
      </div>
    </div>
  );
};
export default ChartsSection;
