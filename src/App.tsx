import { HashRouter, Routes, Route } from "react-router-dom";
import { Sidebar } from "./components/layout/Sidebar";
import { DashboardPage } from "./pages/DashboardPage";
import { PrintPage } from "./pages/PrintPage";
import { ScanPage } from "./pages/ScanPage";
import { JobQueuePage } from "./pages/JobQueuePage";
import { FaxPage } from "./pages/FaxPage";
import { SettingsPage } from "./pages/SettingsPage";

export default function App() {
  return (
    <HashRouter>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto p-6">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/print" element={<PrintPage />} />
            <Route path="/scan" element={<ScanPage />} />
            <Route path="/jobs" element={<JobQueuePage />} />
            <Route path="/fax" element={<FaxPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </main>
      </div>
    </HashRouter>
  );
}
