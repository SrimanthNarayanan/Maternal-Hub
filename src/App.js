import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Header from "./components/Header";
import PatientsPage from "./components/PatientsPage";
import OngoingPatientsPage from "./components/OngoingPatientsPage"; // create this file

function App() {
  return (
    <Router>
      <Header />
      <Routes>
        <Route path="/" element={<PatientsPage />} />
        <Route path="/patients" element={<PatientsPage />} />
        <Route path="/ongoing-patients" element={<OngoingPatientsPage />} />
      </Routes>
    </Router>
  );
}

export default App;
