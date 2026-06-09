import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useToast } from "../context/ToastContext";

function SmartDashboard() {
  const { success, info } = useToast();
  const navigate = useNavigate();
  const [classroomStatus, setClassroomStatus] = useState({
    temperature: 22,
    humidity: 45,
    lighting: 85,
    occupancy: 28,
    capacity: 30,
    airQuality: "Good"
  });

  const [liveMetrics, setLiveMetrics] = useState({
    activeStudents: 28,
    engagementScore: 87,
    attentionLevel: 92,
    participationRate: 76
  });

  const [recentActivities] = useState([
    { id: 1, type: "attendance", message: "Attendance marked for CS101", time: "2 min ago" },
    { id: 2, type: "poll", message: "Live poll started: Understanding React", time: "5 min ago" },
    { id: 3, type: "assignment", message: "Assignment distributed to 28 students", time: "10 min ago" },
    { id: 4, type: "alert", message: "Room temperature adjusted", time: "15 min ago" }
  ]);

  const getActivityIcon = (type) => {
    switch (type) {
      case "attendance": return "fas fa-user-check";
      case "poll": return "fas fa-poll";
      case "assignment": return "fas fa-file-alt";
      case "alert": return "fas fa-exclamation-triangle";
      default: return "fas fa-info-circle";
    }
  };

  const getActivityColor = (type) => {
    switch (type) {
      case "attendance": return "text-green-500";
      case "poll": return "text-blue-500";
      case "assignment": return "text-purple-500";
      case "alert": return "text-orange-500";
      default: return "text-gray-500";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F9F7F7] to-[#DBE2EF] p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[#112D4E] mb-2">Smart Classroom Dashboard</h1>
          <p className="text-[#3F72AF]">Real-time classroom monitoring and management</p>
        </div>

        {/* Environment Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl p-6 shadow-lg border border-gray-100"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-red-100 rounded-lg">
                <i className="fas fa-thermometer-half text-red-600 text-xl"></i>
              </div>
              <span className="text-2xl font-bold text-[#112D4E]">{classroomStatus.temperature}°C</span>
            </div>
            <h3 className="font-semibold text-[#112D4E]">Temperature</h3>
            <p className="text-sm text-[#3F72AF]">Optimal range</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-xl p-6 shadow-lg border border-gray-100"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-blue-100 rounded-lg">
                <i className="fas fa-tint text-blue-600 text-xl"></i>
              </div>
              <span className="text-2xl font-bold text-[#112D4E]">{classroomStatus.humidity}%</span>
            </div>
            <h3 className="font-semibold text-[#112D4E]">Humidity</h3>
            <p className="text-sm text-[#3F72AF]">Comfortable level</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-xl p-6 shadow-lg border border-gray-100"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-yellow-100 rounded-lg">
                <i className="fas fa-lightbulb text-yellow-600 text-xl"></i>
              </div>
              <span className="text-2xl font-bold text-[#112D4E]">{classroomStatus.lighting}%</span>
            </div>
            <h3 className="font-semibold text-[#112D4E]">Lighting</h3>
            <p className="text-sm text-[#3F72AF]">Adequate brightness</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-xl p-6 shadow-lg border border-gray-100"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-green-100 rounded-lg">
                <i className="fas fa-users text-green-600 text-xl"></i>
              </div>
              <span className="text-2xl font-bold text-[#112D4E]">{classroomStatus.occupancy}/{classroomStatus.capacity}</span>
            </div>
            <h3 className="font-semibold text-[#112D4E]">Occupancy</h3>
            <p className="text-sm text-[#3F72AF]">Students present</p>
          </motion.div>
        </div>

        {/* Live Metrics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-xl p-6 shadow-lg border border-gray-100"
          >
            <h3 className="text-xl font-bold text-[#112D4E] mb-6">Live Engagement Metrics</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[#3F72AF]">Active Students</span>
                <span className="font-bold text-[#112D4E]">{liveMetrics.activeStudents}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#3F72AF]">Engagement Score</span>
                <div className="flex items-center gap-2">
                  <div className="w-20 h-2 bg-gray-200 rounded-full">
                    <div 
                      className="h-full bg-green-500 rounded-full" 
                      style={{ width: `${liveMetrics.engagementScore}%` }}
                    ></div>
                  </div>
                  <span className="font-bold text-[#112D4E]">{liveMetrics.engagementScore}%</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#3F72AF]">Attention Level</span>
                <div className="flex items-center gap-2">
                  <div className="w-20 h-2 bg-gray-200 rounded-full">
                    <div 
                      className="h-full bg-blue-500 rounded-full" 
                      style={{ width: `${liveMetrics.attentionLevel}%` }}
                    ></div>
                  </div>
                  <span className="font-bold text-[#112D4E]">{liveMetrics.attentionLevel}%</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#3F72AF]">Participation Rate</span>
                <div className="flex items-center gap-2">
                  <div className="w-20 h-2 bg-gray-200 rounded-full">
                    <div 
                      className="h-full bg-purple-500 rounded-full" 
                      style={{ width: `${liveMetrics.participationRate}%` }}
                    ></div>
                  </div>
                  <span className="font-bold text-[#112D4E]">{liveMetrics.participationRate}%</span>
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-xl p-6 shadow-lg border border-gray-100"
          >
            <h3 className="text-xl font-bold text-[#112D4E] mb-6">Recent Activities</h3>
            <div className="space-y-4">
              {recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className={`p-2 rounded-full bg-white ${getActivityColor(activity.type)}`}>
                    <i className={`${getActivityIcon(activity.type)} text-sm`}></i>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-[#112D4E]">{activity.message}</p>
                    <p className="text-xs text-[#3F72AF]">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl p-6 shadow-lg border border-gray-100"
        >
          <h3 className="text-xl font-bold text-[#112D4E] mb-6">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <button 
              onClick={() => {
                navigate('/classroom?tab=polling');
                info('Opening polling interface');
              }}
              className="flex flex-col items-center gap-2 p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
            >
              <i className="fas fa-poll text-blue-600 text-2xl"></i>
              <span className="text-sm font-medium text-[#112D4E]">Start Poll</span>
            </button>
            <button 
              onClick={() => {
                navigate('/classroom?tab=attendance');
                info('Opening attendance system');
              }}
              className="flex flex-col items-center gap-2 p-4 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
            >
              <i className="fas fa-user-check text-green-600 text-2xl"></i>
              <span className="text-sm font-medium text-[#112D4E]">Take Attendance</span>
            </button>
            <button 
              onClick={() => {
                navigate('/classroom?tab=whiteboard');
                info('Opening digital whiteboard');
              }}
              className="flex flex-col items-center gap-2 p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
            >
              <i className="fas fa-chalkboard text-purple-600 text-2xl"></i>
              <span className="text-sm font-medium text-[#112D4E]">Whiteboard</span>
            </button>
            <button 
              onClick={() => {
                navigate('/students');
                info('Opening student directory');
              }}
              className="flex flex-col items-center gap-2 p-4 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
            >
              <i className="fas fa-users text-indigo-600 text-2xl"></i>
              <span className="text-sm font-medium text-[#112D4E]">Students</span>
            </button>
            <button 
              onClick={() => {
                navigate('/timetable-scheduler');
                info('Opening AI timetable scheduler');
              }}
              className="flex flex-col items-center gap-2 p-4 bg-teal-50 rounded-lg hover:bg-teal-100 transition-colors"
            >
              <i className="fas fa-calendar-alt text-teal-600 text-2xl"></i>
              <span className="text-sm font-medium text-[#112D4E]">Smart Scheduler</span>
            </button>
            <button 
              onClick={() => {
                navigate('/classroom?tab=controls');
                info('Opening classroom controls');
              }}
              className="flex flex-col items-center gap-2 p-4 bg-orange-50 rounded-lg hover:bg-orange-100 transition-colors"
            >
              <i className="fas fa-cog text-orange-600 text-2xl"></i>
              <span className="text-sm font-medium text-[#112D4E]">Settings</span>
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default SmartDashboard;