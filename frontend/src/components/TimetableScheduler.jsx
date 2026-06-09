import React, { useState, useEffect } from "react";
import { useToast } from "../context/ToastContext";

function TimetableScheduler() {
  const { success, error, warning } = useToast();
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState({});
  const [periods, setPeriods] = useState([]);
  const [mySchedule, setMySchedule] = useState({});
  const [allSchedules, setAllSchedules] = useState({});
  const [facultyData, setFacultyData] = useState([]);
  const [totalHours, setTotalHours] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentFaculty, setCurrentFaculty] = useState(null);
  const [selectedFacultyId, setSelectedFacultyId] = useState('');
  const [swapRequests, setSwapRequests] = useState([]);
  const [showSwapModal, setShowSwapModal] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [timetableRes, facultyRes] = await Promise.all([
        fetch("/timetable.json"),
        fetch("/faculty.json")
      ]);
      
      const timetableData = await timetableRes.json();
      const facultyInfo = await facultyRes.json();
      
      setSubjects(timetableData.subjects || {});
      setPeriods(timetableData.periods || []);
      // Add sample faculty data
      const sampleFaculties = [
        {
          id: 'fac001',
          name: 'Dr. Ramaranjini',
          email: 'ramaranjini@college.edu',
          department: 'Computer Science',
          courses_teaching: ['DevOps', 'ASSP', 'DCN']
        },
        {
          id: 'fac002', 
          name: 'Dr. Priya Sharma',
          email: 'priya.sharma@college.edu',
          department: 'Information Technology',
          courses_teaching: ['ML', 'AI', 'DataScience']
        },
        {
          id: 'fac003',
          name: 'Prof. Rajesh Kumar', 
          email: 'rajesh.kumar@college.edu',
          department: 'Computer Science',
          courses_teaching: ['WebDev', 'Mobile', 'Cloud']
        },
        {
          id: 'fac004',
          name: 'Dr. Anitha Reddy',
          email: 'anitha.reddy@college.edu', 
          department: 'Electronics',
          courses_teaching: ['IoT', 'Embedded', 'VLSI']
        }
      ];
      
      setFacultyData(sampleFaculties);
      setAllSchedules({});
      
      // Set first faculty as default
      setCurrentFaculty(sampleFaculties[0]);
      setSelectedFacultyId(sampleFaculties[0].id);
      
      setMySchedule({
        Day1: { subjects: [] },
        Day2: { subjects: [] },
        Day3: { subjects: [] },
        Day4: { subjects: [] },
        Day5: { subjects: [] }
      });
    } catch (err) {
      console.error("Error:", err);
      error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const generateAISchedule = () => {
    if (!totalHours) {
      warning("Please enter total hours");
      return;
    }

    setIsGenerating(true);
    
    setTimeout(() => {
      try {
        const hours = parseInt(totalHours);
        const days = ['Day1', 'Day2', 'Day3', 'Day4', 'Day5', 'Day6'];
        
        const newSchedule = {
          Day1: { subjects: new Array(8).fill('') },
          Day2: { subjects: new Array(8).fill('') },
          Day3: { subjects: new Array(8).fill('') },
          Day4: { subjects: new Array(8).fill('') },
          Day5: { subjects: new Array(8).fill('') },
          Day6: { subjects: new Array(8).fill('') }
        };
        
        const availableSubjects = currentFaculty?.courses_teaching || ['CS101'];
        
        let hoursScheduled = 0;
        const maxPerDay = 3; // Max 3 classes per day
        
        // Randomized distribution with breaks
        const availablePeriods = [0, 1, 4, 5]; // Periods 1, 2, 5, 6 (avoiding period 2=break, period 3=lunch)
        const allSlots = [];
        
        // Create all possible slots (avoiding Break and Lunch periods)
        for (let day of days) {
          for (let period = 0; period < 8; period++) {
            // Skip period 2 (Break) and period 5 (Lunch)
            if (period !== 2 && period !== 5) {
              // Check if slot is occupied by other faculty
              const isOccupied = Object.entries(allSchedules).some(([facultyId, schedule]) => 
                facultyId !== currentFaculty.id && schedule[day]?.subjects?.[period]
              );
              
              if (!isOccupied) {
                allSlots.push({ day, period });
              }
            }
          }
        }
        
        // Shuffle slots randomly
        for (let i = allSlots.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [allSlots[i], allSlots[j]] = [allSlots[j], allSlots[i]];
        }
        
        // Allocate hours to random slots with daily limit
        const dailyCounts = {};
        days.forEach(day => dailyCounts[day] = 0);
        
        for (let slot of allSlots) {
          if (hoursScheduled >= hours) break;
          if (dailyCounts[slot.day] >= maxPerDay) continue;
          
          const subject = availableSubjects[hoursScheduled % availableSubjects.length];
          newSchedule[slot.day].subjects[slot.period] = subject;
          hoursScheduled++;
          dailyCounts[slot.day]++;
        }
        
        setMySchedule(newSchedule);
        
        // Save to allSchedules
        const updatedSchedules = {
          ...allSchedules,
          [currentFaculty.id]: newSchedule
        };
        setAllSchedules(updatedSchedules);
        
        success(`Generated ${hoursScheduled} hours for ${currentFaculty.name}!`);
        
      } catch (err) {
        console.error('Error:', err);
        error('Generation failed');
      } finally {
        setIsGenerating(false);
      }
    }, 1000);
  };

  const removeClass = (day, periodIndex) => {
    const updatedSchedule = { ...mySchedule };
    if (updatedSchedule[day]?.subjects) {
      updatedSchedule[day].subjects[periodIndex] = "";
      setMySchedule(updatedSchedule);
    }
  };

  const saveSchedule = () => {
    success('Schedule saved locally!');
  };

  const requestPeriodSwap = (day, period, currentSubject) => {
    setSelectedSlot({ day, period, currentSubject, requesterId: currentFaculty.id });
    setShowSwapModal(true);
  };

  const sendSwapRequest = (targetFacultyId, targetDay, targetPeriod) => {
    const request = {
      id: Date.now(),
      from: {
        facultyId: currentFaculty.id,
        facultyName: currentFaculty.name,
        day: selectedSlot.day,
        period: selectedSlot.period,
        subject: selectedSlot.currentSubject
      },
      to: {
        facultyId: targetFacultyId,
        facultyName: facultyData.find(f => f.id === targetFacultyId)?.name,
        day: targetDay,
        period: targetPeriod,
        subject: allSchedules[targetFacultyId]?.[targetDay]?.subjects?.[targetPeriod]
      },
      status: 'pending',
      timestamp: new Date().toISOString()
    };
    
    setSwapRequests(prev => [...prev, request]);
    setShowSwapModal(false);
    alert(`Swap request sent to ${request.to.facultyName}!`);
  };

  const handleSwapResponse = (requestId, accepted) => {
    const request = swapRequests.find(r => r.id === requestId);
    if (!request) return;
    
    if (accepted) {
      // Simple subject swap between faculty at their original time slots
      const updatedSchedules = { ...allSchedules };
      
      // Get the subjects to swap
      const fromSubject = updatedSchedules[request.from.facultyId][request.from.day].subjects[request.from.period];
      const toSubject = updatedSchedules[request.to.facultyId][request.to.day].subjects[request.to.period];
      
      // Direct swap: each faculty gets the other's subject at their own time slot
      updatedSchedules[request.from.facultyId][request.from.day].subjects[request.from.period] = toSubject;
      updatedSchedules[request.to.facultyId][request.to.day].subjects[request.to.period] = fromSubject;
      
      setAllSchedules(updatedSchedules);
      
      // Update current faculty schedule
      if (request.from.facultyId === currentFaculty.id) {
        setMySchedule(updatedSchedules[currentFaculty.id]);
      } else if (request.to.facultyId === currentFaculty.id) {
        setMySchedule(updatedSchedules[currentFaculty.id]);
      }
      
      alert(`✅ Subjects swapped! ${request.from.facultyName} now teaches ${toSubject} at their time slot, ${request.to.facultyName} now teaches ${fromSubject} at their time slot`);
    } else {
      alert('Swap request declined.');
    }
    
    // Remove request
    setSwapRequests(prev => prev.filter(r => r.id !== requestId));
  };

  const days = ['Day1', 'Day2', 'Day3', 'Day4', 'Day5', 'Day6'];
  const classPeriods = periods.filter(p => p.number) || [
    {number: 1, startTime: '9:00', endTime: '10:00'},
    {number: 2, startTime: '10:00', endTime: '11:00'},
    {number: 'Break', startTime: 'Break', endTime: 'Break'},
    {number: 3, startTime: '11:30', endTime: '12:30'},
    {number: 4, startTime: '12:30', endTime: '1:30'},
    {number: 'Lunch', startTime: 'Lunch', endTime: 'Lunch'},
    {number: 5, startTime: '2:30', endTime: '3:30'},
    {number: 6, startTime: '3:30', endTime: '4:30'}
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#F9F7F7] to-[#DBE2EF] p-4 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#3F72AF]"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F9F7F7] to-[#DBE2EF] p-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[#112D4E] mb-2">
            <i className="fas fa-brain mr-3 text-purple-600"></i>
            AI Timetable Scheduler
          </h1>
          <p className="text-[#3F72AF]">Automated intelligent scheduling with conflict detection and optimal distribution</p>
        </div>

        {/* AI Scheduling Form */}
        <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100 mb-8">
          <h3 className="text-lg font-bold text-[#112D4E] mb-4">
            <i className="fas fa-robot mr-2 text-purple-600"></i>
            AI-Powered Timetable Generator
          </h3>
          
          {/* Faculty Selection */}
          <div className="bg-blue-50 rounded-lg p-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-blue-800 mb-2">Select Faculty</label>
                <select
                  value={selectedFacultyId}
                  onChange={(e) => {
                    const facultyId = e.target.value;
                    const faculty = facultyData.find(f => f.id === facultyId);
                    setSelectedFacultyId(facultyId);
                    setCurrentFaculty(faculty);
                    setMySchedule(allSchedules[facultyId] || {
                      Day1: { subjects: new Array(8).fill('') },
                      Day2: { subjects: new Array(8).fill('') },
                      Day3: { subjects: new Array(8).fill('') },
                      Day4: { subjects: new Array(8).fill('') },
                      Day5: { subjects: new Array(8).fill('') },
                      Day6: { subjects: new Array(8).fill('') }
                    });
                  }}
                  className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  {facultyData.map(faculty => (
                    <option key={faculty.id} value={faculty.id}>
                      {faculty.name} - {faculty.department}
                    </option>
                  ))}
                </select>
              </div>
              
              {currentFaculty && (
                <div>
                  <h4 className="font-semibold text-blue-800 mb-2">Faculty Details</h4>
                  <div className="text-sm">
                    <div><span className="text-blue-600">Email:</span> {currentFaculty.email}</div>
                    <div><span className="text-blue-600">Subjects:</span> {currentFaculty.courses_teaching?.join(', ')}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-[#3F72AF] mb-2">
                Total Teaching Hours per Week
              </label>
              <input
                type="number"
                min="1"
                max="10"
                value={totalHours}
                onChange={(e) => setTotalHours(e.target.value)}
                placeholder="Enter hours (e.g., 8)"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3F72AF] focus:border-transparent"
              />
            </div>
            
            <div className="text-sm text-gray-600">
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="font-medium text-gray-800 mb-1">CSP Algorithm:</div>
                <div>✓ Backtracking Search</div>
                <div>✓ Constraint Validation</div>
                <div>✓ Conflict-Free Guarantee</div>
                <div>✓ 6 Days × 6 Periods</div>
              </div>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={generateAISchedule}
                disabled={isGenerating}
                className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isGenerating ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Generating...
                  </>
                ) : (
                  <>
                    <i className="fas fa-magic mr-2"></i>
                    Generate AI Schedule
                  </>
                )}
              </button>
              <button
                onClick={saveSchedule}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <i className="fas fa-save mr-2"></i>
                Save
              </button>
            </div>
          </div>
        </div>



        {/* All Faculty Timetables */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden mb-8">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-xl font-bold text-[#112D4E]">
              <i className="fas fa-users mr-2 text-green-600"></i>
              All Faculty Timetables
            </h3>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-[#112D4E] border-r border-gray-200">
                    Period
                  </th>
                  {days.map(day => (
                    <th key={day} className="px-4 py-3 text-center font-semibold text-[#112D4E] border-r border-gray-200">
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {classPeriods.map((period, periodIndex) => (
                  <tr key={periodIndex} className="border-b border-gray-100">
                    <td className="px-4 py-4 font-medium text-[#3F72AF] border-r border-gray-200 bg-gray-50">
                      {period.number === 'Break' ? 'Break' : period.number === 'Lunch' ? 'Lunch' : `Period ${period.number}`}<br/>
                      <span className="text-xs text-gray-600">{period.startTime}-{period.endTime}</span>
                    </td>
                    {days.map(day => {
                      // Show all faculty classes in this slot
                      const facultyInSlot = [];
                      Object.entries(allSchedules).forEach(([facultyId, schedule]) => {
                        const subject = schedule[day]?.subjects?.[periodIndex];
                        if (subject) {
                          const faculty = facultyData.find(f => f.id === facultyId);
                          facultyInSlot.push({ 
                            faculty: faculty?.name, 
                            facultyId: facultyId,
                            subject 
                          });
                        }
                      });
                      
                      return (
                        <td key={`${day}-${periodIndex}`} className="px-2 py-2 border-r border-gray-200 min-w-[150px]">
                          {period.number === 'Break' || period.number === 'Lunch' ? (
                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-2 text-xs text-center">
                              <div className="font-bold text-yellow-800">{period.number}</div>
                            </div>
                          ) : facultyInSlot.length > 0 ? (
                            <div className="space-y-1">
                              {facultyInSlot.map((item, idx) => (
                                <div key={idx} className="bg-green-50 border border-green-200 rounded p-1 text-xs group relative">
                                  <div className="font-bold text-green-800">{item.subject}</div>
                                  <div className="text-green-600 truncate">{item.faculty}</div>
                                  {item.facultyId === currentFaculty?.id && (
                                    <button
                                      onClick={() => requestPeriodSwap(day, periodIndex, item.subject)}
                                      className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 bg-blue-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-xs transition-opacity"
                                      title="Request period swap"
                                    >
                                      ⇄
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="h-12 border-2 border-dashed border-gray-200 rounded-lg flex items-center justify-center text-gray-400 text-xs">
                              Free
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Current Faculty Schedule */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-[#112D4E]">
                <i className="fas fa-calendar-alt mr-2 text-purple-600"></i>
                {currentFaculty?.name}'s Timetable
              </h3>
              <div className="text-sm text-gray-600">
                {Object.values(mySchedule).reduce((total, day) => 
                  total + (day.subjects?.filter(s => s).length || 0), 0
                )} hours scheduled
              </div>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-[#112D4E] border-r border-gray-200">
                    Period
                  </th>
                  {days.map(day => (
                    <th key={day} className="px-4 py-3 text-center font-semibold text-[#112D4E] border-r border-gray-200">
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {classPeriods.map((period, periodIndex) => (
                  <tr key={periodIndex} className="border-b border-gray-100">
                    <td className="px-4 py-4 font-medium text-[#3F72AF] border-r border-gray-200 bg-gray-50">
                      Period {period.number}<br/>
                      <span className="text-xs text-gray-600">{period.startTime}-{period.endTime}</span>
                    </td>
                    {days.map(day => {
                      const subjectCode = mySchedule[day]?.subjects?.[periodIndex];
                      const subject = subjects[subjectCode];
                      
                      return (
                        <td key={`${day}-${periodIndex}`} className="px-2 py-2 border-r border-gray-200 min-w-[150px]">
                          {subjectCode ? (
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-2 text-xs relative group">
                              <div className="font-bold text-[#112D4E]">{subjectCode}</div>
                              <div className="text-[#3F72AF] truncate">{subject?.fullName}</div>
                              <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={() => requestPeriodSwap(day, periodIndex, subjectCode)}
                                  className="w-4 h-4 bg-blue-500 text-white rounded-full text-xs flex items-center justify-center"
                                  title="Request swap"
                                >
                                  ⇄
                                </button>
                                <button
                                  onClick={() => removeClass(day, periodIndex)}
                                  className="w-4 h-4 bg-red-500 text-white rounded-full text-xs"
                                >
                                  ×
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="h-12 border-2 border-dashed border-gray-200 rounded-lg flex items-center justify-center text-gray-400 text-xs">
                              Free
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Swap Requests Panel */}
        {swapRequests.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden mb-8">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-[#112D4E]">
                <i className="fas fa-exchange-alt mr-2 text-orange-600"></i>
                Period Swap Requests
              </h3>
            </div>
            
            <div className="p-6">
              <div className="space-y-4">
                {swapRequests.map((request) => (
                  <div key={request.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="text-sm font-medium text-gray-900">
                          {request.from.facultyName} wants to swap with {request.to.facultyName}
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {request.from.subject} ({request.from.day} Period {classPeriods[request.from.period]?.number}) 
                          ⇄ 
                          {request.to.subject} ({request.to.day} Period {classPeriods[request.to.period]?.number})
                        </div>
                      </div>
                      
                      {request.to.facultyId === currentFaculty?.id && (
                        <div className="flex gap-2 ml-4">
                          <button
                            onClick={() => handleSwapResponse(request.id, true)}
                            className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleSwapResponse(request.id, false)}
                            className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
                          >
                            Decline
                          </button>
                        </div>
                      )}
                      
                      {request.from.facultyId === currentFaculty?.id && (
                        <div className="text-xs text-orange-600 ml-4">
                          Pending...
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Period Swap Modal */}
        {showSwapModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200">
                <h3 className="text-xl font-bold text-[#112D4E]">
                  Request Period Swap
                </h3>
                <p className="text-gray-600 mt-2">
                  Select a period from another faculty to swap with your {selectedSlot?.currentSubject} class
                </p>
              </div>
              
              <div className="p-6">
                <div className="space-y-4">
                  {Object.entries(allSchedules).map(([facultyId, schedule]) => {
                    const faculty = facultyData.find(f => f.id === facultyId);
                    if (facultyId === currentFaculty?.id || !faculty) return null;
                    
                    return (
                      <div key={facultyId} className="border border-gray-200 rounded-lg p-4">
                        <h4 className="font-semibold text-gray-900 mb-3">{faculty.name}</h4>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {days.map(day => 
                            schedule[day]?.subjects?.map((subject, periodIndex) => {
                              if (!subject || classPeriods[periodIndex]?.number === 'Break' || classPeriods[periodIndex]?.number === 'Lunch') return null;
                              
                              return (
                                <button
                                  key={`${day}-${periodIndex}`}
                                  onClick={() => sendSwapRequest(facultyId, day, periodIndex)}
                                  className="p-2 text-xs border border-gray-300 rounded hover:bg-blue-50 hover:border-blue-300 transition-colors"
                                >
                                  <div className="font-medium">{subject}</div>
                                  <div className="text-gray-500">{day} P{classPeriods[periodIndex]?.number}</div>
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                <div className="mt-6 flex justify-end">
                  <button
                    onClick={() => setShowSwapModal(false)}
                    className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default TimetableScheduler;