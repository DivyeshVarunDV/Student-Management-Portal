import { useState } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Header from "./components/Header";
import BottomNav from "./components/BottomNav";
import Home from "./components/Home";
import Students from "./components/students/Students";
import { MyMonthlyCalendar } from "./components/Calendar";
import ProfileComponent from "./components/ProfileComponent";
import LoginForm from "./components/LoginForm";
// import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { WhatsAppProvider } from "./context/WhatsAppContext";
import { ToastProvider } from "./context/ToastContext";
import InternalMarks from "./components/InternalMarks";
import EditTimetable from "./components/EditTimetable";
import ResearchNews from "./components/ResearchNews";
import Tools from "./components/tools/Tools";
import ViewAttendance from "./components/ViewAttendance";
import SmartDashboard from "./components/SmartDashboard";
import SmartClassroom from "./components/SmartClassroom";
import SmartAnalytics from "./components/SmartAnalytics";
import TimetableScheduler from "./components/TimetableScheduler";
import TimetableSchedulerSimple from "./components/TimetableSchedulerSimple";
import EResources from "./components/EResources";
import AIPPTGenerator from "./components/AIPPTGenerator";
import Library from "./components/Library";
function App() {
  return (
    <AuthProvider>
      <WhatsAppProvider>
        <ToastProvider>
          <Router>
          <div className="min-h-screen bg-[#DBE2EF]">
            <Routes>
              <Route path="/login" element={<LoginForm />} />

              <Route
                path="/*"
                element={
                  <>
                  <Header />
                  <main className="pb-16 md:pb-0">
                    <Routes>
                      <Route path="/" element={<SmartDashboard />} />
                      <Route path="/dashboard" element={<SmartDashboard />} />
                      <Route path="/classroom" element={<SmartClassroom />} />
                      <Route path="/analytics" element={<SmartAnalytics />} />
                      <Route path="/students" element={<Students />} />
                      <Route
                        path="/calendar"
                        element={<MyMonthlyCalendar />}
                      />
                      <Route path="/profile" element={<ProfileComponent />} />
                      <Route
                        path="/internal-marks"
                        element={<InternalMarks />}
                      />
                      <Route
                        path="/edit-timetable"
                        element={<EditTimetable />}
                      />
                      <Route
                        path="/View-attendance"
                        element={<ViewAttendance />}
                      />
                      <Route path="/news" element={<ResearchNews />} />
                      <Route path="/tools" element={<Tools />} />
                      <Route path="/edit-timetable" element={<EditTimetable />} />
                      <Route path="/timetable-scheduler" element={<TimetableScheduler />} />
                      <Route path="/e-resources" element={<EResources />} />
                      <Route path="/ai-ppt-generator" element={<AIPPTGenerator />} />
                      <Route path="/library" element={<Library />} />
                    </Routes>
                  </main>
                  <BottomNav />
                  </>
                }
              />
            </Routes>
          </div>
          </Router>
        </ToastProvider>
      </WhatsAppProvider>
    </AuthProvider>
  );
}

export default App;
