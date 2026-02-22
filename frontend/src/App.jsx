import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import DashboardOne from "./pages/dashboardOne";
import DashboardTwo from "./pages/dashboardTwo";
import Inbox from "./pages/inbox";
import Compose from "./pages/compose";
import FollowUps from "./pages/followups";
import Calendar from "./pages/calendar";
import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <div style={{ padding: '20px' }}>
        <h1>Smart Email Solutions</h1>
        
        <nav style={{ marginBottom: '20px', padding: '10px', background: '#f5f5f5', borderRadius: '5px' }}>
          <Link to="/" style={{ marginRight: '15px' }}>Home</Link>
          <Link to="/inbox" style={{ marginRight: '15px' }}>Inbox</Link>
          <Link to="/compose" style={{ marginRight: '15px' }}>Compose</Link>
          <Link to="/followups" style={{ marginRight: '15px' }}>Follow-ups</Link>
          <Link to="/calendar" style={{ marginRight: '15px' }}>Calendar</Link>
          <Link to="/dashboard-two">Test Dashboard</Link>
        </nav>

        <Routes>
          <Route path="/" element={<DashboardOne />} />
          <Route path="/dashboard-two" element={<DashboardTwo />} />
          <Route path="/inbox" element={<Inbox />} />
          <Route path="/compose" element={<Compose />} />
          <Route path="/followups" element={<FollowUps />} />
          <Route path="/calendar" element={<Calendar />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
