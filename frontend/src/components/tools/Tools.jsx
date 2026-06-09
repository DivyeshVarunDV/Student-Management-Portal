import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useWhatsApp } from "../../context/WhatsAppContext";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import StudentDM from "./StudentDM";
import PortionsGraph from "./portions";
import QuestionGenerator from "./QuestionGenerator";
import WhatsAppConnection from "../WhatsAppConnection";
import { API_BASE_URL, API_ENDPOINTS } from "../../config/api";
import { useToast } from "../../context/ToastContext";

const InfoCard = ({ title, value, children }) => (
  <div className="flex flex-col bg-[#F9F7F7] rounded-lg p-3 shadow-sm border border-[#DBE2EF] w-full">
    <div className="text-xs text-[#3F72AF] font-semibold uppercase tracking-wide">
      {title}
    </div>
    <div className="text-base sm:text-lg font-bold text-[#112D4E] mb-1">
      {value}
    </div>
    {children}
  </div>
);

function Tools() {
  const { success, error: showError, info, warning } = useToast();
  const { user } = useAuth();
  const { isConnected, socket } = useWhatsApp();
  const [calendarData, setCalendarData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [currentDayOrder, setCurrentDayOrder] = useState(null);
  const [activeView, setActiveView] = useState("whatsapp");

  const [hackathons, setHackathons] = useState([]);
  const [hackathonsLoading, setHackathonsLoading] = useState(false);
  const [hackathonsError, setHackathonsError] = useState(null);
  const [selectedHackathon, setSelectedHackathon] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareHackathon, setShareHackathon] = useState(null);
  const [groups, setGroups] = useState([]);
  const [selectedGroups, setSelectedGroups] = useState([]);
  const [sharingLoading, setSharingLoading] = useState(false);
  const [groupsLoading, setGroupsLoading] = useState(false);

  const displayUser = user || {
    name: "Student",
    welcomeMessage: "Welcome to your Dashboard",
  };

  useEffect(() => {
    if (activeView === "hackathons" && hackathons.length === 0) {
      const fetchHackathons = async () => {
        setHackathonsLoading(true);
        try {
          console.log("🚀 Fetching hackathons from backend...");

          const response = await fetch(
            `${API_BASE_URL}${API_ENDPOINTS.HACKATHONS}?challenge_type=Upcoming&limit=6`,
            {
              method: "GET",
              headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
              },
            }
          );

          if (response.ok) {
            const data = await response.json();
            console.log("✅ Hackathons API Response:", data);

            if (data.success && data.hackathons) {
              setHackathons(data.hackathons);
              setHackathonsError(data.error || null);
              success(`Loaded ${data.hackathons.length} hackathons successfully`);
            } else {
              throw new Error("Invalid response format");
            }
          } else {
            throw new Error(
              `Backend responded with status: ${response.status}`
            );
          }
        } catch (err) {
          console.error("❌ Error fetching hackathons:", err);
          setHackathonsError(
            "Unable to fetch hackathon data from backend. Please check if the server is running."
          );
          showError("Failed to load hackathons from server");

          setHackathons([
            {
              id: 1,
              title: "Backend Connection Error",
              tagline: "Please check server connection",
              thumbnail_url: "https://via.placeholder.com/300x200?text=Error",
              url: "#",
              submission_period_dates: "Server offline",
              themes: [{ name: "Connection Issue" }],
              prizes: [{ title: "N/A", amount: "N/A" }],
              registrations_count: 0,
              description:
                "Unable to connect to the backend server. Please ensure the server is running on port 5000.",
            },
          ]);
        } finally {
          setHackathonsLoading(false);
        }
      };

      fetchHackathons();
    }
  }, [activeView, hackathons.length]);

  const openModal = (hackathon) => {
    setSelectedHackathon(hackathon);
    setIsModalOpen(true);
    info(`Viewing details for ${hackathon.title}`);
  };

  const closeModal = () => {
    setSelectedHackathon(null);
    setIsModalOpen(false);
  };

  const openShareModal = (hackathon) => {
    if (!isConnected) {
      warning("WhatsApp is not connected. Please connect first.");
      return;
    }
    setShareHackathon(hackathon);
    setIsShareModalOpen(true);
    fetchGroups();
    info(`Preparing to share ${hackathon.title}`);
  };

  const closeShareModal = () => {
    setShareHackathon(null);
    setIsShareModalOpen(false);
    setSelectedGroups([]);
  };

  const fetchGroups = async () => {
    if (!isConnected || !socket) {
      return;
    }

    setGroupsLoading(true);
    try {
      const handleGroups = (groupsData) => {
        if (Array.isArray(groupsData)) {
          setGroups(groupsData);
        }
        socket.off("chats", handleGroups);
        setGroupsLoading(false);
      };

      socket.on("chats", handleGroups);
      socket.emit("get_chats");

      setTimeout(() => {
        socket.off("chats", handleGroups);
        setGroupsLoading(false);
      }, 10000);
    } catch (error) {
      console.error("Error fetching groups:", error);
      setGroupsLoading(false);
    }
  };

  const toggleGroupSelection = (groupId) => {
    setSelectedGroups((prev) =>
      prev.includes(groupId)
        ? prev.filter((id) => id !== groupId)
        : [...prev, groupId]
    );
  };

  const shareToGroups = async () => {
    if (!shareHackathon || selectedGroups.length === 0) {
      warning("Please select at least one group to share");
      return;
    }

    setSharingLoading(true);
    try {
      const message = `🚀 Exciting Hackathon Opportunity!

📅 Event: ${shareHackathon.title}
💡 Theme: ${shareHackathon.tagline}
📆 Dates: ${shareHackathon.submission_period_dates}
👥 Participants: ${shareHackathon.registrations_count || "TBA"} registered
🏆 Prizes: ${
        shareHackathon.prizes
          ?.map((p) => `${p.title}: ${p.amount}`)
          .join(", ") || "Multiple prizes available"
      }

🔗 Learn more: ${shareHackathon.url}

This looks like an amazing opportunity to showcase our skills and learn new technologies! 

#Hackathon #Innovation #Technology`;

      const sharePromises = selectedGroups.map((groupId) => {
        return new Promise((resolve, reject) => {
          const timeout = setTimeout(() => {
            reject(new Error("Message timeout"));
          }, 15000);

          const handleSuccess = (response) => {
            clearTimeout(timeout);
            socket.off("message_sent", handleSuccess);
            socket.off("message_error", handleError);
            resolve(response);
          };

          const handleError = (error) => {
            clearTimeout(timeout);
            socket.off("message_sent", handleSuccess);
            socket.off("message_error", handleError);
            reject(error);
          };

          socket.on("message_sent", handleSuccess);
          socket.on("message_error", handleError);

          socket.emit("send_group_message", {
            groupId,
            message,
          });
        });
      });

      await Promise.all(sharePromises);
      success(
        `Hackathon shared successfully to ${selectedGroups.length} group(s)!`
      );
      closeShareModal();
    } catch (err) {
      console.error("Error sharing to groups:", err);
      showError(`Failed to share: ${err.message}`);
    } finally {
      setSharingLoading(false);
    }
  };

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-[#F9F7F7] via-[#DBE2EF] to-[#3F72AF]/20 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 p-8">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-[#3F72AF] to-[#112D4E] rounded-2xl mb-4 shadow-lg">
                <i className="fas fa-tools text-2xl text-white"></i>
              </div>
              <h1 className="text-3xl font-bold text-[#112D4E] mb-2">Smart Tools Hub</h1>
              <p className="text-[#3F72AF] text-lg">Powerful utilities for enhanced classroom management</p>
            </div>

            {/* Navigation Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
              <motion.div
                whileHover={{ scale: 1.02, y: -5 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveView("whatsapp")}
                className={`cursor-pointer rounded-2xl p-6 transition-all duration-300 shadow-lg hover:shadow-xl ${
                  activeView === "whatsapp"
                    ? "bg-gradient-to-br from-[#112D4E] to-[#3F72AF] text-white"
                    : "bg-white hover:bg-gradient-to-br hover:from-[#F9F7F7] hover:to-[#DBE2EF] border border-[#DBE2EF]"
                }`}
              >
                <div className="text-center">
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl mb-4 ${
                    activeView === "whatsapp" ? "bg-white/20" : "bg-gradient-to-r from-green-500 to-green-600"
                  }`}>
                    <i className={`fab fa-whatsapp text-xl ${
                      activeView === "whatsapp" ? "text-white" : "text-white"
                    }`}></i>
                  </div>
                  <h3 className={`font-bold text-lg mb-2 ${
                    activeView === "whatsapp" ? "text-white" : "text-[#112D4E]"
                  }`}>WhatsApp</h3>
                  <p className={`text-sm ${
                    activeView === "whatsapp" ? "text-white/80" : "text-[#3F72AF]"
                  }`}>Connect messaging</p>
                </div>
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.02, y: -5 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveView("students")}
                className={`cursor-pointer rounded-2xl p-6 transition-all duration-300 shadow-lg hover:shadow-xl ${
                  activeView === "students"
                    ? "bg-gradient-to-br from-[#112D4E] to-[#3F72AF] text-white"
                    : "bg-white hover:bg-gradient-to-br hover:from-[#F9F7F7] hover:to-[#DBE2EF] border border-[#DBE2EF]"
                }`}
              >
                <div className="text-center">
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl mb-4 ${
                    activeView === "students" ? "bg-white/20" : "bg-gradient-to-r from-blue-500 to-purple-600"
                  }`}>
                    <i className={`fas fa-paper-plane text-xl ${
                      activeView === "students" ? "text-white" : "text-white"
                    }`}></i>
                  </div>
                  <h3 className={`font-bold text-lg mb-2 ${
                    activeView === "students" ? "text-white" : "text-[#112D4E]"
                  }`}>DM Students</h3>
                  <p className={`text-sm ${
                    activeView === "students" ? "text-white/80" : "text-[#3F72AF]"
                  }`}>Send direct messages to students</p>
                </div>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02, y: -5 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveView("hackathons")}
                className={`cursor-pointer rounded-2xl p-6 transition-all duration-300 shadow-lg hover:shadow-xl ${
                  activeView === "hackathons"
                    ? "bg-gradient-to-br from-[#112D4E] to-[#3F72AF] text-white"
                    : "bg-white hover:bg-gradient-to-br hover:from-[#F9F7F7] hover:to-[#DBE2EF] border border-[#DBE2EF]"
                }`}
              >
                <div className="text-center">
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl mb-4 ${
                    activeView === "hackathons" ? "bg-white/20" : "bg-gradient-to-r from-green-500 to-teal-600"
                  }`}>
                    <i className={`fas fa-code text-xl ${
                      activeView === "hackathons" ? "text-white" : "text-white"
                    }`}></i>
                  </div>
                  <h3 className={`font-bold text-lg mb-2 ${
                    activeView === "hackathons" ? "text-white" : "text-[#112D4E]"
                  }`}>Hackathons</h3>
                  <p className={`text-sm ${
                    activeView === "hackathons" ? "text-white/80" : "text-[#3F72AF]"
                  }`}>Share coding competitions</p>
                </div>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02, y: -5 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveView("portions")}
                className={`cursor-pointer rounded-2xl p-6 transition-all duration-300 shadow-lg hover:shadow-xl ${
                  activeView === "portions"
                    ? "bg-gradient-to-br from-[#112D4E] to-[#3F72AF] text-white"
                    : "bg-white hover:bg-gradient-to-br hover:from-[#F9F7F7] hover:to-[#DBE2EF] border border-[#DBE2EF]"
                }`}
              >
                <div className="text-center">
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl mb-4 ${
                    activeView === "portions" ? "bg-white/20" : "bg-gradient-to-r from-orange-500 to-red-600"
                  }`}>
                    <i className={`fas fa-chart-line text-xl ${
                      activeView === "portions" ? "text-white" : "text-white"
                    }`}></i>
                  </div>
                  <h3 className={`font-bold text-lg mb-2 ${
                    activeView === "portions" ? "text-white" : "text-[#112D4E]"
                  }`}>Portions Graph</h3>
                  <p className={`text-sm ${
                    activeView === "portions" ? "text-white/80" : "text-[#3F72AF]"
                  }`}>Visualize syllabus progress</p>
                </div>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02, y: -5 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveView("questions")}
                className={`cursor-pointer rounded-2xl p-6 transition-all duration-300 shadow-lg hover:shadow-xl ${
                  activeView === "questions"
                    ? "bg-gradient-to-br from-[#112D4E] to-[#3F72AF] text-white"
                    : "bg-white hover:bg-gradient-to-br hover:from-[#F9F7F7] hover:to-[#DBE2EF] border border-[#DBE2EF]"
                }`}
              >
                <div className="text-center">
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl mb-4 ${
                    activeView === "questions" ? "bg-white/20" : "bg-gradient-to-r from-purple-500 to-pink-600"
                  }`}>
                    <i className={`fas fa-magic text-xl ${
                      activeView === "questions" ? "text-white" : "text-white"
                    }`}></i>
                  </div>
                  <h3 className={`font-bold text-lg mb-2 ${
                    activeView === "questions" ? "text-white" : "text-[#112D4E]"
                  }`}>AI Questions</h3>
                  <p className={`text-sm ${
                    activeView === "questions" ? "text-white/80" : "text-[#3F72AF]"
                  }`}>Generate smart questions</p>
                </div>
              </motion.div>
            </div>

            {/* Content Area */}
            <div className="bg-white rounded-2xl shadow-lg border border-[#DBE2EF] overflow-hidden">
              {activeView === "whatsapp" && (
                <div className="p-6">
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                    <div className="flex items-center gap-3">
                      <i className="fas fa-info-circle text-yellow-600"></i>
                      <div>
                        <h4 className="font-semibold text-yellow-800">Backend Server Required</h4>
                        <p className="text-sm text-yellow-700">WhatsApp integration requires the backend server to be running on port 5000.</p>
                        <p className="text-xs text-yellow-600 mt-1">Run: <code className="bg-yellow-100 px-1 rounded">cd backend && npm start</code></p>
                      </div>
                    </div>
                  </div>
                  <WhatsAppConnection />
                </div>
              )}
              {activeView === "students" && (
                <div className="p-6">
                  <StudentDM />
                </div>
              )}
              {activeView === "portions" && (
                <div className="p-6">
                  <PortionsGraph />
                </div>
              )}
              {activeView === "questions" && (
                <div className="p-6">
                  <QuestionGenerator />
                </div>
              )}
              {activeView === "hackathons" && (
                <div className="p-6">
                  <div className="bg-gradient-to-r from-[#F9F7F7] to-[#DBE2EF] rounded-xl p-6">
                    <div className="flex-1 flex items-center justify-center min-h-[180px]">
                      <div className="w-full">
                        {hackathonsLoading ? (
                          <div className="text-center">
                            <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#3F72AF] border-t-transparent mx-auto mb-4"></div>
                            <p className="text-lg text-[#112D4E]">
                              Loading hackathons...
                            </p>
                          </div>
                        ) : hackathonsError ? (
                          <div className="text-center">
                            <div className="text-6xl mb-4">⚠️</div>
                            <p className="text-lg text-red-600 mb-2">
                              Error loading hackathons
                            </p>
                            <p className="text-sm text-[#3F72AF] mb-4">
                              Showing sample data instead...
                            </p>
                          </div>
                        ) : hackathons.length === 0 ? (
                          <div className="text-center">
                            <div className="text-6xl mb-4">📅</div>
                            <p className="text-lg text-[#112D4E]">
                              No hackathons available
                            </p>
                          </div>
                        ) : null}

                        {hackathons.length > 0 && (
                          <div className="space-y-2">
                            <div className="text-center mb-2">
                              <h3 className="text-lg font-bold text-[#112D4E] mb-1">
                                🏆 Upcoming Hackathons
                              </h3>
                              <p className="text-sm text-[#3F72AF]">
                                {hackathons.length} opportunities available
                              </p>
                            </div>

                            <div className="grid grid-cols-1 gap-3 max-h-48 overflow-y-auto pr-2">
                              {hackathons.map((hackathon, idx) => (
                                <div
                                  key={hackathon.id || idx}
                                  className="bg-[#F9F7F7] rounded-lg shadow-sm border border-[#DBE2EF] p-3 hover:bg-[#DBE2EF] transition-colors"
                                >
                                  <div className="flex justify-between items-start mb-2">
                                    <div className="flex-1">
                                      <h4 className="text-sm font-bold text-[#112D4E] mb-1 line-clamp-1">
                                        {hackathon.title}
                                      </h4>
                                      <p className="text-xs text-[#3F72AF] mb-1 line-clamp-1">
                                        {hackathon.tagline}
                                      </p>
                                      <div className="text-xs text-[#3F72AF] mb-1">
                                        📅 {hackathon.submission_period_dates}
                                      </div>
                                    </div>
                                  </div>

                                  {hackathon.themes && hackathon.themes.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mb-2">
                                      {hackathon.themes
                                        .slice(0, 3)
                                        .map((theme, themeIdx) => (
                                          <span
                                            key={themeIdx}
                                            className="px-2 py-1 bg-[#DBE2EF] text-[#3F72AF] rounded text-xs"
                                          >
                                            {theme.name || theme}
                                          </span>
                                        ))}
                                      {hackathon.themes.length > 3 && (
                                        <span className="px-2 py-1 bg-[#DBE2EF] text-[#112D4E] rounded text-xs">
                                          +{hackathon.themes.length - 3}
                                        </span>
                                      )}
                                    </div>
                                  )}

                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => openModal(hackathon)}
                                      className="flex-1 bg-[#3F72AF] text-white px-2 py-1 rounded text-xs font-semibold hover:bg-[#112D4E] transition-colors"
                                    >
                                      Details
                                    </button>
                                    <button
                                      onClick={() => openShareModal(hackathon)}
                                      className="bg-green-600 text-white px-2 py-1 rounded text-xs font-semibold hover:bg-green-700 transition-colors"
                                      disabled={!isConnected}
                                      title={
                                        !isConnected
                                          ? "WhatsApp not connected"
                                          : "Share to WhatsApp groups"
                                      }
                                    >
                                      {!isConnected ? "⚠️" : "📤"}
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-center mt-4">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() =>
                          openShareModal(
                            hackathons[0] || {
                              title: "Sample Hackathon",
                              tagline: "Explore exciting opportunities!",
                            }
                          )
                        }
                        className="px-6 py-2 bg-[#3F72AF] text-white rounded-lg font-semibold hover:bg-[#112D4E] transition-colors shadow-sm hover:shadow-md"
                        disabled={!isConnected}
                        title={
                          !isConnected
                            ? "WhatsApp not connected"
                            : "Share hackathons to WhatsApp groups"
                        }
                      >
                        {!isConnected ? "⚠️ Share Hackathons" : "📤 Share Hackathons"}
                      </motion.button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Hackathon Modal */}
      {isModalOpen && selectedHackathon && (
        <div
          className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-[9999] p-4"
          onClick={closeModal}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <h2 className="text-2xl font-bold text-gray-900 leading-tight">
                  {selectedHackathon.title}
                </h2>
                <button
                  onClick={closeModal}
                  className="text-gray-400 hover:text-gray-600 text-2xl"
                >
                  ×
                </button>
              </div>

              {selectedHackathon.thumbnail_url && (
                <img
                  src={selectedHackathon.thumbnail_url}
                  alt={selectedHackathon.title}
                  className="w-full h-48 object-cover rounded-lg mb-4"
                />
              )}

              <p className="text-lg text-[#3F72AF] font-medium mb-4">
                {selectedHackathon.tagline}
              </p>

              <div className="mb-6">
                <h3 className="text-lg font-semibold text-[#112D4E] mb-2">
                  Description
                </h3>
                <p className="text-[#112D4E] leading-relaxed">
                  {selectedHackathon.description}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-[#112D4E] mb-2">
                    📅 Dates
                  </h3>
                  <p className="text-[#3F72AF]">
                    {selectedHackathon.submission_period_dates}
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-[#112D4E] mb-2">
                    👥 Participants
                  </h3>
                  <p className="text-[#3F72AF]">
                    {selectedHackathon.registrations_count || "TBA"} registered
                  </p>
                </div>

                {selectedHackathon.themes &&
                  selectedHackathon.themes.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-[#112D4E] mb-2">
                        🏷️ Themes
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {selectedHackathon.themes.map((theme, idx) => (
                          <span
                            key={idx}
                            className="px-3 py-1 bg-[#DBE2EF] text-[#3F72AF] rounded-full text-sm font-medium"
                          >
                            {theme.name || theme}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                {selectedHackathon.prizes &&
                  selectedHackathon.prizes.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-[#112D4E] mb-2">
                        🏆 Prizes
                      </h3>
                      <div className="space-y-1">
                        {selectedHackathon.prizes.map((prize, idx) => (
                          <div key={idx} className="flex justify-between">
                            <span className="text-[#112D4E]">
                              {prize.title}:
                            </span>
                            <span className="text-[#3F72AF] font-semibold">
                              {prize.amount}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
              </div>

              <div className="flex gap-3">
                <a
                  href={selectedHackathon.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 bg-[#3F72AF] text-white px-4 py-3 rounded-lg font-semibold hover:bg-[#112D4E] transition-colors text-center"
                >
                  🔗 Visit Hackathon
                </a>
                <button
                  onClick={() => openShareModal(selectedHackathon)}
                  className="flex-1 bg-green-600 text-white px-4 py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors"
                  disabled={!isConnected}
                  title={
                    !isConnected
                      ? "WhatsApp not connected"
                      : "Share to WhatsApp groups"
                  }
                >
                  <i className="fas fa-paper-plane mr-2"></i>
                  {!isConnected ? "⚠️ Share" : "Share to Groups"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {isShareModalOpen && shareHackathon && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full max-h-[80vh] overflow-hidden">
            <div className="p-6 border-b border-gray-200 bg-[#3F72AF] text-white">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">
                  Share to WhatsApp Groups
                </h3>
                <button
                  onClick={closeShareModal}
                  className="text-white hover:text-gray-200 transition-colors"
                >
                  <i className="fas fa-times text-xl"></i>
                </button>
              </div>
              <p className="text-blue-100 text-sm mt-2">
                {shareHackathon.title}
              </p>
            </div>

            <div className="p-6 overflow-y-auto max-h-96">
              {!isConnected ? (
                <div className="text-center py-8">
                  <i className="fas fa-exclamation-triangle text-yellow-500 text-4xl mb-4"></i>
                  <p className="text-gray-600 mb-2">WhatsApp not connected</p>
                  <p className="text-sm text-gray-500">
                    Please connect WhatsApp to share messages
                  </p>
                </div>
              ) : groupsLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#3F72AF] mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading groups...</p>
                </div>
              ) : groups.length === 0 ? (
                <div className="text-center py-8">
                  <i className="fas fa-users text-gray-400 text-4xl mb-4"></i>
                  <p className="text-gray-600 mb-2">No groups found</p>
                  <p className="text-sm text-gray-500">
                    Make sure you have WhatsApp groups available
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-gray-600 mb-4">
                    Select one or more groups to share this hackathon:
                  </p>
                  {groups.map((group) => (
                    <label
                      key={group.id}
                      className={`flex items-center p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedGroups.includes(group.id)
                          ? "border-[#3F72AF] bg-[#F9F7F7]"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedGroups.includes(group.id)}
                        onChange={() => toggleGroupSelection(group.id)}
                        className="sr-only"
                      />
                      <div
                        className={`w-5 h-5 rounded border-2 mr-3 flex items-center justify-center ${
                          selectedGroups.includes(group.id)
                            ? "bg-[#3F72AF] border-[#3F72AF]"
                            : "border-gray-300"
                        }`}
                      >
                        {selectedGroups.includes(group.id) && (
                          <i className="fas fa-check text-white text-xs"></i>
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-800">
                          {group.name}
                        </p>
                        <p className="text-sm text-gray-500">
                          {group.unreadCount || 0} unread messages
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {isConnected && groups.length > 0 && (
              <div className="p-6 border-t border-gray-200 bg-gray-50">
                <div className="flex space-x-3">
                  <button
                    onClick={closeShareModal}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={shareToGroups}
                    disabled={selectedGroups.length === 0 || sharingLoading}
                    className="flex-1 px-4 py-2 bg-[#3F72AF] text-white rounded-lg hover:bg-[#112D4E] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {sharingLoading ? (
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Sharing...
                      </div>
                    ) : (
                      `Share to ${selectedGroups.length} group${
                        selectedGroups.length !== 1 ? "s" : ""
                      }`
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default Tools;