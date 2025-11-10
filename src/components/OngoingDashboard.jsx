import React, { useState, useEffect, useCallback } from "react";
import KPIBox from "./KPIBox.jsx";
import CustomLineChart from "./LineChart.jsx";
import ProbabilityBarChart from "./ProbabilityBarChart.jsx";
import "../components_css/Dashboard.css";
import AIDiet from "./AIDiet.jsx";
import AIExercise from "./AIExercise.jsx"
import CustomAreaChart from "./AreaChart.jsx";

const OngoingDashboard = ({ visits = [], patient = {} }) => {
  const [healthIndicators, setHealthIndicators] = useState({});
  const [processedVisits, setProcessedVisits] = useState([]);
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [predictionError, setPredictionError] = useState(null)
  const [referenceData, setReferenceData] = useState(null);

  // ===============================
  // 🧠 Step 1: Process visits
  // ===============================
  useEffect(() => {
    if (!visits.length) return;

    const processed = visits.map((v) => {
      let systolic = null;
      let diastolic = null;
      if (v.BLOOD_PRESSURE) {
        const parts = v.BLOOD_PRESSURE.split("/");
        systolic = parseInt(parts[0]) || null;
        diastolic = parseInt(parts[1]) || null;
      }

      return { ...v, SYSTOLIC_BP: systolic, DIASTOLIC_BP: diastolic };
    });

    const latestVisit = processed[processed.length - 1];
    const bmi = patient?.BMI_VALUE || null;

    const indicators = {
      hemoglobin: calculateHemoglobinStatus(latestVisit?.HEMOGLOBIN_LEVEL),
      bloodPressure: calculateBPStatus(latestVisit?.SYSTOLIC_BP, latestVisit?.DIASTOLIC_BP),
      fundalHeight: calculateFundalHeightStatus(
        latestVisit?.FUNDAL_HEIGHT,
        latestVisit?.GESTATIONAL_AGE_WEEKS
      ),
      maternalWeight: calculateWeightStatus(
        latestVisit?.MATERNAL_WEIGHT,
        latestVisit?.GESTATIONAL_AGE_WEEKS,
        bmi
      ),
      fetalHeartRate: calculateFetalHeartRateStatus(latestVisit?.FETAL_HEART_RATE),
    };

    setHealthIndicators(indicators);
    setProcessedVisits(processed);
  }, [visits, patient]);

  // ===============================
  // 🧩 Step 2: Fallback prediction
  // ===============================
  const getFallbackPrediction = useCallback(() => {
    const currentGA =
      processedVisits[processedVisits.length - 1]?.GESTATIONAL_AGE_WEEKS || 28;
    const weeksToProject = Math.max(0, 40 - currentGA); // → project until week 40

    const progression = {
      weight: [],
      fundal: [],
      hb: [],
      systolic: [],
      diastolic: [],
      fetal_hr: [],
    };

    for (let i = 1; i <= weeksToProject; i++) {
      const week = currentGA + i;
      progression.weight.push({ week, value: 60 + i * 0.4 });
      progression.fundal.push({ week, value: week + 1 });
      progression.hb.push({ week, value: 11.5 - i * 0.05 });
      progression.systolic.push({ week, value: 115 + i * 0.3 });
      progression.diastolic.push({ week, value: 70 + i * 0.1 });
      progression.fetal_hr.push({
        week,
        value: Math.round(145 + Math.sin(i / 3) * 3),
      });
    }

    return {
      deliveryType: {
        FullTerm: 0.78,
        Premature: 0.18,
        MortalityRisk: 0.04,
      },
      deliveryMode: {
        Normal: 0.7,
        CSection: 0.3,
      },
      progression,
      summary: "Predicted using standard maternal health reference model.",
      isFallback: true,
      metadata: {
        currentGestationalAge: currentGA,
        weeksProjected: weeksToProject,
        generatedAt: new Date().toISOString(),
      },
    };
  }, [processedVisits]);

  // ===============================
  // 🧮 Step 3: Fetch AI prediction
  // ===============================
  useEffect(() => {
    if (!visits.length) {
      setPrediction(getFallbackPrediction());
      return;
    }

    const fetchPrediction = async () => {
      setLoading(true);
      setPredictionError(null);

      try {
        const res = await fetch("http://localhost:5000/api/ai/ongoing-progression", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visits, patient }),
        });

        if (!res.ok) throw new Error(`Server error (${res.status})`);

        const data = await res.json();
        if (data.success) setPrediction(data);
        else throw new Error(data.error || "Invalid AI response");
      } catch (err) {
        console.warn("⚠️ Using fallback prediction:", err.message);
        setPredictionError(err.message);
        setPrediction(getFallbackPrediction());
      } finally {
        setLoading(false);
      }
    };

    fetchPrediction();
  }, [visits, patient, getFallbackPrediction]);


  


  // ===============================
  // 🧮 Indicator Calculations
  // ===============================
  const calculateHemoglobinStatus = (hb) => {
    if (!hb) return { status: "unknown", message: "No data" };
    if (hb >= 11) return { status: "good", message: "Normal" };
    if (hb >= 10) return { status: "warning", message: "Mild anemia" };
    return { status: "danger", message: "Low hemoglobin" };
  };

  const calculateFundalHeightStatus = (fh, ga) => {
    if (!fh || !ga) return { status: "unknown", message: "No data" };
    const diff = Math.abs(fh - ga);
    if (diff <= 2) return { status: "good", message: "Normal growth" };
    if (diff <= 4) return { status: "warning", message: "Slight deviation" };
    return { status: "danger", message: "Abnormal growth" };
  };

  const calculateWeightStatus = (weight, ga, bmi) => {
    if (!weight || !ga || !bmi)
      return { status: "unknown", message: "No data", percentage: 0 };

    let totalExpected, weeklyRate;
    if (bmi < 18.5) {
      totalExpected = 18;
      weeklyRate = 0.5;
    } else if (bmi < 25) {
      totalExpected = 16;
      weeklyRate = 0.4;
    } else if (bmi < 30) {
      totalExpected = 11.5;
      weeklyRate = 0.3;
    } else {
      totalExpected = 9;
      weeklyRate = 0.2;
    }

    const weeksSince12 = Math.max(0, ga - 12);
    const expectedGain = weeksSince12 * weeklyRate;
    const progressPercent = Math.min(100, (expectedGain / totalExpected) * 100);

    return {
      status: "good",
      message: `Expected gain: ${expectedGain.toFixed(1)} kg (${progressPercent.toFixed(
        1
      )}%)`,
      percentage: progressPercent,
    };
  };

  const calculateBPStatus = (sys, dia) => {
    if (!sys || !dia) return { status: "unknown", message: "No data" };
    if (sys < 120 && dia < 80) return { status: "good", message: "Normal BP" };
    if (sys >= 140 || dia >= 90) return { status: "danger", message: "High BP" };
    if (sys < 90 || dia < 60) return { status: "warning", message: "Low BP" };
    return { status: "warning", message: "Elevated" };
  };

  const calculateFetalHeartRateStatus = (fhr) => {
    if (!fhr) return { status: "unknown", message: "No data" };
    if (fhr >= 110 && fhr <= 160)
      return { status: "good", message: "Normal fetal heart rate" };
    if ((fhr >= 100 && fhr < 110) || (fhr > 160 && fhr <= 170))
      return { status: "warning", message: "Slightly abnormal range" };
    return { status: "danger", message: "Critical fetal heart rate" };
  };


  useEffect(() => {
  if (!prediction?.deliveryType || !prediction?.deliveryMode) return;

  // Get the highest-probability category
  const type = Object.entries(prediction.deliveryType).sort((a, b) => b[1] - a[1])[0][0];
  const mode = Object.entries(prediction.deliveryMode).sort((a, b) => b[1] - a[1])[0][0];

  // Map prediction values to backend expected values if needed
  const mapDeliveryType = (type) => {
    const mappings = {
      'Matured': 'Matured',
      'Premature': 'Premature', 
      'Mortality': 'Mortality'
    };
    return mappings[type] || type;
  };

  const mapDeliveryMode = (mode) => {
    const mappings = {
      'Normal': 'Vaginal',
      'CSection': 'c_section'
    };
    return mappings[mode] || mode;
  };

  const fetchReference = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/reference-averages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          deliveryType: mapDeliveryType(type), 
          deliveryMode: mapDeliveryMode(mode) 
        }),
      });
      
      const data = await res.json();
      
      if (data.success) {
        setReferenceData(data.averages);
      } else {
        console.warn("Failed to fetch reference data:", data.error);
        // Fallback to default if specific category not found
        await fetchFallbackReference();
      }
    } catch (error) {
      console.error("Error fetching reference data:", error);
    }
  };

  const fetchFallbackReference = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/reference-averages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          deliveryType: 'Matured', 
          deliveryMode: 'vaginal' 
        }),
      });
      
      const data = await res.json();
      if (data.success) {
        setReferenceData(data.averages);
      }
    } catch (error) {
      console.error("Error fetching fallback reference:", error);
    }
  };

  fetchReference();
}, [prediction]);

  // ===============================
  // 🎨 Color Logic
  // ===============================
  const getRiskColor = () => {
    if (!prediction?.deliveryType) return "#22c55e";
    if (prediction.deliveryType.MortalityRisk > 0.3) return "#ef4444";
    if (prediction.deliveryType.Premature > 0.3) return "#facc15";
    return "#22c55e";
  };

  const riskColor = getRiskColor();

  const visitCount = visits.length;
  const currentGA =
    processedVisits[processedVisits.length - 1]?.GESTATIONAL_AGE_WEEKS || "--";







  // ===============================
  // 🧭 Step 4: Render
  // ===============================
  return (
    <div className="dashboard">
      {loading && (
        <div className="prediction-loading">
          <div className="loading-spinner"></div>
          <p>Generating AI predictions based on {visits.length} visits...</p>
        </div>
      )}

      {predictionError && (
        <div className="prediction-error">
          ⚠️ {predictionError} — Showing fallback prediction.
        </div>
      )}

      {/* KPI Section */}
      <div className="kpi-row top-kpi">
        <KPIBox title="VISIT COUNT" value={visitCount} unit="" status="neutral" />
        <KPIBox
          title="VACCINATIONS"
          value={visits.filter((v) => v.VACCINATION?.toString().toLowerCase() === "yes").length}
          unit=""
          status="neutral"
        />
        <KPIBox title="GESTATIONAL AGE" value={currentGA} unit="weeks" status="neutral" />
        <KPIBox
          title="MOTHER'S BMI"
          value={patient?.BMI_VALUE || "--"}
          unit=""
          status="neutral"
        />
      </div>

      <div className="divider"></div>

      {/* Charts Grid */}
      <div className="charts-grid">

        {/* Probability Bars */}
        <div className="chart-container">
          <h2>Probability of Birth</h2>
          <ProbabilityBarChart
            title="Delivery Type Probability"
            data={prediction?.deliveryType}
            color={riskColor}
          />
          <ProbabilityBarChart
            title="Delivery Mode Probability"
            data={prediction?.deliveryMode}
            color={riskColor}
          />
        </div>

        {/* Blood Pressure */}
        <div className="chart-container">
          <KPIBox
            title="BLOOD PRESSURE"
            value={processedVisits[processedVisits.length - 1]?.BLOOD_PRESSURE || "--"}
            unit=""
            status={healthIndicators.bloodPressure?.status}
            small
          />
          <CustomLineChart
            title="Blood Pressure Trend"
            data={processedVisits}
            xField="GESTATIONAL_AGE_WEEKS"
            yFields={["SYSTOLIC_BP", "DIASTOLIC_BP"]}
            predicted={prediction?.progression?.systolic || []}
            unit="mmHg"
            xAxisLabel="Gestational Age (weeks)"
          />
          <div className={`health-indicator ${healthIndicators.bloodPressure?.status}`}>
            <span className="indicator-dot"></span>
            {healthIndicators.bloodPressure?.message || "No data"}
          </div>
        </div>


        <div className="chart-container">
          <KPIBox
            title="FETAL HEART RATE"
            value={processedVisits[processedVisits.length - 1]?.FETAL_HEART_RATE || "--"}
            unit="bpm"
            status={healthIndicators.fetalHeartRate?.status}
            small
          />
          <CustomAreaChart
            title="Fetal Heart Rate Trend"
            data={processedVisits}
            xField="GESTATIONAL_AGE_WEEKS"
            yFields={["FETAL_HEART_RATE"]}
            predicted={prediction?.progression?.fetal_hr || []}
            referenceData={referenceData?.fetal_hr || []}
            unit="bpm"
            xAxisLabel="Gestational Age (weeks)"
          />
            <div className={`health-indicator ${healthIndicators.fetalHeartRate?.status}`}>
              <span className="indicator-dot"></span>
              {healthIndicators.fetalHeartRate?.message || "No data"}
            </div>
          </div>


          <div className="chart-container">
          <KPIBox
            title="FUNDAL HEIGHT"
            value={processedVisits[processedVisits.length - 1]?.FUNDAL_HEIGHT || "--"}
            unit="cm"
            status={healthIndicators.fundalHeight?.status}
            small
          />
          <CustomAreaChart
            title="Fundal Height Trend"
            data={processedVisits}
            xField="GESTATIONAL_AGE_WEEKS"
            yFields={["FUNDAL_HEIGHT"]}
            predicted={prediction?.progression?.fundal || []}
            referenceData={referenceData?.fundal_height || []}
            unit="cm"
            xAxisLabel="Gestational Age (weeks)"
          />
          <div className={`health-indicator ${healthIndicators.fundalHeight?.status}`}>
            <span className="indicator-dot"></span>
            {healthIndicators.fundalHeight?.message || "No data"}
          </div>
        </div>

         <div className="chart-container">
          <KPIBox
            title="HEMOGLOBIN LEVEL"
            value={processedVisits[processedVisits.length - 1]?.HEMOGLOBIN_LEVEL || "--"}
            unit="g/dL"
            status={healthIndicators.hemoglobin?.status}
            small
          />
          <CustomAreaChart
              title="Hemoglobin Level Trend"
              data={processedVisits}
              xField="GESTATIONAL_AGE_WEEKS"
              yFields={["HEMOGLOBIN_LEVEL"]}
              predicted={prediction?.progression?.hb || []}
              referenceData={referenceData?.hb || []}
              unit="g/dL"
              xAxisLabel="Gestational Age (weeks)"
            />
          <div className={`health-indicator ${healthIndicators.hemoglobin?.status}`}>
            <span className="indicator-dot"></span>
            {healthIndicators.hemoglobin?.message || "No data"}
          </div>
        </div>
        {/* Maternal Weight */}
        <div className="chart-container">
          <KPIBox
            title="MATERNAL WEIGHT"
            value={processedVisits[processedVisits.length - 1]?.MATERNAL_WEIGHT || "--"}
            unit="kg"
            status={healthIndicators.maternalWeight?.status}
            small
          />
          <CustomAreaChart
            title="Maternal Weight Trend"
            data={processedVisits}
            xField="GESTATIONAL_AGE_WEEKS"
            yFields={["MATERNAL_WEIGHT"]}
            predicted={prediction?.progression?.weight || []}
            referenceData={referenceData?.maternal_weight || []}
            unit="kg"
            xAxisLabel="Gestational Age (weeks)"
          />
          <div className={`health-indicator ${healthIndicators.maternalWeight?.status}`}>
            <span className="indicator-dot"></span>
            {healthIndicators.maternalWeight?.message || "No data"}
          </div>
        </div>

            {/* AI Wellness Section */}
          <div className="chart-container">
            <AIDiet patient={patient} visits={visits} />
          </div>

          <div className="chart-container" > 
            <AIExercise patient={patient} visits={visits} />
          </div>
        </div>
       
    </div>
  );
};

export default OngoingDashboard;
