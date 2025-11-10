import React, { useEffect, useState, useCallback } from "react";
import Select from "react-select";
import "../components_css/OngoingPatientsPage.css";
import OngoingDashboard from "./OngoingDashboard.jsx";


const API_BASE_URL = "http://localhost:5000";

const OngoingPatientsPage = () => {
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [cacheStatus, setCacheStatus] = useState("loading");

  // 🔹 Initialize and fetch all ongoing patients
  useEffect(() => {
  const init = async () => {
    try {
      console.log("🚀 Loading ongoing patients...");
      const res = await fetch("http://localhost:5000/api/ongoing-patients");

      // Read response once (as text)
      const text = await res.text();
      console.log("Response:", text);

      // Try to parse JSON safely
      let data;
      try {
        data = JSON.parse(text);
      } catch (parseErr) {
        throw new Error("Server did not return valid JSON");
      }

      if (!res.ok) {
        throw new Error(data?.error || `Failed to fetch ongoing patients (${res.status})`);
      }

      setPatients(data);
      setCacheStatus("ready");
      console.log(`✅ Loaded ${data.length} ongoing patients`);
    } catch (err) {
      console.error("❌ Error loading ongoing patients:", err);
      setError(err.message);
      setCacheStatus("error");
    }
  };

  init();
}, []);


  // 🔹 Fetch details for a specific patient
  const fetchPatientDetails = useCallback(async (patientId) => {
    if (!patientId) return;
    setLoading(true);
    setError(null);
    setDetails(null);
    try {
      console.log(`🔍 Fetching ongoing details for Patient ID: ${patientId}`);
      const res = await fetch(`${API_BASE_URL}/api/ongoing-patientDetails/${patientId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Server error");
      setDetails(data);
      console.log("✅ Ongoing patient details loaded successfully");
    } catch (err) {
      console.error("Error loading patient details:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // 🔹 Auto-fetch details when patient changes
  useEffect(() => {
    if (selectedPatientId) {
      fetchPatientDetails(selectedPatientId);
    }
  }, [selectedPatientId, fetchPatientDetails]);

  return (
    <div className="ongoingpatients-page">
      <h2>🩺 Ongoing Pregnancy Tracking Dashboard</h2>

      {/* Cache / Load Status */}
      <div className={`cache-status ${cacheStatus}`}>
        {cacheStatus === "loading" && (
          <div className="status-loading">
            <div className="spinner small"></div>
            <span>Loading ongoing patient data...</span>
          </div>
        )}
        {cacheStatus === "ready" && (
          <div className="status-ready">
            <span>✅ Cache Ready — {patients.length} ongoing patients loaded</span>
          </div>
        )}
        {cacheStatus === "error" && (
          <div className="status-error">
            <span>❌ Error loading ongoing data</span>
          </div>
        )}
      </div>

      {/* Filter + Patient Selection */}
      <div className="top-sections">
        <div className="filters-sections">
          <h3>🔍 Select Ongoing Patient</h3>
          <div className="filter-items">
            <label>Patient:</label>
            <Select
              options={patients.map((p) => ({
                value: p.PATIENT_ID,
                label: `${p.PATIENT_NAME || "Unnamed"} (ID: ${p.PATIENT_ID})`,
              }))}
              value={
                selectedPatientId
                  ? {
                      value: selectedPatientId,
                      label:
                        patients.find((p) => p.PATIENT_ID === selectedPatientId)?.PATIENT_NAME ||
                        selectedPatientId,
                    }
                  : null
              }
              onChange={(selected) => setSelectedPatientId(selected?.value || "")}
              placeholder={patients.length ? "Select a patient..." : "No ongoing patients"}
              isSearchable
              isDisabled={patients.length === 0}
            />
          </div>
        </div>

        {/* Patient Info */}
        {details && !loading && (
          <div className="patient-info-sections">
            <h3>👩‍⚕️ Ongoing Patient Info</h3>
            <div className="basic-info-cards">
              <div className="info-grids">
                <div className="info-items">
                  <label>Patient ID:</label>
                  <span>{details.patient?.PATIENT_ID || "N/A"}</span>
                </div>
                <div className="info-items">
                  <label>Name:</label>
                  <span>{details.patients?.PATIENT_NAME || "N/A"}</span>
                </div>
                <div className="info-items">
                  <label>DOB:</label>
                  <span>{details.patient?.DATE_OF_BIRTH || "N/A"}</span>
                </div>
                <div className="info-items">
                  <label>Address:</label>
                  <span>{details.patient?.ADDRESS || "N/A"}</span>
                </div>
                <div className="info-items">
                  <label>Blood Type:</label>
                  <span>{details.patient?.BLOOD_TYPE || "N/A"}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Loading Animation */}
      {loading && (
        <div className="loading-section">
          <div className="loading-spinner"></div>
          <p>Loading ongoing patient details...</p>
        </div>
      )}

      {/* Error */}
      {error && cacheStatus !== "error" && (
        <div className="error-message">
          <strong>Error:</strong> {error}
        </div>
      )}

      {/* Dashboard Section */}
      {details && !loading && (
        <div className="dashboard-sections">
          <OngoingDashboard visits={details.visits} patient={details.patient} />
        </div>
      )}

      {/* Empty State */}
      {!loading && !details && selectedPatientId && (
        <div className="empty-states">
          <p>Select an ongoing patient to view their progress.</p>
        </div>
      )}
    </div>
  );
};

export default OngoingPatientsPage;
