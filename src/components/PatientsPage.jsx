import React, { useEffect, useState, useCallback } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import "../components_css/PatientsPage.css";
import Select from "react-select";
import Dashboard from "./Dashboard";

// Register Chart.js
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const API_BASE_URL = "http://localhost:5000";

const PatientsPage = () => {
  const [schema, setSchema] = useState("ALL");
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [cacheStatus, setCacheStatus] = useState("loading");
  const [patientsLoading, setPatientsLoading] = useState(false);

  // Initialize App
  useEffect(() => {
    const initializeApp = async () => {
      try {
        console.log("🚀 Starting application...");
        const statusRes = await fetch(`${API_BASE_URL}/api/cache/status`);
        if (!statusRes.ok) throw new Error("Cannot connect to server");
        const statusData = await statusRes.json();
        setCacheStatus(statusData.loaded ? "ready" : "loading");
        await loadPatients("ALL");
      } catch (err) {
        console.error("❌ Initialization failed:", err);
        setError("Cannot connect to server. Make sure backend is running on port 5000.");
        setCacheStatus("error");
      }
    };
    initializeApp();
  }, []);

  // Load patients based on schema filter
  const loadPatients = async (schemaType) => {
    setPatientsLoading(true);
    setSelectedPatientId("");
    setDetails(null);

    try {
      const schemaParam = schemaType.toUpperCase() === "ALL" ? "ALL" : schemaType.toUpperCase();
      const url =
        schemaParam === "ALL"
          ? `${API_BASE_URL}/api/patients`
          : `${API_BASE_URL}/api/patients?schema=${schemaParam}`;
      console.log("Fetching:", url);

      const res = await fetch(url);
      if (!res.ok) throw new Error(`Failed to load patients: ${res.status}`);

      const data = await res.json();
      setPatients(data);
      setError(null);
      console.log(`✅ Loaded ${data.length} patients for schema: ${schemaParam}`);
    } catch (err) {
      console.error("Error loading patients:", err);
      setError(err.message);
    } finally {
      setPatientsLoading(false);
    }
  };

  // Handle schema dropdown change
  const handleSchemaChange = (newSchema) => {
    setSchema(newSchema);
    loadPatients(newSchema);
  };

  // Load patient details
  const fetchPatientDetails = useCallback(async (patientId) => {
    if (!patientId) return;
    setLoading(true);
    setError(null);
    setDetails(null);
    try {
      console.log(`🔍 Fetching details for Patient ID: ${patientId}`);
      const res = await fetch(`${API_BASE_URL}/api/patientDetails/${patientId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Server error: ${res.status}`);
      setDetails(data);
      console.log("✅ Patient details loaded successfully");
    } catch (err) {
      console.error("Error loading patient details:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // When a patient is selected, fetch details
  useEffect(() => {
    if (selectedPatientId) {
      fetchPatientDetails(selectedPatientId);
    }
  }, [selectedPatientId, fetchPatientDetails]);

  return (
    <div className="patients-page">
      <h2>🧍‍♀️ Patient Details Dashboard</h2>

      {/* Cache Status */}
      <div className={`cache-status ${cacheStatus}`}>
        {cacheStatus === "loading" && (
          <div className="status-loading">
            <div className="spinner small"></div>
            <span>Loading cache data... This might take a minute</span>
          </div>
        )}
        {cacheStatus === "ready" && (
          <div className="status-ready">
            <span>✅ Cache Ready - {patients.length} patients loaded</span>
          </div>
        )}
        {cacheStatus === "error" && (
          <div className="status-error">
            <span>❌ Server Connection Error</span>
          </div>
        )}
      </div>

      {/* Filters + Patient Info Section */}
      <div className="top-section">
        {/* Filters */}
        <div className="filters-section">
          <h3>🔍 Find Patient</h3>
          <div className="filters">
            <div className="filter-item">
              <label>Filter by Delivery Type:</label>
              <select
                value={schema}
                onChange={(e) => handleSchemaChange(e.target.value)}
                disabled={patientsLoading}
              >
                <option value="ALL">All Types</option>
                <option value="MATURED">Full Term</option>
                <option value="PREMATURE">Premature</option>
                <option value="MORTALITY">Mortality</option>
              </select>
              {patientsLoading && <div className="small-spinner"></div>}
            </div>

            <div className="filter-item">
              <label>Select Patient:</label>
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
                placeholder={patientsLoading ? "Loading patients..." : "Select a patient..."}
                isSearchable
                isDisabled={patientsLoading || patients.length === 0}
                isLoading={patientsLoading}
              />
            </div>
          </div>
        </div>

        {/* Patient Info Section */}
        {details && !loading && (
          <div className="patient-info-section">
            <h3>👩‍⚕️ Patient Information</h3>
            <div className="basic-info-card">
              <div className="info-grid">
                <div className="info-item"><label>ID:</label><span>{details.patient?.PATIENT_ID || "N/A"}</span></div>
                <div className="info-item"><label>Name:</label><span>{details.patient?.PATIENT_NAME || "N/A"}</span></div>
                <div className="info-item"><label>DOB:</label><span>{details.patients?.DATE_OF_BIRTH || "N/A"}</span></div>
                <div className="info-item"><label>Contact:</label><span>{details.patient?.CONTACT_NUMBER || "N/A"}</span></div>
                <div className="info-item"><label>Address:</label><span>{details.patient?.ADDRESS || "N/A"}</span></div>
                <div className="info-item"><label>Blood Type:</label><span>{details.patient?.BLOOD_TYPE || "N/A"}</span></div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Loading */}
      {loading && (
        <div className="loading-section">
          <div className="loading-spinner"></div>
          <p>Loading patient details...</p>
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
        <div className="dashboard-section">
          <Dashboard
            visits={details.visits}
            deliveries={details.deliveries}
            babies={details.babies}
            patients={details.patient}
          />
        </div>
      )}

      {/* Empty */}
      {!loading && !details && selectedPatientId && (
        <div className="empty-state">
          <p>Select a patient to view their details</p>
        </div>
      )}
    </div>
  );
};

export default PatientsPage;
