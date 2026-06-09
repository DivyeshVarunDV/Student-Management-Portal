import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useToast } from "../context/ToastContext";

function SmartAnalytics() {
  const { success, error, info } = useToast();
  const [selectedPeriod, setSelectedPeriod] = useState("week");
  const [selectedMetric, setSelectedMetric] = useState("engagement");
  const [studentPerformance, setStudentPerformance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState(null);

  useEffect(() => {
    fetchStudentData();
  }, []);

  const fetchStudentData = async () => {
    try {
      const response = await fetch('/students_data.json');
      const data = await response.json();
      
      const studentsWithPerformance = data.students.map(student => ({
        name: student.name,
        rollNumber: student.rollNumber,
        engagement: Math.floor(Math.random() * 30) + 70,
        attendance: Math.floor(Math.random() * 20) + 80,
        performance: Math.floor(Math.random() * 25) + 75,
        trend: ['up', 'down', 'stable'][Math.floor(Math.random() * 3)],
        email: student.email,
        phone: student.phone,
        chartData: {
          engagement: Array.from({length: 7}, () => Math.floor(Math.random() * 30) + 70),
          attendance: Array.from({length: 7}, () => Math.floor(Math.random() * 20) + 80),
          performance: Array.from({length: 7}, () => Math.floor(Math.random() * 25) + 75)
        }
      }));
      
      setStudentPerformance(studentsWithPerformance);

    } catch (err) {
      console.error('Error fetching student data:', err);
      error('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const handleExportReport = () => {
    success(`Exporting ${selectedMetric} report for ${selectedPeriod}`);
  };

  const handleFilterStudents = () => {
    info('Opening student filter options');
  };

  const handleViewStudent = (student) => {
    setSelectedStudent(student);
    info(`Viewing detailed analytics for ${student.name}`);
  };

  const analyticsData = {
    engagement: {
      current: 82,
      previous: 78,
      trend: "up",
      data: [73, 75, 78, 81, 82, 84, 82]
    },
    attendance: {
      current: 94,
      previous: 91,
      trend: "up",
      data: [88, 90, 92, 94, 93, 95, 94]
    },
    performance: {
      current: 83,
      previous: 80,
      trend: "up",
      data: [78, 79, 81, 83, 82, 84, 83]
    }
  };



  const classroomInsights = [
    {
      title: "Peak Engagement Time",
      value: "10:30 AM - 11:15 AM",
      description: "Students show highest engagement during this period",
      icon: "fas fa-clock",
      color: "text-blue-500"
    },
    {
      title: "Optimal Temperature",
      value: "22°C",
      description: "Best performance observed at this temperature",
      icon: "fas fa-thermometer-half",
      color: "text-red-500"
    },
    {
      title: "Attention Span",
      value: "18 minutes",
      description: "Average focused attention duration",
      icon: "fas fa-eye",
      color: "text-green-500"
    },
    {
      title: "Interaction Rate",
      value: "76%",
      description: "Students actively participating in discussions",
      icon: "fas fa-comments",
      color: "text-purple-500"
    }
  ];

  const getTrendIcon = (trend) => {
    switch (trend) {
      case "up": return "fas fa-arrow-up text-green-500";
      case "down": return "fas fa-arrow-down text-red-500";
      case "stable": return "fas fa-minus text-gray-500";
      default: return "fas fa-minus text-gray-500";
    }
  };

  const getPerformanceColor = (score) => {
    if (score >= 90) return "text-green-600";
    if (score >= 80) return "text-blue-600";
    if (score >= 70) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F9F7F7] to-[#DBE2EF] p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[#112D4E] mb-2">Smart Analytics</h1>
          <p className="text-[#3F72AF]">AI-powered insights and performance analytics</p>
        </div>

        {/* Controls */}
        <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100 mb-8">
          <div className="flex flex-wrap gap-4 items-center justify-between">
            <div className="flex gap-4">
              <select
                value={selectedPeriod}
                onChange={(e) => {
                  setSelectedPeriod(e.target.value);
                  info(`Analytics period changed to ${e.target.value}`);
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3F72AF] focus:border-transparent"
              >
                <option value="day">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="semester">This Semester</option>
              </select>
              
              <select
                value={selectedMetric}
                onChange={(e) => {
                  setSelectedMetric(e.target.value);
                  info(`Viewing ${e.target.value} analytics`);
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3F72AF] focus:border-transparent"
              >
                <option value="engagement">Engagement & Participation</option>
                <option value="attendance">Attendance</option>
                <option value="performance">Performance</option>
              </select>
            </div>
            
            <button 
              onClick={handleExportReport}
              className="px-4 py-2 bg-[#3F72AF] text-white rounded-lg hover:bg-[#2e5a87] transition-colors"
            >
              <i className="fas fa-download mr-2"></i>
              Export Report
            </button>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {Object.entries(analyticsData).map(([key, data]) => (
            <motion.div
              key={key}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`bg-white rounded-xl p-6 shadow-lg border border-gray-100 ${
                selectedMetric === key ? "ring-2 ring-[#3F72AF]" : ""
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-[#112D4E] capitalize">{key}</h3>
                <i className={getTrendIcon(data.trend)}></i>
              </div>
              <div className="mb-2">
                <span className="text-3xl font-bold text-[#112D4E]">{data.current}%</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-[#3F72AF]">vs last {selectedPeriod}:</span>
                <span className={`font-medium ${
                  data.current > data.previous ? "text-green-600" : "text-red-600"
                }`}>
                  {data.current > data.previous ? "+" : ""}{data.current - data.previous}%
                </span>
              </div>
              
              {/* Mini Chart */}
              <div className="mt-4 flex items-end gap-1 h-8">
                {data.data.map((value, index) => (
                  <div
                    key={index}
                    className="bg-[#3F72AF] rounded-sm flex-1"
                    style={{ height: `${(value / 100) * 100}%` }}
                  ></div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Main Chart and Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Chart Area */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-2 bg-white rounded-xl p-6 shadow-lg border border-gray-100"
          >
            <h3 className="text-xl font-bold text-[#112D4E] mb-6 capitalize">
              {selectedMetric} Trends - {selectedPeriod}
            </h3>
            
            <div className="bg-gray-50 rounded-lg h-80 flex items-center justify-center">
              <div className="text-center">
                <i className="fas fa-chart-line text-4xl text-[#3F72AF] mb-4"></i>
                <p className="text-[#3F72AF] font-medium">Interactive Chart Area</p>
                <p className="text-sm text-gray-500 mt-2">
                  Detailed {selectedMetric} analytics for {selectedPeriod}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Insights Panel */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-xl p-6 shadow-lg border border-gray-100"
          >
            <h3 className="text-xl font-bold text-[#112D4E] mb-6">AI Insights</h3>
            
            <div className="space-y-4">
              {classroomInsights.map((insight, index) => (
                <div key={index} className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-start gap-3">
                    <i className={`${insight.icon} ${insight.color} text-lg mt-1`}></i>
                    <div className="flex-1">
                      <h4 className="font-semibold text-[#112D4E] text-sm">{insight.title}</h4>
                      <p className="font-bold text-[#3F72AF] my-1">{insight.value}</p>
                      <p className="text-xs text-gray-600">{insight.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Selected Student Performance Chart */}
        {selectedStudent && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl p-6 shadow-lg border border-gray-100 mb-8"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-[#3F72AF] rounded-full flex items-center justify-center text-white text-lg font-bold">
                  {selectedStudent.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-[#112D4E]">{selectedStudent.name}</h3>
                  <p className="text-[#3F72AF]">{selectedStudent.rollNumber} • {selectedStudent.email}</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedStudent(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{selectedStudent.engagement}%</div>
                <div className="text-sm text-blue-500">Engagement</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{selectedStudent.attendance}%</div>
                <div className="text-sm text-green-500">Attendance</div>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">{selectedStudent.performance}%</div>
                <div className="text-sm text-purple-500">Performance</div>
              </div>
            </div>
            
            <div className="bg-gray-50 rounded-lg p-6">
              <h4 className="font-semibold text-[#112D4E] mb-4">7-Day Performance Trend</h4>
              <div className="relative h-48 bg-white rounded border">
                <svg className="w-full h-full" viewBox="0 0 400 200">
                  {/* Grid lines */}
                  <defs>
                    <pattern id="grid" width="40" height="20" patternUnits="userSpaceOnUse">
                      <path d="M 40 0 L 0 0 0 20" fill="none" stroke="#e5e7eb" strokeWidth="0.5"/>
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#grid)" />
                  
                  {/* Y-axis labels */}
                  <text x="15" y="25" fontSize="10" fill="#6b7280" textAnchor="middle">100</text>
                  <text x="15" y="75" fontSize="10" fill="#6b7280" textAnchor="middle">75</text>
                  <text x="15" y="125" fontSize="10" fill="#6b7280" textAnchor="middle">50</text>
                  <text x="15" y="175" fontSize="10" fill="#6b7280" textAnchor="middle">25</text>
                  
                  {/* Performance line */}
                  <polyline
                    fill="none"
                    stroke="#3F72AF"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={selectedStudent.chartData.performance.map((value, index) => 
                      `${40 + (index * 50)},${180 - (value * 1.6)}`
                    ).join(' ')}
                  />
                  
                  {/* Data points */}
                  {selectedStudent.chartData.performance.map((value, index) => (
                    <g key={index}>
                      <circle
                        cx={40 + (index * 50)}
                        cy={180 - (value * 1.6)}
                        r="4"
                        fill="#3F72AF"
                        className="hover:r-6 transition-all cursor-pointer"
                      />
                      <text
                        x={40 + (index * 50)}
                        y={195}
                        fontSize="10"
                        fill="#6b7280"
                        textAnchor="middle"
                      >
                        Day {index + 1}
                      </text>
                      {/* Tooltip on hover */}
                      <title>{value}%</title>
                    </g>
                  ))}
                  
                  {/* Attendance line */}
                  <polyline
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2"
                    strokeDasharray="5,5"
                    points={selectedStudent.chartData.attendance.map((value, index) => 
                      `${40 + (index * 50)},${180 - (value * 1.6)}`
                    ).join(' ')}
                  />
                  
                  {/* Engagement line */}
                  <polyline
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="2"
                    strokeDasharray="3,3"
                    points={selectedStudent.chartData.engagement.map((value, index) => 
                      `${40 + (index * 50)},${180 - (value * 1.6)}`
                    ).join(' ')}
                  />
                </svg>
              </div>
              
              {/* Legend */}
              <div className="flex justify-center gap-6 mt-4">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-0.5 bg-[#3F72AF]"></div>
                  <span className="text-sm text-gray-600">Performance</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-0.5 bg-green-500 border-dashed border-t-2 border-green-500"></div>
                  <span className="text-sm text-gray-600">Attendance</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-0.5 bg-yellow-500 border-dotted border-t-2 border-yellow-500"></div>
                  <span className="text-sm text-gray-600">Engagement</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Student Performance Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl p-6 shadow-lg border border-gray-100"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-[#112D4E]">Individual Student Performance</h3>
            <div className="flex gap-2 items-center">
              <span className="text-sm text-[#3F72AF]">Total Students: {studentPerformance.length}</span>
              <button 
                onClick={handleFilterStudents}
                className="px-4 py-2 bg-gray-100 text-[#3F72AF] rounded-lg hover:bg-gray-200 transition-colors"
              >
                <i className="fas fa-filter mr-2"></i>
                Filter
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#3F72AF]"></div>
              <span className="ml-3 text-[#3F72AF]">Loading student data...</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-semibold text-[#112D4E]">Student</th>
                    <th className="text-center py-3 px-4 font-semibold text-[#112D4E]">Roll Number</th>
                    <th className="text-center py-3 px-4 font-semibold text-[#112D4E]">Engagement</th>
                    <th className="text-center py-3 px-4 font-semibold text-[#112D4E]">Attendance</th>
                    <th className="text-center py-3 px-4 font-semibold text-[#112D4E]">Performance</th>
                    <th className="text-center py-3 px-4 font-semibold text-[#112D4E]">Trend</th>
                    <th className="text-center py-3 px-4 font-semibold text-[#112D4E]">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {studentPerformance.map((student, index) => (
                    <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-[#3F72AF] rounded-full flex items-center justify-center text-white text-sm font-medium">
                            {student.name.split(' ').map(n => n[0]).join('')}
                          </div>
                          <div>
                            <div className="font-medium text-[#112D4E]">{student.name}</div>
                            <div className="text-xs text-gray-500">{student.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="text-center py-4 px-4">
                        <span className="font-medium text-[#3F72AF]">{student.rollNumber}</span>
                      </td>
                      <td className="text-center py-4 px-4">
                        <span className={`font-bold ${getPerformanceColor(student.engagement)}`}>
                          {student.engagement}%
                        </span>
                      </td>
                      <td className="text-center py-4 px-4">
                        <span className={`font-bold ${getPerformanceColor(student.attendance)}`}>
                          {student.attendance}%
                        </span>
                      </td>
                      <td className="text-center py-4 px-4">
                        <span className={`font-bold ${getPerformanceColor(student.performance)}`}>
                          {student.performance}%
                        </span>
                      </td>
                      <td className="text-center py-4 px-4">
                        <i className={getTrendIcon(student.trend)}></i>
                      </td>
                      <td className="text-center py-4 px-4">
                        <button 
                          onClick={() => handleViewStudent(student)}
                          className="text-[#3F72AF] hover:text-[#2e5a87] transition-colors"
                          title="View performance chart"
                        >
                          <i className="fas fa-eye"></i>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}

export default SmartAnalytics;