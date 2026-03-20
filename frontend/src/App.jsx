import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import DashboardOne from "./pages/dashboardOne";
import DashboardTwo from "./pages/dashboardTwo";
import Inbox from "./pages/inbox";
import Compose from "./pages/compose";
import FollowUps from "./pages/followups";
import Calendar from "./pages/calendar";
import "./App.css";

function App() {
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  return (
    <BrowserRouter>
      <div className="app-wrapper">
        <header className="app-header">
          <h1>Smart Email Solutions</h1>
          
          <nav className="app-nav">
            <Link to="/">Home</Link>
            <Link to="/inbox">Inbox</Link>
            <Link to="/compose">Compose</Link>
            <Link to="/followups">Follow-ups</Link>
            <Link to="/calendar">Calendar</Link>
            <Link to="/dashboard-two">Test Dashboard</Link>
          </nav>

          <button 
            className="theme-toggle btn"
            onClick={toggleTheme}
            title="Toggle dark mode"
            aria-label="Toggle dark mode"
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
        </header>

        <main>
          <Routes>
            <Route path="/" element={<DashboardOne />} />
            <Route path="/dashboard-two" element={<DashboardTwo />} />
            <Route path="/inbox" element={<Inbox />} />
            <Route path="/compose" element={<Compose />} />
            <Route path="/followups" element={<FollowUps />} />
            <Route path="/calendar" element={<Calendar />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
