import React, { useState, useEffect } from "react";
import KPIBox from "./KPIBox.jsx";
import CustomLineChart from "./LineChart.jsx";
import "../components_css/Dashboard.css";
import AIPrediction from "./AIPrediction.jsx";

const Dashboard = ({ visits = [], deliveries = [], babies = [], patients = [] }) => {
  const [healthIndicators, setHealthIndicators] = useState({});
const [processedVisits, setProcessedVisits] = useState([]);

  // Calculate health indicators and progress
  useEffect(() => {
    if (visits.length > 0) {
      const processedVisits = visits.map((v) => {
      let systolic = null;
      let diastolic = null;

      if (v.BLOOD_PRESSURE) {
        const parts = v.BLOOD_PRESSURE.split("/");
        systolic = parseInt(parts[0]) || null;
        diastolic = parseInt(parts[1]) || null;
      }

      return {
        ...v,
        SYSTOLIC_BP: systolic,
        DIASTOLIC_BP: diastolic,
      };
    });

    const latestVisit = processedVisits[processedVisits.length - 1];
    const bmi = patients?.BMI_VALUE || null;

    const indicators = {
      hemoglobin: calculateHemoglobinStatus(latestVisit?.HEMOGLOBIN_LEVEL),
      bloodPressure: calculateBPStatus(latestVisit?.SYSTOLIC_BP, latestVisit?.DIASTOLIC_BP),
      fundalHeight: calculateFundalHeightStatus(latestVisit?.FUNDAL_HEIGHT, latestVisit?.GESTATIONAL_AGE_WEEKS),
      maternalWeight: calculateWeightStatus(latestVisit?.MATERNAL_WEIGHT, latestVisit?.GESTATIONAL_AGE_WEEKS,bmi),
    };

    // 🧩 Step 4: Update states
    setHealthIndicators(indicators);
    setProcessedVisits(processedVisits); // store processed version (if you create this state)
  }
}, [visits, patients]);

  // Health calculation functions
  const calculateHemoglobinStatus = (hbLevel) => {
    if (!hbLevel) return { status: "unknown", message: "No data" };
    if (hbLevel >= 11) return { status: "good", message: "Normal" };
    if (hbLevel >= 10) return { status: "warning", message: "Low" };
    return { status: "danger", message: "Very Low" };
  };



  const calculateFundalHeightStatus = (fundalHeight, gestationalAge) => {
    if (!fundalHeight || !gestationalAge) return { status: "unknown", message: "No data" };
    const expected = gestationalAge; // Fundal height should roughly equal gestational age in weeks
    const difference = Math.abs(fundalHeight - expected);
    if (difference <= 2) return { status: "good", message: "Normal" };
    if (difference <= 4) return { status: "warning", message: "Slight deviation" };
    return { status: "danger", message: "Significant deviation" };
  };

  const calculateWeightStatus = (weight, gestationalAge, bmi) => {
  if (!weight || !gestationalAge || bmi) {
    return { status: "unknown", message: "No data", percentage: 0 };
  }

  // --- Step 1: Determine BMI category ---
  let category, totalExpected, weeklyRate;
  if (bmi < 18.5) {
    category = "Underweight";
    totalExpected = 18;
    weeklyRate = 0.5;
  } else if (bmi < 25) {
    category = "Normal";
    totalExpected = 16;
    weeklyRate = 0.4;
  } else if (bmi < 30) {
    category = "Overweight";
    totalExpected = 11.5;
    weeklyRate = 0.3;
  } else {
    category = "Obese";
    totalExpected = 9;
    weeklyRate = 0.2;
  }

  // --- Step 2: Calculate expected gain up to current week ---
  const weeksSince12 = Math.max(0, gestationalAge - 12);
  const expectedGain = weeksSince12 * weeklyRate;

  // --- Step 3: Estimate total expected gain ---
  const progressPercent = Math.min(100, (expectedGain / totalExpected) * 100);

  // --- Step 4: Compare with actual weight gain ---
  const prePregnancyWeight = weight - expectedGain; // estimation baseline
  const actualGain = weight - prePregnancyWeight;
  const diff = actualGain - expectedGain;

  let status, message;
  if (diff >= -2 && diff <= 2) {
    status = "good";
    message = `Normal gain (${progressPercent.toFixed(1)}%)`;
  } else if (Math.abs(diff) <= 4) {
    status = "warning";
    message = `Slight deviation (${progressPercent.toFixed(1)}%)`;
  } else {
    status = "danger";
    message = `Significant deviation (${progressPercent.toFixed(1)}%)`;
  }

  return { status, message, percentage: progressPercent, category };
};


  const calculateBPStatus = (systolic, diastolic) => {
  if (!systolic || !diastolic) return { status: "unknown", message: "No data" };

  if (systolic < 120 && diastolic < 80)
    return { status: "good", message: "Normal BP" };
  if (systolic >= 140 || diastolic >= 90)
    return { status: "danger", message: "High BP" };
  if (systolic < 90 || diastolic < 60)
    return { status: "warning", message: "Low BP" };
  
  return { status: "warning", message: "Elevated" };
};

  // Get latest delivery info
  const latestDelivery = deliveries?.[0] || {};
  const visitCount = visits?.length || 0;

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>Maternal Health Hub</h1>
      </header>

      {/* Top KPI Row */}
      <div className="kpi-row top-kpi">
        <KPIBox title="VISIT COUNT" value={visitCount} unit="" status="neutral" />
        <KPIBox 
            title="Vaccinated Count" 
            value={visits.filter(v => 
              v.VACCINATION && v.VACCINATION.toString().toLowerCase() === "yes"
            ).length} 
            unit="" 
            status="neutral"
          />

        <KPIBox
          title="DELIVERY DATE"
          value={
            latestDelivery.DELIVERY_DATE
              ? new Date(latestDelivery.DELIVERY_DATE).toLocaleDateString("en-GB")
              : "—"
          }
          unit=""
          status="neutral"
        />
        <KPIBox
            title="GESTATIONAL AGE"
            value={visits?.[processedVisits.length - 1]?.GESTATIONAL_AGE_WEEKS || "--"}
            unit="weeks"
            status="neutral"
          />
          <KPIBox
            title="DELIVERY MODE"
            value={latestDelivery.DELIVERY_MODE || "--"}
            unit=""
            status="neutral"
          />
          <KPIBox
            title="MOTHER CONDITION"
            value={latestDelivery.MOTHER_CONDITION_POST_DELIVERY || "Stable"}
            unit=""
            status="good"
          />
      </div>

      <div className="divider"></div>

      {/* Charts Grid */}
      <div className="charts-grid">
        
        <div className="chart-container">
          <KPIBox
              title="MATERNAL WEIGHT"
              value={visits?.[processedVisits.length - 1]?.MATERNAL_WEIGHT || "--"}
              unit="kg"
              status={healthIndicators.maternalWeight?.status}
              small
            />
          <CustomLineChart
            title="MATERNAL WEIGHT vs GESTATIONAL AGE"
            xField="GESTATIONAL_AGE_WEEKS"
            yField="MATERNAL_WEIGHT"
            data={visits}
            unit="kg"
            xAxisLabel="Weeks"
          />
          <div className={`health-indicator ${healthIndicators.maternalWeight?.status}`}>
            <span className="indicator-dot"></span>
            {healthIndicators.maternalWeight?.message || "No data"}
          </div>
        </div>

        {/* Hemoglobin Level Chart */}
        <div className="chart-container">
            <KPIBox
              title="HB LEVEL"
              value={visits?.[processedVisits.length - 1]?.HEMOGLOBIN_LEVEL || "--"}
              unit="g/dL"
              status={healthIndicators.hemoglobin?.status}
              small
            />
          <CustomLineChart
            title="Gestational Progress vs Hemoglobin & Weight"
            data={visits || []}
            xField="GESTATIONAL_AGE_WEEKS"
            yFields={["HEMOGLOBIN_LEVEL"]}
            unit="g/dL"
            xAxisLabel="Weeks"
          />
          <div className={`health-indicator ${healthIndicators.hemoglobin?.status}`}>
            <span className="indicator-dot"></span>
            {healthIndicators.hemoglobin?.message || "No data"}
          </div>
        </div>

        {/* Fundal Height Chart */}
        <div className="chart-container">
          <KPIBox
              title="FUNDAL HEIGHT"
              value={visits?.[processedVisits.length - 1]?.FUNDAL_HEIGHT || "--"}
              unit="cm"
              status={healthIndicators.fundalHeight?.status}
              small
            />
          <CustomLineChart
            title="FUNDAL HEIGHT vs GESTATIONAL AGE"
            xField="GESTATIONAL_AGE_WEEKS"
            yField="FUNDAL_HEIGHT"
            data={visits}
            unit="cm"
            xAxisLabel="Weeks"
          />
          <div className={`health-indicator ${healthIndicators.fundalHeight?.status}`}>
            <span className="indicator-dot"></span>
            {healthIndicators.fundalHeight?.message || "No data"}
          </div>
        </div>

        {/* Blood Pressure Chart */}

        <div className="chart-container">
          <KPIBox
              title="BP LEVEL"
              value={visits?.[processedVisits.length - 1]?.BLOOD_PRESSURE || "--"}
              unit="BP"
              status={healthIndicators.bloodPressure?.status}
              small
            />
          <CustomLineChart
              title="Blood Pressure Trend"
              data={processedVisits}
              xField="GESTATIONAL_AGE_WEEKS"
              yFields={["SYSTOLIC_BP", "DIASTOLIC_BP"]}
              unit="mmHg"
              xAxisLabel="Weeks"
            />

          <div className={`health-indicator ${healthIndicators.bloodPressure?.status}`}>
            <span className="indicator-dot"></span>
            {healthIndicators.bloodPressure?.message || "No data"}
          </div>

        </div>
       
         
      </div>
      <div>
          <AIPrediction visits={visits} deliveries={deliveries} babies={babies} patient={patients} />
        </div>
    </div>
  );
};

export default Dashboard;
