import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useWhatsApp } from "../../context/WhatsAppContext";
import { API_BASE_URL, API_ENDPOINTS } from "../../config/api";

function Hackathons() {
  const { user } = useAuth();
  const { isConnected, socket } = useWhatsApp();
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedHackathon, setSelectedHackathon] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareHackathon, setShareHackathon] = useState(null);
  const [groups, setGroups] = useState([]);
  const [selectedGroups, setSelectedGroups] = useState([]);
  const [sharingLoading, setSharingLoading] = useState(false);
  const [groupsLoading, setGroupsLoading] = useState(false);

  useEffect(() => {
    const fetchHackathons = async () => {
      setLoading(true);
      try {
        console.log("🚀 Fetching hackathons from backend...");

        const response = await fetch(
          `${API_BASE_URL}${API_ENDPOINTS.HACKATHONS}?challenge_type=Upcoming&limit=10`,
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
            setError(data.error || null);
          } else {
            throw new Error("Invalid response format");
          }
        } else {
          throw new Error(`Backend responded with status: ${response.status}`);
        }
      } catch (err) {
        console.error("❌ Error fetching hackathons:", err);
        setError(
          "Unable to fetch hackathon data from backend. Please check if the server is running."
        );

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
        setLoading(false);
      }
    };

    fetchHackathons();
  }, []);

  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateString;
    }
  };

  const openModal = (hackathon) => {
    setSelectedHackathon(hackathon);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setSelectedHackathon(null);
    setIsModalOpen(false);
  };

  const openShareModal = (hackathon) => {
    setShareHackathon(hackathon);
    setIsShareModalOpen(true);
    fetchGroups();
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
      alert("Please select at least one group to share");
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
      alert(
        `✅ Hackathon shared successfully to ${selectedGroups.length} group(s)!`
      );
      closeShareModal();
    } catch (error) {
      console.error("Error sharing to groups:", error);
      alert(`❌ Failed to share: ${error.message}`);
    } finally {
      setSharingLoading(false);
    }
  };

  const HackathonModal = () => {
    if (!isModalOpen || !selectedHackathon) return null;

    return (
      <div
        className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-[9999] p-4"
        onClick={closeModal}
      >
        <div
          className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto relative"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-6">
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <h2 className="text-2xl font-bold text-[#112D4E] leading-tight">
                {selectedHackathon.title}
              </h2>
              <button
                onClick={closeModal}
                className="text-[#3F72AF] hover:text-[#112D4E] text-2xl"
              >
                ×
              </button>
            </div>

            {/* Image */}
            {selectedHackathon.thumbnail_url && (
              <img
                src={selectedHackathon.thumbnail_url}
                alt={selectedHackathon.title}
                className="w-full h-48 object-cover rounded-lg mb-4"
              />
            )}

            {/* Tagline */}
            <p className="text-lg text-[#3F72AF] font-medium mb-4">
              {selectedHackathon.tagline}
            </p>

            {/* Description */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-[#112D4E] mb-2">
                Description
              </h3>
              <p className="text-[#112D4E] leading-relaxed">
                {selectedHackathon.description}
              </p>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {/* Dates */}
              <div>
                <h3 className="text-lg font-semibold text-[#112D4E] mb-2">
                  <i className="fas fa-calendar-alt text-[#3F72AF] mr-2"></i>
                  Dates
                </h3>
                <p className="text-[#112D4E]">
                  {selectedHackathon.submission_period_dates}
                </p>
              </div>

              {/* Participants */}
              <div>
                <h3 className="text-lg font-semibold text-[#112D4E] mb-2">
                  <i className="fas fa-users text-[#3F72AF] mr-2"></i>
                  Participants
                </h3>
                <p className="text-[#112D4E]">
                  {selectedHackathon.registrations_count || "TBA"} registered
                </p>
              </div>

              {/* Themes */}
              {selectedHackathon.themes &&
                selectedHackathon.themes.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-[#112D4E] mb-2">
                      <i className="fas fa-tags text-[#3F72AF] mr-2"></i>
                      Themes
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

              {/* Prizes */}
              {selectedHackathon.prizes &&
                selectedHackathon.prizes.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-[#112D4E] mb-2">
                      <i className="fas fa-trophy text-[#3F72AF] mr-2"></i>
                      Prizes
                    </h3>
                    <div className="space-y-1">
                      {selectedHackathon.prizes.map((prize, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span className="text-[#112D4E]">{prize.title}:</span>
                          <span className="text-[#3F72AF] font-semibold">
                            {prize.amount}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <a
                href={selectedHackathon.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 bg-[#3F72AF] text-white px-4 py-3 rounded-lg font-semibold hover:bg-[#112D4E] transition-colors text-center"
              >
                <i className="fas fa-external-link-alt mr-2"></i>
                Visit Hackathon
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
    );
  };

  return (
    <div className="bg-[#F9F7F7] p-4 rounded-xl shadow-md border border-[#DBE2EF]">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#112D4E] mb-2">
            <i className="fas fa-code text-[#3F72AF] mr-3"></i>
            Upcoming Hackathons
          </h1>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#3F72AF] border-t-transparent mx-auto mb-4"></div>
              <p className="text-[#112D4E]">Loading hackathons...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-6">
            <div className="flex items-center">
              <i className="fas fa-exclamation-triangle text-red-500 text-xl mr-3"></i>
              <div>
                <h3 className="text-red-800 font-semibold">
                  Error Loading Hackathons
                </h3>
                <p className="text-red-600 text-sm mt-1">{error}</p>
                <p className="text-red-600 text-sm">
                  Showing sample data instead...
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Hackathons Grid */}
        {!loading && hackathons.length > 0 && (
          <div className="space-y-4">
            {hackathons.map((hackathon, idx) => (
              <div
                key={hackathon.id || idx}
                className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-300 overflow-hidden"
              >
                <div className="p-4">
                  <div className="flex flex-col sm:flex-row gap-4">
                    {/* Image */}
                    {hackathon.thumbnail_url && (
                      <img
                        src={hackathon.thumbnail_url}
                        alt={hackathon.title}
                        className="w-full sm:w-32 h-24 object-cover rounded-lg"
                      />
                    )}

                    <div className="flex-1">
                      {/* Title */}
                      <h3 className="text-lg font-bold text-[#112D4E] mb-1 line-clamp-1">
                        {hackathon.title}
                      </h3>

                      {/* Tagline */}
                      <p className="text-[#3F72AF] font-medium mb-2 line-clamp-1">
                        {hackathon.tagline}
                      </p>

                      {/* Date and Participants */}
                      <div className="flex flex-wrap gap-4 text-sm text-[#3F72AF] mb-3">
                        <div className="flex items-center">
                          <i className="fas fa-calendar-alt text-[#3F72AF] mr-1"></i>
                          <span>{hackathon.submission_period_dates}</span>
                        </div>
                        {hackathon.registrations_count && (
                          <div className="flex items-center">
                            <i className="fas fa-users text-[#3F72AF] mr-1"></i>
                            <span>
                              {hackathon.registrations_count} participants
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Themes */}
                      {hackathon.themes && hackathon.themes.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-3">
                          {hackathon.themes
                            .slice(0, 4)
                            .map((theme, themeIdx) => (
                              <span
                                key={themeIdx}
                                className="px-2 py-1 bg-[#DBE2EF] text-[#3F72AF] rounded-full text-xs font-medium"
                              >
                                {theme.name || theme}
                              </span>
                            ))}
                          {hackathon.themes.length > 4 && (
                            <span className="px-2 py-1 bg-[#DBE2EF] text-[#112D4E] rounded-full text-xs">
                              +{hackathon.themes.length - 4} more
                            </span>
                          )}
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex gap-2">
                        <button
                          onClick={() => openModal(hackathon)}
                          className="bg-[#3F72AF] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#112D4E] transition-colors"
                        >
                          <i className="fas fa-expand-alt mr-2"></i>
                          Details
                        </button>
                        <button
                          onClick={() => openShareModal(hackathon)}
                          className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors"
                          disabled={!isConnected}
                          title={
                            !isConnected
                              ? "WhatsApp not connected"
                              : "Share to WhatsApp groups"
                          }
                        >
                          <i className="fas fa-paper-plane mr-2"></i>
                          {!isConnected ? "⚠️ Share" : "Share"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && hackathons.length === 0 && !error && (
          <div className="text-center py-20">
            <i className="fas fa-calendar-times text-[#3F72AF] text-6xl mb-4"></i>
            <h3 className="text-xl font-semibold text-[#112D4E] mb-2">
              No Hackathons Found
            </h3>
            <p className="text-[#3F72AF]">
              Check back later for upcoming events!
            </p>
          </div>
        )}
      </div>

      {/* Modal */}
      <HackathonModal />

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
    </div>
  );
}

export default Hackathons;
