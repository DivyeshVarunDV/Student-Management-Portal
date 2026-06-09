import React, { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useSearchParams } from "react-router-dom";
import { useToast } from "../context/ToastContext";

function SmartClassroom() {
  const { success, error, warning, info } = useToast();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || "whiteboard");
  const [isRecording, setIsRecording] = useState(false);
  const [attendanceMode, setAttendanceMode] = useState("manual");
  const [pollActive, setPollActive] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState(["", "", "", ""]);

  const [classroomControls, setClassroomControls] = useState({
    projector: false,
    lights: 85,
    temperature: 22,
    microphone: false,
    camera: false
  });

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Whiteboard state
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentTool, setCurrentTool] = useState('pen');
  const [currentColor, setCurrentColor] = useState('#000000');
  const [lineWidth, setLineWidth] = useState(2);
  
  // Recording state
  const [isRecordingSession, setIsRecordingSession] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [recordedChunks, setRecordedChunks] = useState([]);
  const [transcript, setTranscript] = useState('');
  const [summary, setSummary] = useState('');
  const [sessionDuration, setSessionDuration] = useState(0);
  const [recordingStartTime, setRecordingStartTime] = useState(null);
  const [selectedLanguage, setSelectedLanguage] = useState('en-US');
  const [transcriptionMode, setTranscriptionMode] = useState('single'); // 'single', 'english-tamil', 'english-hindi'
  const [activeRecognitions, setActiveRecognitions] = useState([]);
  const [showQRCodes, setShowQRCodes] = useState(false);
  const [qrCodes, setQRCodes] = useState([]);
  const [geoFencing, setGeoFencing] = useState({
    enabled: false,
    classroomLat: 12.9716,
    classroomLng: 77.5946,
    radius: 50, // meters
    currentLocation: null
  });
  const [notifications, setNotifications] = useState([]);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    fetchStudents();
    checkUpcomingClasses();
    
    // Update time every minute and check for upcoming classes
    const interval = setInterval(() => {
      setCurrentTime(new Date());
      checkUpcomingClasses();
    }, 60000);
    
    return () => clearInterval(interval);
  }, [activeTab]);

  const checkUpcomingClasses = async () => {
    try {
      // Mock timetable data - in real app, fetch from API
      const mockTimetable = {
        Monday: [
          { subject: 'DevOps', time: '09:00', duration: 60, faculty: 'Dr. Ramaranjini' },
          { subject: 'ASSP', time: '11:30', duration: 60, faculty: 'Dr. Ramaranjini' },
          { subject: 'ML', time: '14:30', duration: 60, faculty: 'Dr. Priya Sharma' }
        ],
        Tuesday: [
          { subject: 'DCN', time: '10:00', duration: 60, faculty: 'Dr. Ramaranjini' },
          { subject: 'AI', time: '15:30', duration: 60, faculty: 'Dr. Priya Sharma' }
        ]
      };
      
      const now = new Date();
      const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' });
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      const currentTimeMinutes = currentHour * 60 + currentMinute;
      
      const todayClasses = mockTimetable[currentDay] || [];
      
      todayClasses.forEach(classItem => {
        const [classHour, classMinute] = classItem.time.split(':').map(Number);
        const classTimeMinutes = classHour * 60 + classMinute;
        const timeDiff = classTimeMinutes - currentTimeMinutes;
        
        // Notify 15 minutes before class
        if (timeDiff === 15) {
          showNotification({
            id: Date.now(),
            type: 'upcoming',
            title: 'Upcoming Class',
            message: `${classItem.subject} class starts in 15 minutes at ${classItem.time}`,
            faculty: classItem.faculty,
            time: classItem.time
          });
        }
        
        // Notify 5 minutes before class
        if (timeDiff === 5) {
          showNotification({
            id: Date.now() + 1,
            type: 'urgent',
            title: 'Class Starting Soon',
            message: `${classItem.subject} class starts in 5 minutes!`,
            faculty: classItem.faculty,
            time: classItem.time
          });
        }
        
        // Notify when class starts
        if (timeDiff === 0) {
          showNotification({
            id: Date.now() + 2,
            type: 'active',
            title: 'Class Started',
            message: `${classItem.subject} class is now in session`,
            faculty: classItem.faculty,
            time: classItem.time
          });
        }
      });
    } catch (error) {
      console.error('Error checking upcoming classes:', error);
    }
  };

  const showNotification = (notification) => {
    setNotifications(prev => [notification, ...prev.slice(0, 4)]); // Keep only 5 notifications
    
    // Browser notification
    if (Notification.permission === 'granted') {
      new Notification(notification.title, {
        body: notification.message,
        icon: '/favicon.ico'
      });
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          new Notification(notification.title, {
            body: notification.message,
            icon: '/favicon.ico'
          });
        }
      });
    }
    
    // Auto-remove notification after 10 seconds
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== notification.id));
    }, 10000);
  };

  const dismissNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const fetchStudents = async () => {
    try {
      const response = await fetch('/students_data.json');
      const data = await response.json();
      
      const studentsWithAttendance = data.students.map(student => ({
        id: student.id || student.rollNumber,
        name: student.name,
        rollNumber: student.rollNumber,
        present: Math.random() > 0.2,
        engagement: Math.floor(Math.random() * 30) + 70,
        email: student.email
      }));
      
      setStudents(studentsWithAttendance);
    } catch (err) {
      console.error('Error fetching students:', err);
      error('Failed to load student data');
    } finally {
      setLoading(false);
    }
  };

  const toggleControl = (control) => {
    setClassroomControls(prev => ({
      ...prev,
      [control]: !prev[control]
    }));
    const newState = !classroomControls[control];
    info(`${control.charAt(0).toUpperCase() + control.slice(1)} ${newState ? 'enabled' : 'disabled'}`);
  };

  const adjustControl = (control, value) => {
    setClassroomControls(prev => ({
      ...prev,
      [control]: value
    }));
    info(`${control.charAt(0).toUpperCase() + control.slice(1)} set to ${value}${control === 'temperature' ? '°C' : control === 'lights' ? '%' : ''}`);
  };

  const startPoll = () => {
    if (pollQuestion.trim() && pollOptions.some(opt => opt.trim())) {
      setPollActive(true);
      success('Poll started successfully!');
    } else {
      warning('Please enter a question and at least one option.');
    }
  };

  const endPoll = () => {
    setPollActive(false);
    setPollQuestion("");
    setPollOptions(["", "", "", ""]);
    success('Poll ended successfully!');
  };

  const handleAttendanceScan = () => {
    if (attendanceMode === 'facial') {
      startFacialRecognition();
    } else if (attendanceMode === 'qr') {
      startQRScan();
    } else {
      info('Manual mode: Click on individual students to mark attendance');
    }
  };

  const startFacialRecognition = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      info('Facial recognition started! Simulating attendance marking...');
      
      // Simulate facial recognition after 3 seconds
      setTimeout(() => {
        const randomStudents = students.slice(0, Math.floor(Math.random() * 5) + 3);
        randomStudents.forEach(student => {
          markAttendance(student.id, true);
        });
        stream.getTracks().forEach(track => track.stop());
        success(`Facial recognition complete! Marked ${randomStudents.length} students present.`);
      }, 3000);
    } catch (err) {
      error('Camera access denied. Please allow camera permissions.');
    }
  };

  const startQRScan = () => {
    // Generate QR codes for all students
    const codes = students.map(student => ({
      id: student.id,
      name: student.name,
      rollNumber: student.rollNumber,
      qrData: `ATTENDANCE:${student.id}:${student.rollNumber}:${Date.now()}`,
      scanned: false
    }));
    
    setQRCodes(codes);
    setShowQRCodes(true);
    success('QR codes generated! Students can now scan their individual QR codes.');
  };

  const handleQRScan = (studentId) => {
    if (geoFencing.enabled) {
      checkLocationAndMarkAttendance(studentId);
    } else {
      markAttendance(studentId, true);
      setQRCodes(prev => prev.map(qr => 
        qr.id === studentId ? { ...qr, scanned: true } : qr
      ));
    }
  };

  const checkLocationAndMarkAttendance = (studentId) => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const distance = calculateDistance(
            position.coords.latitude,
            position.coords.longitude,
            geoFencing.classroomLat,
            geoFencing.classroomLng
          );
          
          if (distance <= geoFencing.radius) {
            markAttendance(studentId, true);
            setQRCodes(prev => prev.map(qr => 
              qr.id === studentId ? { ...qr, scanned: true } : qr
            ));
            success(`Attendance marked! You are ${Math.round(distance)}m from classroom.`);
          } else {
            warning(`You are ${Math.round(distance)}m away from classroom. Must be within ${geoFencing.radius}m to mark attendance.`);
          }
        },
        (err) => {
          error('Location access denied. Cannot verify attendance without location.');
        }
      );
    } else {
      error('Geolocation not supported by this browser.');
    }
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lon2-lon1) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; // Distance in meters
  };

  const closeQRCodes = () => {
    setShowQRCodes(false);
    setQRCodes([]);
    info('QR code scanner closed');
  };

  const markAttendance = (studentId, isPresent) => {
    const student = students.find(s => s.id === studentId);
    setStudents(prevStudents => 
      prevStudents.map(student => 
        student.id === studentId 
          ? { ...student, present: isPresent }
          : student
      )
    );
    if (student) {
      info(`${student.name} marked as ${isPresent ? 'present' : 'absent'}`);
    }
  };

  const toggleStudentAttendance = (studentId) => {
    const student = students.find(s => s.id === studentId);
    markAttendance(studentId, !student.present);
  };

  const handleWhiteboardAction = (action) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    
    switch(action) {
      case 'Pen Tool':
        setCurrentTool('pen');
        setCurrentColor('#000000');
        info('Pen tool selected');
        break;
      case 'Highlighter':
        setCurrentTool('highlighter');
        setCurrentColor('#ffff00');
        info('Highlighter selected');
        break;
      case 'Eraser':
        setCurrentTool('eraser');
        info('Eraser selected');
        break;
      case 'Clear All':
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          success('Whiteboard cleared');
        }
        break;
    }
  };

  const startDrawing = (e) => {
    setIsDrawing(true);
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const ctx = canvas.getContext('2d');
    
    if (currentTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 20;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = currentColor;
      ctx.lineWidth = currentTool === 'highlighter' ? 8 : lineWidth;
      ctx.globalAlpha = currentTool === 'highlighter' ? 0.5 : 1;
    }
    
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    }
  }, [activeTab]);

  // Recording functions
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: true, 
        video: true 
      });
      
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };
      
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/mp4' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `session_${new Date().toISOString().slice(0,19)}.mp4`;
        a.click();
        success('Recording saved as MP4 file!');
      };
      
      setMediaRecorder(recorder);
      setRecordedChunks(chunks);
      recorder.start();
      setIsRecordingSession(true);
      setRecordingStartTime(Date.now());
      window.isCurrentlyRecording = true;
      
      // Start AI transcription immediately
      startTranscription();
      
      success('Recording started! Audio and video being captured.');
      
    } catch (err) {
      console.error('Recording error:', err);
      error('Could not access camera/microphone. Please allow permissions.');
    }
  };
  
  const stopRecording = () => {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop();
      mediaRecorder.stream.getTracks().forEach(track => track.stop());
      setIsRecordingSession(false);
      setSessionDuration(0);
      window.isCurrentlyRecording = false;
      
      // Stop speech recognition
      if (window.currentRecognition) {
        try {
          window.currentRecognition.stop();
        } catch (e) {
          console.log('Recognition already stopped');
        }
        window.currentRecognition = null;
      }
      
      success('Recording stopped and saved as MP4 file!');
    }
  };
  
  const startTranscription = () => {
    if ('webkitSpeechRecognition' in window) {
      if (transcriptionMode === 'single') {
        startSingleLanguageRecognition();
      } else {
        startDualLanguageRecognition();
      }
    } else {
      warning('Speech recognition not supported in this browser');
    }
  };

  const startSingleLanguageRecognition = () => {
    const recognition = new window.webkitSpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = selectedLanguage;
    
    recognition.onresult = (event) => {
      let finalTranscript = '';
      
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript + ' ';
        }
      }
      
      if (finalTranscript) {
        setTranscript(prev => prev + finalTranscript);
      }
    };
    
    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      if (event.error !== 'no-speech') {
        warning(`Speech recognition error: ${event.error}`);
      }
    };
    
    recognition.onend = () => {
      if (window.isCurrentlyRecording) {
        setTimeout(() => {
          try {
            recognition.start();
          } catch (e) {
            console.log('Restarting recognition...');
          }
        }, 100);
      }
    };
    
    try {
      recognition.start();
      window.currentRecognition = recognition;
      info(`Single language transcription started (${getLanguageName(selectedLanguage)})`);
    } catch (e) {
      error('Failed to start speech recognition');
    }
  };

  const startDualLanguageRecognition = () => {
    const recognition = new window.webkitSpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US'; // Always use English for dual language mode
    
    recognition.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          const transcript = event.results[i][0].transcript;
          setTranscript(prev => prev + transcript + ' ');
        }
      }
    };
    
    recognition.onerror = (event) => {
      if (event.error !== 'no-speech') {
        console.error('Recognition error:', event.error);
      }
    };
    
    recognition.onend = () => {
      if (window.isCurrentlyRecording) {
        setTimeout(() => {
          try {
            recognition.start();
          } catch (e) {
            console.log('Restarting recognition...');
          }
        }, 100);
      }
    };
    
    try {
      recognition.start();
      window.currentRecognition = recognition;
      info(`Dual language transcription started (${transcriptionMode.replace('-', ' + ').toUpperCase()}) - Output in English`);
    } catch (e) {
      error('Failed to start speech recognition');
    }
  };

  const generateSummary = async (text) => {
    if (!text || text.trim().length < 20) {
      warning('Not enough content to summarize');
      return;
    }

    setSummary('Generating summary...');
    
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer YOUR_OPENAI_API_KEY'
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [{
            role: 'user',
            content: `Summarize this transcript into 3-5 key bullet points:\n\n${text}`
          }],
          max_tokens: 300,
          temperature: 0.3
        })
      });

      if (!response.ok) {
        throw new Error('API request failed');
      }

      const data = await response.json();
      const aiSummary = data.choices[0].message.content;
      setSummary(aiSummary);
      
    } catch (error) {
      console.error('AI summarization failed:', error);
      // Fallback to simple summarization
      const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
      const keyPoints = sentences.slice(0, 3).map(s => `• ${s.trim()}`);
      setSummary(keyPoints.join('\n') || '• Unable to generate summary');
      warning('AI summarization unavailable, using basic summary');
    }
  };

  const getLanguageName = (langCode) => {
    const names = {
      'en-US': 'English (US)',
      'en-GB': 'English (UK)',
      'hi-IN': 'Hindi',
      'ta-IN': 'Tamil',
      'te-IN': 'Telugu',
      'ml-IN': 'Malayalam',
      'kn-IN': 'Kannada',
      'es-ES': 'Spanish',
      'fr-FR': 'French',
      'de-DE': 'German',
      'ja-JP': 'Japanese',
      'ko-KR': 'Korean',
      'zh-CN': 'Chinese',
      'ar-SA': 'Arabic'
    };
    return names[langCode] || langCode;
  };
  
  // Timer for recording duration
  useEffect(() => {
    let interval;
    if (isRecordingSession && recordingStartTime) {
      interval = setInterval(() => {
        setSessionDuration(Math.floor((Date.now() - recordingStartTime) / 1000));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRecordingSession, recordingStartTime]);

  const handleRecordingToggle = () => {
    setIsRecording(!isRecording);
    if (isRecording) {
      success('Recording stopped');
    } else {
      success('Recording started');
    }
  };

  const handleScreenShare = () => {
    success('Screen sharing started');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f3f1ff] to-[#e8e3ff] p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 md:mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-[#49279a] mb-2">Smart Classroom</h1>
              <p className="text-[#a091f4] text-sm md:text-base">Interactive classroom management and control</p>
            </div>
            <div className="text-left md:text-right">
              <div className="text-base md:text-lg font-semibold text-[#49279a]">
                {currentTime.toLocaleTimeString('en-US', { 
                  hour: '2-digit', 
                  minute: '2-digit',
                  hour12: true 
                })}
              </div>
              <div className="text-xs md:text-sm text-[#a091f4]">
                {currentTime.toLocaleDateString('en-US', { 
                  weekday: 'long',
                  month: 'short',
                  day: 'numeric'
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Notifications */}
        {notifications.length > 0 && (
          <div className="fixed top-4 right-4 z-40 space-y-2">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`max-w-sm p-4 rounded-lg shadow-lg border-l-4 bg-white animate-in slide-in-from-right-5 duration-300 ${
                  notification.type === 'urgent' ? 'border-red-500' :
                  notification.type === 'active' ? 'border-green-500' :
                  'border-blue-500'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className={`font-semibold text-sm ${
                      notification.type === 'urgent' ? 'text-red-800' :
                      notification.type === 'active' ? 'text-green-800' :
                      'text-blue-800'
                    }`}>
                      <i className={`fas ${
                        notification.type === 'urgent' ? 'fa-exclamation-triangle' :
                        notification.type === 'active' ? 'fa-play-circle' :
                        'fa-clock'
                      } mr-2`}></i>
                      {notification.title}
                    </div>
                    <div className="text-gray-700 text-sm mt-1">
                      {notification.message}
                    </div>
                    <div className="text-xs text-gray-500 mt-2">
                      {notification.faculty} • {notification.time}
                    </div>
                  </div>
                  <button
                    onClick={() => dismissNotification(notification.id)}
                    className="text-gray-400 hover:text-gray-600 ml-2"
                  >
                    <i className="fas fa-times"></i>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab Navigation */}
        <div className="mb-6 md:mb-8">
          <div className="bg-gray-100 p-2 rounded-2xl flex overflow-x-auto gap-2">
            {[
              { id: "whiteboard", label: "Whiteboard", icon: "fas fa-chalkboard" },
              { id: "attendance", label: "Attendance", icon: "fas fa-user-check" },
              { id: "polling", label: "Polling", icon: "fas fa-poll" },
              { id: "recording", label: "Recording", icon: "fas fa-video" },
              { id: "controls", label: "Controls", icon: "fas fa-sliders-h" }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? "bg-[#a091f4] text-white shadow-md"
                    : "text-gray-600 hover:text-[#a091f4] hover:bg-white/50"
                }`}
              >
                <i className={`${tab.icon} text-sm`}></i>
                <span className="text-sm">{tab.label}</span>
              </button>
            ))}
          </div>

        <div className="bg-white rounded-2xl shadow-lg border border-gray-100">
          <div className="p-4 md:p-6">
            {/* Digital Whiteboard Tab */}
            {activeTab === "whiteboard" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <h3 className="text-lg md:text-xl font-bold text-[#49279a]">Digital Whiteboard</h3>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={handleRecordingToggle}
                      className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                        isRecording
                          ? "bg-red-500 text-white"
                          : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                      }`}
                    >
                      <i className={`fas ${isRecording ? "fa-stop" : "fa-record-vinyl"} mr-2`}></i>
                      {isRecording ? "Stop Recording" : "Start Recording"}
                    </button>
                    <button 
                      onClick={handleScreenShare}
                      className="px-4 py-2 bg-[#a091f4] text-white rounded-lg hover:bg-[#8b7ae8] transition-colors"
                    >
                      <i className="fas fa-share-square mr-2"></i>
                      Share Screen
                    </button>
                  </div>
                </div>
                
                <div className="relative bg-white rounded-lg border-2 border-gray-300 overflow-hidden">
                  <canvas
                    ref={canvasRef}
                    className="w-full h-96 cursor-crosshair"
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                  />
                  <div className="absolute top-4 right-4 flex gap-2">
                    <input
                      type="color"
                      value={currentColor}
                      onChange={(e) => setCurrentColor(e.target.value)}
                      className="w-8 h-8 rounded border-2 border-white shadow-lg"
                      title="Choose color"
                    />
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={lineWidth}
                      onChange={(e) => setLineWidth(parseInt(e.target.value))}
                      className="w-20"
                      title="Line width"
                    />
                  </div>
                </div>

                <div className="flex gap-2 md:gap-4 flex-wrap">
                  <button 
                    onClick={() => handleWhiteboardAction('Pen Tool')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                      currentTool === 'pen' ? 'bg-[#49279a] text-white' : 'bg-[#a091f4] text-white hover:bg-[#49279a]'
                    }`}
                  >
                    <i className="fas fa-pen"></i>
                    Pen Tool
                  </button>
                  <button 
                    onClick={() => handleWhiteboardAction('Highlighter')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                      currentTool === 'highlighter' ? 'bg-[#49279a] text-white' : 'bg-[#a091f4] text-white hover:bg-[#49279a]'
                    }`}
                  >
                    <i className="fas fa-highlighter"></i>
                    Highlighter
                  </button>
                  <button 
                    onClick={() => handleWhiteboardAction('Eraser')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                      currentTool === 'eraser' ? 'bg-[#49279a] text-white' : 'bg-[#a091f4] text-white hover:bg-[#49279a]'
                    }`}
                  >
                    <i className="fas fa-eraser"></i>
                    Eraser
                  </button>
                  <button 
                    onClick={() => handleWhiteboardAction('Clear All')}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
                  >
                    <i className="fas fa-trash"></i>
                    Clear All
                  </button>
                </div>
              </motion.div>
            )}

            {/* Smart Attendance Tab */}
            {activeTab === "attendance" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <h3 className="text-lg md:text-xl font-bold text-[#49279a]">Smart Attendance</h3>
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={attendanceMode}
                      onChange={(e) => setAttendanceMode(e.target.value)}
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3F72AF] focus:border-transparent"
                    >
                      <option value="manual">Manual</option>
                      <option value="facial">Facial Recognition</option>
                      <option value="qr">QR Code</option>
                    </select>
                    <button
                      onClick={() => setGeoFencing(prev => ({ ...prev, enabled: !prev.enabled }))}
                      className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                        geoFencing.enabled
                          ? "bg-green-600 text-white"
                          : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                      }`}
                      title="Toggle geo-fencing"
                    >
                      <i className="fas fa-map-marker-alt mr-2"></i>
                      {geoFencing.enabled ? "Geo ON" : "Geo OFF"}
                    </button>
                    <button 
                      onClick={handleAttendanceScan}
                      className="px-4 py-2 bg-[#a091f4] text-white rounded-lg hover:bg-[#8b7ae8] transition-colors"
                    >
                      <i className="fas fa-camera mr-2"></i>
                      Start Scan
                    </button>
                  </div>
                </div>

                {geoFencing.enabled && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <i className="fas fa-shield-alt text-green-600"></i>
                      <span className="font-semibold text-green-800">Geo-Fencing Active</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-green-600">Classroom:</span>
                        <span className="ml-2 font-medium">{geoFencing.classroomLat.toFixed(4)}, {geoFencing.classroomLng.toFixed(4)}</span>
                      </div>
                      <div>
                        <span className="text-green-600">Radius:</span>
                        <span className="ml-2 font-medium">{geoFencing.radius}m</span>
                      </div>
                      <div>
                        <span className="text-green-600">Status:</span>
                        <span className="ml-2 font-medium text-green-700">Location verification required</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="font-semibold text-[#112D4E] mb-4">Student List</h4>
                    {loading ? (
                      <div className="flex items-center justify-center py-8">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#a091f4]"></div>
                        <span className="ml-2 text-[#a091f4]">Loading students...</span>
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {students.map((student) => (
                          <div key={student.id} className="flex items-center justify-between p-3 bg-white rounded-lg hover:bg-gray-50 transition-colors">
                            <div className="flex items-center gap-3">
                              <button
                                onClick={() => toggleStudentAttendance(student.id)}
                                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                                  student.present 
                                    ? "bg-green-500 border-green-500 text-white" 
                                    : "bg-white border-red-300 hover:border-red-500"
                                }`}
                                title={`Click to mark ${student.present ? 'absent' : 'present'}`}
                              >
                                {student.present && <i className="fas fa-check text-xs"></i>}
                              </button>
                              <div>
                                <span className={`font-medium ${
                                  student.present ? "text-[#49279a]" : "text-gray-400"
                                }`}>{student.name}</span>
                                <div className="text-xs text-gray-500">{student.rollNumber}</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`text-sm font-medium ${
                                student.present ? "text-green-600" : "text-red-600"
                              }`}>
                                {student.present ? "Present" : "Absent"}
                              </span>
                              <span className="text-sm text-[#a091f4]">{student.engagement}%</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="font-semibold text-[#112D4E] mb-4">Attendance Summary</h4>
                    <div className="space-y-4">
                      <div className="flex justify-between">
                        <span className="text-[#a091f4]">Total Students:</span>
                        <span className="font-bold text-[#49279a]">{students.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#a091f4]">Present:</span>
                        <span className="font-bold text-green-600">{students.filter(s => s.present).length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#a091f4]">Absent:</span>
                        <span className="font-bold text-red-600">{students.filter(s => !s.present).length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#a091f4]">Attendance Rate:</span>
                        <span className="font-bold text-[#49279a]">
                          {Math.round((students.filter(s => s.present).length / students.length) * 100)}%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Live Polling Tab */}
            {activeTab === "polling" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <h3 className="text-lg md:text-xl font-bold text-[#49279a]">Live Polling</h3>
                  {pollActive ? (
                    <button
                      onClick={endPoll}
                      className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                    >
                      <i className="fas fa-stop mr-2"></i>
                      End Poll
                    </button>
                  ) : (
                    <button
                      onClick={startPoll}
                      className="px-4 py-2 bg-[#a091f4] text-white rounded-lg hover:bg-[#8b7ae8] transition-colors"
                    >
                      <i className="fas fa-play mr-2"></i>
                      Start Poll
                    </button>
                  )}
                </div>

                {!pollActive ? (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-[#112D4E] mb-2">Poll Question</label>
                      <input
                        type="text"
                        value={pollQuestion}
                        onChange={(e) => setPollQuestion(e.target.value)}
                        placeholder="Enter your poll question..."
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3F72AF] focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[#112D4E] mb-2">Options</label>
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                        {pollOptions.map((option, index) => (
                          <input
                            key={index}
                            type="text"
                            value={option}
                            onChange={(e) => {
                              const newOptions = [...pollOptions];
                              newOptions[index] = e.target.value;
                              setPollOptions(newOptions);
                            }}
                            placeholder={`Option ${index + 1}`}
                            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3F72AF] focus:border-transparent"
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-gray-50 rounded-lg p-6">
                    <h4 className="text-lg font-semibold text-[#112D4E] mb-4">{pollQuestion}</h4>
                    <div className="space-y-3">
                      {pollOptions.filter(opt => opt.trim()).map((option, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-white rounded-lg">
                          <span className="text-[#49279a]">{option}</span>
                          <div className="flex items-center gap-3">
                            <div className="w-32 h-2 bg-gray-200 rounded-full">
                              <div 
                                className="h-full bg-[#a091f4] rounded-full" 
                                style={{ width: `${Math.random() * 100}%` }}
                              ></div>
                            </div>
                            <span className="text-sm font-medium text-[#a091f4]">
                              {Math.floor(Math.random() * 20)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* Live Session Recording Tab */}
            {activeTab === "recording" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <h3 className="text-lg md:text-xl font-bold text-[#49279a]">Live Session Recording</h3>
                  <div className="flex items-center gap-4">
                    {isRecordingSession && (
                      <div className="flex items-center gap-2 text-red-600">
                        <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                        <span className="font-medium">
                          {Math.floor(sessionDuration / 60)}:{(sessionDuration % 60).toString().padStart(2, '0')}
                        </span>
                      </div>
                    )}
                    <button
                      onClick={isRecordingSession ? stopRecording : startRecording}
                      className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                        isRecordingSession
                          ? "bg-red-500 text-white hover:bg-red-600"
                          : "bg-green-600 text-white hover:bg-green-700"
                      }`}
                    >
                      <i className={`fas ${isRecordingSession ? "fa-stop" : "fa-video"} mr-2`}></i>
                      {isRecordingSession ? "Stop Recording" : "Start Recording"}
                    </button>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
                  {/* Recording Controls */}
                  <div className="bg-gray-50 rounded-lg p-6">
                    <h4 className="font-semibold text-[#112D4E] mb-4">
                      <i className="fas fa-microphone mr-2 text-blue-500"></i>
                      Recording Controls
                    </h4>
                    
                    <div className="space-y-4">
                      <div className="p-3 bg-white rounded-lg">
                        <label className="block text-sm font-medium text-[#112D4E] mb-3">
                          <i className="fas fa-language mr-2 text-blue-500"></i>
                          Transcription Mode
                        </label>
                        
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 gap-2">
                            <label className="flex items-center gap-3 p-2 border rounded-lg cursor-pointer hover:bg-gray-50">
                              <input
                                type="radio"
                                name="transcriptionMode"
                                value="single"
                                checked={transcriptionMode === 'single'}
                                onChange={(e) => setTranscriptionMode(e.target.value)}
                                disabled={isRecordingSession}
                                className="w-4 h-4 text-blue-600"
                              />
                              <div>
                                <div className="font-medium text-gray-900">Single Language</div>
                                <div className="text-sm text-gray-500">Transcribe in selected language</div>
                              </div>
                            </label>
                            
                            <label className="flex items-center gap-3 p-2 border rounded-lg cursor-pointer hover:bg-gray-50">
                              <input
                                type="radio"
                                name="transcriptionMode"
                                value="english-tamil"
                                checked={transcriptionMode === 'english-tamil'}
                                onChange={(e) => setTranscriptionMode(e.target.value)}
                                disabled={isRecordingSession}
                                className="w-4 h-4 text-blue-600"
                              />
                              <div>
                                <div className="font-medium text-gray-900">English + Tamil</div>
                                <div className="text-sm text-gray-500">Transcribe both languages in English</div>
                              </div>
                            </label>
                            
                            <label className="flex items-center gap-3 p-2 border rounded-lg cursor-pointer hover:bg-gray-50">
                              <input
                                type="radio"
                                name="transcriptionMode"
                                value="english-hindi"
                                checked={transcriptionMode === 'english-hindi'}
                                onChange={(e) => setTranscriptionMode(e.target.value)}
                                disabled={isRecordingSession}
                                className="w-4 h-4 text-blue-600"
                              />
                              <div>
                                <div className="font-medium text-gray-900">English + Hindi</div>
                                <div className="text-sm text-gray-500">Transcribe both languages in English</div>
                              </div>
                            </label>
                          </div>
                          
                          {transcriptionMode === 'single' && (
                            <div className="mt-3">
                              <label className="block text-sm font-medium text-gray-700 mb-2">Select Language</label>
                              <select
                                value={selectedLanguage}
                                onChange={(e) => setSelectedLanguage(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                disabled={isRecordingSession}
                              >
                                <option value="en-US">English (US)</option>
                                <option value="en-GB">English (UK)</option>
                                <option value="hi-IN">Hindi</option>
                                <option value="ta-IN">Tamil</option>
                                <option value="te-IN">Telugu</option>
                                <option value="ml-IN">Malayalam</option>
                                <option value="kn-IN">Kannada</option>
                                <option value="es-ES">Spanish</option>
                                <option value="fr-FR">French</option>
                                <option value="de-DE">German</option>
                                <option value="ja-JP">Japanese</option>
                                <option value="ko-KR">Korean</option>
                                <option value="zh-CN">Chinese</option>
                                <option value="ar-SA">Arabic</option>
                              </select>
                            </div>
                          )}
                          
                          {transcriptionMode !== 'single' && (
                            <div className="text-sm text-blue-600 bg-blue-50 p-3 rounded-lg">
                              <i className="fas fa-info-circle mr-2"></i>
                              <strong>Dual Language Mode:</strong> Speech in both languages will be transcribed in English for unified output.
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                        <div className="flex items-center gap-3">
                          <i className="fas fa-video text-purple-500"></i>
                          <span className="font-medium text-[#112D4E]">Video Recording</span>
                        </div>
                        <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                          isRecordingSession ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-600"
                        }`}>
                          {isRecordingSession ? "Recording" : "Stopped"}
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                        <div className="flex items-center gap-3">
                          <i className="fas fa-microphone text-green-500"></i>
                          <span className="font-medium text-[#112D4E]">Audio Capture</span>
                        </div>
                        <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                          isRecordingSession ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
                        }`}>
                          {isRecordingSession ? "Active" : "Inactive"}
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                        <div className="flex items-center gap-3">
                          <i className="fas fa-brain text-orange-500"></i>
                          <span className="font-medium text-[#112D4E]">AI Transcription</span>
                          {transcriptionMode !== 'single' && isRecordingSession && (
                            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                              {transcriptionMode.replace('-', '+').toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                          isRecordingSession ? "bg-orange-100 text-orange-700" : "bg-gray-100 text-gray-600"
                        }`}>
                          {isRecordingSession ? (transcriptionMode !== 'single' ? "Dual-Processing" : "Processing") : "Standby"}
                        </div>
                      </div>
                      
                      <div className="p-3 bg-blue-50 rounded-lg">
                        <div className="text-sm text-blue-800">
                          <div className="font-medium mb-1">Features:</div>
                          <div>✓ MP4 video recording</div>
                          <div>✓ Real-time voice-to-text</div>
                          <div>✓ Auto-download on stop</div>
                          <div>✓ Session transcript</div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Live Transcript */}
                  <div className="bg-gray-50 rounded-lg p-6">
                    <h4 className="font-semibold text-[#112D4E] mb-4">
                      <i className="fas fa-file-alt mr-2 text-green-500"></i>
                      Live Transcript
                    </h4>
                    
                    <div className="bg-white rounded-lg p-4 h-64 overflow-y-auto border">
                      {transcript ? (
                        <div className="text-sm text-gray-700 leading-relaxed">
                          {transcript}
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-full text-gray-400">
                          <div className="text-center">
                            <i className="fas fa-microphone-slash text-2xl mb-2"></i>
                            <p>Start recording to see live transcript</p>
                          </div>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex gap-2 mt-4">
                      <button
                        onClick={() => {
                          setTranscript('');
                          setSummary('');
                          info('Transcript cleared');
                        }}
                        className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors text-sm"
                      >
                        <i className="fas fa-trash mr-2"></i>
                        Clear
                      </button>
                      <button
                        onClick={() => {
                          const blob = new Blob([transcript], { type: 'text/plain' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `transcript_${new Date().toISOString().slice(0,19)}.txt`;
                          a.click();
                          success('Transcript downloaded successfully!');
                        }}
                        disabled={!transcript}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm disabled:opacity-50"
                      >
                        <i className="fas fa-download mr-2"></i>
                        Download
                      </button>
                    </div>
                  </div>
                  
                  <div className="bg-gray-50 rounded-lg p-6">
                    <h4 className="font-semibold text-[#112D4E] mb-4">
                      <i className="fas fa-lightbulb mr-2 text-yellow-500"></i>
                      Summary
                    </h4>
                    <div className="bg-white rounded-lg p-4 h-64 overflow-y-auto border">
                      {summary ? (
                        <div className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                          {summary}
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-full text-gray-400">
                          <div className="text-center">
                            <i className="fas fa-brain text-2xl mb-2"></i>
                            <p>Key points will appear here</p>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2 mt-4">
                      <button
                        onClick={async () => {
                          if (transcript && transcript.trim().length > 0) {
                            await generateSummary(transcript);
                            success('Summary generated!');
                          } else {
                            warning('No transcript available to summarize');
                          }
                        }}
                        disabled={!transcript}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm disabled:opacity-50"
                      >
                        <i className="fas fa-magic mr-2"></i>
                        Summarize
                      </button>
                      <button
                        onClick={() => {
                          setSummary('');
                          info('Summary cleared');
                        }}
                        disabled={!summary}
                        className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors text-sm disabled:opacity-50"
                      >
                        <i className="fas fa-trash mr-2"></i>
                        Clear
                      </button>
                      <button
                        onClick={() => {
                          const blob = new Blob([summary], { type: 'text/plain' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `summary_${new Date().toISOString().slice(0,19)}.txt`;
                          a.click();
                          success('Summary downloaded successfully!');
                        }}
                        disabled={!summary}
                        className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors text-sm disabled:opacity-50"
                      >
                        <i className="fas fa-download mr-2"></i>
                        Download
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Room Controls Tab */}
            {activeTab === "controls" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <h3 className="text-lg md:text-xl font-bold text-[#49279a]">Room Controls</h3>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
                  <div className="space-y-4">
                    <h4 className="font-semibold text-[#112D4E]">Equipment</h4>
                    
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <i className="fas fa-video text-[#3F72AF]"></i>
                        <span className="font-medium text-[#112D4E]">Projector</span>
                      </div>
                      <button
                        onClick={() => toggleControl("projector")}
                        className={`w-12 h-6 rounded-full transition-colors ${
                          classroomControls.projector ? "bg-[#a091f4]" : "bg-gray-300"
                        }`}
                      >
                        <div className={`w-5 h-5 bg-white rounded-full transition-transform ${
                          classroomControls.projector ? "translate-x-6" : "translate-x-1"
                        }`}></div>
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <i className="fas fa-microphone text-[#3F72AF]"></i>
                        <span className="font-medium text-[#112D4E]">Microphone</span>
                      </div>
                      <button
                        onClick={() => toggleControl("microphone")}
                        className={`w-12 h-6 rounded-full transition-colors ${
                          classroomControls.microphone ? "bg-[#a091f4]" : "bg-gray-300"
                        }`}
                      >
                        <div className={`w-5 h-5 bg-white rounded-full transition-transform ${
                          classroomControls.microphone ? "translate-x-6" : "translate-x-1"
                        }`}></div>
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <i className="fas fa-camera text-[#3F72AF]"></i>
                        <span className="font-medium text-[#112D4E]">Camera</span>
                      </div>
                      <button
                        onClick={() => toggleControl("camera")}
                        className={`w-12 h-6 rounded-full transition-colors ${
                          classroomControls.camera ? "bg-[#a091f4]" : "bg-gray-300"
                        }`}
                      >
                        <div className={`w-5 h-5 bg-white rounded-full transition-transform ${
                          classroomControls.camera ? "translate-x-6" : "translate-x-1"
                        }`}></div>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-semibold text-[#112D4E]">Environment</h4>
                    
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <i className="fas fa-lightbulb text-yellow-500"></i>
                          <span className="font-medium text-[#112D4E]">Lighting</span>
                        </div>
                        <span className="text-[#a091f4] font-medium">{classroomControls.lights}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={classroomControls.lights}
                        onChange={(e) => adjustControl("lights", parseInt(e.target.value))}
                        className="w-full"
                      />
                    </div>

                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <i className="fas fa-thermometer-half text-red-500"></i>
                          <span className="font-medium text-[#112D4E]">Temperature</span>
                        </div>
                        <span className="text-[#a091f4] font-medium">{classroomControls.temperature}°C</span>
                      </div>
                      <input
                        type="range"
                        min="16"
                        max="30"
                        value={classroomControls.temperature}
                        onChange={(e) => adjustControl("temperature", parseInt(e.target.value))}
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
        </div>

        {/* QR Code Modal */}
        {showQRCodes && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                <h3 className="text-xl font-bold text-[#112D4E]">
                  <i className="fas fa-qrcode mr-2 text-blue-500"></i>
                  Student QR Codes - Scan to Mark Attendance
                </h3>
                <button
                  onClick={closeQRCodes}
                  className="text-gray-400 hover:text-gray-600 text-2xl"
                >
                  ×
                </button>
              </div>
              
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {qrCodes.map((qr) => (
                    <div key={qr.id} className={`border-2 rounded-lg p-4 text-center transition-all ${
                      qr.scanned ? 'border-green-500 bg-green-50' : 'border-gray-300 bg-white'
                    }`}>
                      <div className="mb-3">
                        <div className="font-semibold text-[#112D4E]">{qr.name}</div>
                        <div className="text-sm text-gray-500">{qr.rollNumber}</div>
                      </div>
                      
                      {/* QR Code */}
                      <div className="w-32 h-32 mx-auto mb-3 flex items-center justify-center bg-white border border-gray-300 rounded">
                        <img 
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(qr.qrData)}`}
                          alt={`QR Code for ${qr.name}`}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      
                      {qr.scanned ? (
                        <div className="text-green-600 font-medium">
                          <i className="fas fa-check-circle mr-2"></i>
                          Scanned!
                        </div>
                      ) : (
                        <button
                          onClick={() => handleQRScan(qr.id)}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                        >
                          <i className="fas fa-camera mr-2"></i>
                          Simulate Scan
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                
                <div className="mt-6 flex justify-between items-center">
                  <div className="text-sm text-gray-600">
                    {qrCodes.filter(qr => qr.scanned).length} of {qrCodes.length} students scanned
                  </div>
                  <button
                    onClick={closeQRCodes}
                    className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                  >
                    Close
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

export default SmartClassroom;