const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const { Client, LocalAuth, Events } = require("whatsapp-web.js");
const qrcode = require("qrcode");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

try {
  require("dotenv").config();
} catch (error) {
  console.log(
    "No dotenv package or .env file found, using default environment"
  );
}

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

const io = socketIo(server, {
  cors: {
    origin: [
      "http://localhost:5173",
      "https://jmd6p62d-5173.inc1.devtunnels.ms/",
    ],
    methods: ["GET", "POST"],
    credentials: true,
  },
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const readJsonFile = (filePath) => {
  try {
    const data = fs.readFileSync(filePath, "utf8");
    return JSON.parse(data);
  } catch (error) {
    console.error(`Error reading ${filePath}:`, error);
    return null;
  }
};

const writeJsonFile = (filePath, data) => {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error(`Error writing ${filePath}:`, error);
    return false;
  }
};

const dataPath = path.join(__dirname, "..", "frontend", "public");
const facultyPath = path.join(dataPath, "faculty.json");
const studentsPath = path.join(dataPath, "students_data.json");
const coursesPath = path.join(dataPath, "courses.json");
const gradesPath = path.join(dataPath, "grades.json");
const attendancePath = path.join(dataPath, "attendance.json");
const timetablePath = path.join(dataPath, "timetable.json");
const announcementsPath = path.join(dataPath, "announcements.json");

const client = new Client({
  authStrategy: new LocalAuth({
    clientId: "announcements-bot",
    dataPath: "./whatsapp-session",
  }),
  puppeteer: {
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-accelerated-2d-canvas",
      "--no-first-run",
      "--no-zygote",
      "--single-process",
      "--disable-gpu",
    ],
  },
});

let isClientReady = false;
let subscribedChats = new Set();
let clientInfo = null;
let chatCache = new Map();
let allChatsCache = null;

client.on(Events.QR_RECEIVED, async (qr) => {
  try {
    console.log("🔄 QR Code received, generating image...");
    const qrImage = await qrcode.toDataURL(qr);
    io.emit("qr", qrImage);
    console.log("📤 QR Code sent to frontend");
  } catch (error) {
    console.error("❌ Error generating QR code:", error);
  }
});

client.on(Events.AUTHENTICATED, () => {
  console.log("✅ WhatsApp authenticated successfully");
});

client.on(Events.AUTHENTICATION_FAILURE, (msg) => {
  console.error("❌ Authentication failed:", msg);
  io.emit("auth_failure", msg);
});

client.on(Events.READY, async () => {
  console.log("✅ WhatsApp Client is ready");
  isClientReady = true;

  try {
    clientInfo = client.info;
    console.log(
      `📱 Connected as: ${clientInfo.pushname} (${clientInfo.wid.user})`
    );
    io.emit("ready", {
      pushname: clientInfo.pushname,
      number: clientInfo.wid.user,
    });
  } catch (error) {
    console.error("❌ Error getting client info:", error);
    io.emit("ready", {});
  }

  try {
    console.log("🔄 Starting initial chat cache load...");
    allChatsCache = await client.getChats();
    console.log(`📦 Initial chat cache loaded: ${allChatsCache.length} chats`);

    for (const chat of allChatsCache) {
      chatCache.set(chat.id._serialized, {
        name: chat.name || "Unknown",
        isGroup: chat.isGroup,
        id: chat.id._serialized,
      });
    }

    console.log(
      `✅ Chat lookup cache populated with ${chatCache.size} entries`
    );

    io.emit(
      "chats_available",
      Array.from(chatCache.values()).map((chat) => ({
        id: chat.id,
        name: chat.name,
        isGroup: chat.isGroup,
      }))
    );
  } catch (err) {
    console.error("❌ Error during initial cache load:", err.message);
  }
});

setInterval(async () => {
  if (!isClientReady) {
    console.log("⏸️ Skipping cache refresh - client not ready");
    return;
  }

  try {
    console.log("🔄 Starting scheduled cache refresh...");
    allChatsCache = await client.getChats();

    chatCache.clear();
    for (const chat of allChatsCache) {
      chatCache.set(chat.id._serialized, {
        name: chat.name || "Unknown",
        isGroup: chat.isGroup,
        id: chat.id._serialized,
      });
    }

    console.log(
      `🔁 Chat cache refreshed successfully - ${allChatsCache.length} chats, ${chatCache.size} lookup entries`
    );

    io.emit(
      "chats_available",
      Array.from(chatCache.values()).map((chat) => ({
        id: chat.id,
        name: chat.name,
        isGroup: chat.isGroup,
      }))
    );
  } catch (err) {
    console.error("❌ Cache refresh failed:", err.message);
  }
}, 10 * 60 * 1000);

client.on(Events.MESSAGE_RECEIVED, async (message) => {
  try {
    const chatId = message.from;

    if (!subscribedChats.has(chatId)) {
      return;
    }

    console.log(`📨 New message from subscribed chat: ${chatId}`);

    const chat = await message.getChat();
    const contact = await message.getContact();

    if (!chatCache.has(chatId)) {
      chatCache.set(chatId, {
        id: chatId,
        name: chat.name || "Unknown Chat",
        isGroup: chat.isGroup,
      });
    }

    const cachedChat = chatCache.get(chatId);

    const messageData = {
      id: message.id._serialized,
      chatId,
      body: message.body,
      from: contact.pushname || contact.name || contact.number || "Unknown",
      timestamp: new Date(message.timestamp * 1000).toISOString(),
      isGroup: chat.isGroup,
      chatName: cachedChat.name,
      type: message.type || "text",
    };

    console.log(
      `📤 Broadcasting message from ${cachedChat.name}:`,
      messageData.body.substring(0, 50) + "..."
    );
    io.emit("message", messageData);
  } catch (error) {
    console.error("❌ Error processing message:", error);
  }
});

client.on(Events.DISCONNECTED, (reason) => {
  console.log("🔌 WhatsApp disconnected:", reason);
  isClientReady = false;
  io.emit("disconnected", reason);
});

io.on("connection", (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);

  socket.emit("client_status", {
    ready: isClientReady,
    info: clientInfo,
  });

  socket.on("get_chats", async () => {
    console.log(`📋 Client ${socket.id} requested chats`);

    if (!isClientReady) {
      socket.emit("error", "WhatsApp client not ready");
      return;
    }

    try {
      console.log("⏳ Fetching chats from WhatsApp...");
      const chats = allChatsCache || (await client.getChats());
      console.log(`📊 Total chats found: ${chats.length}`);

      const groupChats = chats.filter((chat) => chat.isGroup);
      console.log(`👥 Group chats found: ${groupChats.length}`);

      const simplified = groupChats.slice(0, 20).map((chat) => {
        const chatData = {
          id: chat.id._serialized,
          name: chat.name || `Group ${chat.id.user}`,
          isGroup: chat.isGroup,
          unreadCount: chat.unreadCount || 0,
          isSubscribed: subscribedChats.has(chat.id._serialized),
        };
        chatCache.set(chat.id._serialized, {
          id: chat.id._serialized,
          name: chatData.name,
          isGroup: chat.isGroup,
        });
        return chatData;
      });

      console.log(
        `📤 Sending ${simplified.length} chats to client ${socket.id}`
      );
      socket.emit("chats", simplified);
    } catch (err) {
      console.error("❌ Error fetching chats:", err);
      socket.emit("error", `Failed to fetch chats: ${err.message}`);
    }
  });

  socket.on("subscribe_chat", (chatId) => {
    if (!chatId) {
      socket.emit("error", "Invalid chat ID");
      return;
    }

    console.log(`🔔 Client ${socket.id} subscribing to chat: ${chatId}`);
    subscribedChats.add(chatId);

    const chatInfo = chatCache.get(chatId);
    const chatName = chatInfo ? chatInfo.name : "Unknown Chat";

    socket.emit("subscription_success", {
      chatId,
      chatName,
      message: `Successfully subscribed to ${chatName}`,
    });

    console.log(`📊 Total subscribed chats: ${subscribedChats.size}`);

    io.emit("subscription_update", {
      chatId,
      action: "subscribe",
      totalSubscriptions: subscribedChats.size,
    });
  });

  socket.on("unsubscribe_chat", (chatId) => {
    if (!chatId) {
      socket.emit("error", "Invalid chat ID");
      return;
    }

    console.log(`🔕 Client ${socket.id} unsubscribing from chat: ${chatId}`);
    subscribedChats.delete(chatId);
    const chatInfo = chatCache.get(chatId);
    const chatName = chatInfo ? chatInfo.name : "Unknown Chat";

    socket.emit("unsubscription_success", {
      chatId,
      chatName,
      message: `Successfully unsubscribed from ${chatName}`,
    });

    console.log(`📊 Total subscribed chats: ${subscribedChats.size}`);

    io.emit("subscription_update", {
      chatId,
      action: "unsubscribe",
      totalSubscriptions: subscribedChats.size,
    });
  });

  socket.on("get_subscriptions", () => {
    console.log(`📋 Client ${socket.id} requested current subscriptions`);

    const subscriptionList = Array.from(subscribedChats).map((chatId) => {
      const chatInfo = chatCache.get(chatId);
      return {
        chatId,
        chatName: chatInfo ? chatInfo.name : "Unknown Chat",
      };
    });

    socket.emit("current_subscriptions", subscriptionList);
  });

  socket.on("send_message", async (data) => {
    console.log(`📤 Client ${socket.id} sending message:`, data);

    if (!isClientReady) {
      socket.emit("message_error", {
        message: "WhatsApp client not ready",
        error: "Client not connected",
      });
      return;
    }

    try {
      const { phone, message, studentName, rollNumber } = data;

      if (!phone || !message) {
        socket.emit("message_error", {
          message: "Phone number and message are required",
          error: "Invalid parameters",
        });
        return;
      }

      const cleanNumber = phone.replace(/\D/g, "");

      const formattedNumber = cleanNumber.startsWith("91")
        ? cleanNumber
        : `91${cleanNumber}`;

      const chatId = formattedNumber + "@c.us";

      const timestamp = new Date().toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      await client.sendMessage(chatId, message);

      console.log(
        `✅ Message sent successfully to ${studentName} (${formattedNumber})`
      );

      socket.emit("message_sent", {
        success: true,
        message: "Message sent successfully",
        timestamp,
        recipient: {
          name: studentName,
          phone: formattedNumber,
          rollNumber: rollNumber,
        },
      });
    } catch (error) {
      console.error("❌ Failed to send WhatsApp message:", error);
      socket.emit("message_error", {
        message: `Failed to send message: ${error.message}`,
        error: error.message,
      });
    }
  });

  socket.on("send_group_message", async (data) => {
    console.log(`📤 Client ${socket.id} sending group message:`, data);

    if (!isClientReady) {
      socket.emit("message_error", {
        message: "WhatsApp client not ready",
        error: "Client not connected",
      });
      return;
    }

    try {
      const { groupId, message } = data;

      if (!groupId || !message) {
        socket.emit("message_error", {
          message: "Group ID and message are required",
          error: "Invalid parameters",
        });
        return;
      }

      await client.sendMessage(groupId, message);

      console.log(`✅ Group message sent successfully to ${groupId}`);

      socket.emit("message_sent", {
        success: true,
        message: "Group message sent successfully",
        timestamp: new Date().toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
        groupId: groupId,
      });
    } catch (error) {
      console.error("❌ Failed to send WhatsApp group message:", error);
      socket.emit("message_error", {
        message: `Failed to send group message: ${error.message}`,
        error: error.message,
      });
    }
  });

  socket.on("get_status", () => {
    console.log(`📊 Client ${socket.id} requested WhatsApp status`);
    socket.emit("client_status", {
      ready: isClientReady,
      info: clientInfo,
    });
  });

  socket.on("restart_whatsapp", async () => {
    console.log(`🔄 Client ${socket.id} requested WhatsApp restart`);
    try {
      if (client) {
        await client.destroy();
      }
      isClientReady = false;
      clientInfo = null;
      
      setTimeout(() => {
        console.log("🚀 Reinitializing WhatsApp Client...");
        client.initialize().catch((error) => {
          console.error("❌ WhatsApp reinit failed:", error);
        });
      }, 2000);
      
      socket.emit("restart_success", { message: "WhatsApp client restarted" });
    } catch (error) {
      console.error("❌ Error restarting WhatsApp:", error);
      socket.emit("restart_error", { message: error.message });
    }
  });

  socket.on("disconnect", () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

app.get("/", (req, res) => {
  res.json({
    message: "Smart Classroom Management System API with WhatsApp Integration",
  });
});

// Smart Classroom Management API Endpoints

// Classroom Environment Controls
app.get("/api/classrooms/:id/status", (req, res) => {
  const { id } = req.params;
  
  // Mock classroom status data
  const classroomStatus = {
    id: id,
    temperature: 22,
    humidity: 45,
    lighting: 85,
    occupancy: 28,
    capacity: 30,
    airQuality: "Good",
    projector: false,
    microphone: false,
    camera: false
  };
  
  res.json({
    success: true,
    data: classroomStatus
  });
});

app.put("/api/classrooms/:id/environment", (req, res) => {
  const { id } = req.params;
  const { temperature, lighting, projector, microphone, camera } = req.body;
  
  // Mock update response
  res.json({
    success: true,
    message: "Environment settings updated successfully",
    data: {
      id: id,
      temperature: temperature || 22,
      lighting: lighting || 85,
      projector: projector || false,
      microphone: microphone || false,
      camera: camera || false,
      updatedAt: new Date().toISOString()
    }
  });
});

// Smart Attendance API
app.post("/api/attendance/checkin", (req, res) => {
  const { studentId, classId, method, timestamp } = req.body;
  
  res.json({
    success: true,
    message: "Attendance recorded successfully",
    data: {
      studentId: studentId,
      classId: classId,
      method: method || "manual",
      timestamp: timestamp || new Date().toISOString(),
      status: "present"
    }
  });
});

app.get("/api/attendance/:classId", (req, res) => {
  const { classId } = req.params;
  
  // Mock attendance data
  const attendanceData = {
    classId: classId,
    date: new Date().toISOString().split('T')[0],
    totalStudents: 30,
    presentStudents: 28,
    absentStudents: 2,
    attendanceRate: 93.3,
    students: [
      { id: 1, name: "Alice Johnson", status: "present", checkinTime: "09:00:00" },
      { id: 2, name: "Bob Smith", status: "present", checkinTime: "09:02:00" },
      { id: 3, name: "Carol Davis", status: "absent", checkinTime: null }
    ]
  };
  
  res.json({
    success: true,
    data: attendanceData
  });
});

// Analytics API
app.get("/api/analytics/engagement", (req, res) => {
  const { period = "week" } = req.query;
  
  const engagementData = {
    period: period,
    averageEngagement: 87,
    trend: "up",
    data: [75, 78, 82, 85, 87, 89, 87],
    insights: [
      {
        title: "Peak Engagement Time",
        value: "10:30 AM - 11:15 AM",
        description: "Students show highest engagement during this period"
      },
      {
        title: "Attention Span",
        value: "18 minutes",
        description: "Average focused attention duration"
      }
    ]
  };
  
  res.json({
    success: true,
    data: engagementData
  });
});

app.get("/api/analytics/performance", (req, res) => {
  const { period = "week" } = req.query;
  
  const performanceData = {
    period: period,
    averagePerformance: 83,
    trend: "up",
    students: [
      { name: "Alice Johnson", engagement: 95, attendance: 98, performance: 92, trend: "up" },
      { name: "Bob Smith", engagement: 87, attendance: 94, performance: 89, trend: "up" },
      { name: "Carol Davis", engagement: 72, attendance: 85, performance: 78, trend: "down" }
    ]
  };
  
  res.json({
    success: true,
    data: performanceData
  });
});

// Live Polling API
app.post("/api/polls", (req, res) => {
  const { question, options, classId } = req.body;
  
  const pollId = Date.now().toString();
  
  res.json({
    success: true,
    message: "Poll created successfully",
    data: {
      id: pollId,
      question: question,
      options: options,
      classId: classId,
      status: "active",
      createdAt: new Date().toISOString(),
      responses: 0
    }
  });
});

app.get("/api/polls/:id/results", (req, res) => {
  const { id } = req.params;
  
  // Mock poll results
  const pollResults = {
    id: id,
    question: "What is your understanding of React hooks?",
    options: [
      { text: "Excellent", votes: 12, percentage: 40 },
      { text: "Good", votes: 10, percentage: 33.3 },
      { text: "Average", votes: 6, percentage: 20 },
      { text: "Need Help", votes: 2, percentage: 6.7 }
    ],
    totalResponses: 30,
    status: "completed"
  };
  
  res.json({
    success: true,
    data: pollResults
  });
});

// Assignment Distribution API
app.post("/api/assignments", (req, res) => {
  const { title, description, dueDate, classId, students } = req.body;
  
  const assignmentId = Date.now().toString();
  
  res.json({
    success: true,
    message: "Assignment distributed successfully",
    data: {
      id: assignmentId,
      title: title,
      description: description,
      dueDate: dueDate,
      classId: classId,
      studentsCount: students ? students.length : 0,
      status: "active",
      createdAt: new Date().toISOString()
    }
  });
});

// Digital Whiteboard API
app.get("/api/whiteboard/:sessionId", (req, res) => {
  const { sessionId } = req.params;
  
  res.json({
    success: true,
    data: {
      sessionId: sessionId,
      status: "active",
      participants: 28,
      isRecording: false,
      tools: ["pen", "highlighter", "eraser", "shapes"],
      createdAt: new Date().toISOString()
    }
  });
});

app.post("/api/whiteboard/:sessionId/action", (req, res) => {
  const { sessionId } = req.params;
  const { action, data } = req.body;
  
  res.json({
    success: true,
    message: `Whiteboard action '${action}' executed successfully`,
    sessionId: sessionId,
    timestamp: new Date().toISOString()
  });
});

app.post("/api/auth/login", (req, res) => {
  const { email, employee_id, password } = req.body;

  if (!email || !employee_id) {
    return res.status(400).json({
      success: false,
      message: "Email and Employee ID are required",
    });
  }

  try {
    const facultyData = readJsonFile(facultyPath);
    if (!facultyData) {
      return res.status(500).json({
        success: false,
        message: "Faculty data not available",
      });
    }

    const faculty = facultyData.faculty.find(
      (f) =>
        f.email.toLowerCase() === email.toLowerCase() &&
        f.employee_id === employee_id
    );

    if (!faculty) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    // Allow any password for now
    if (!password || password.trim() === "") {
      return res.status(401).json({
        success: false,
        message: "Password is required",
      });
    }
    // Accept any non-empty password

    const userData = {
      id: faculty.id,
      name: faculty.name,
      email: faculty.email,
      employee_id: faculty.employee_id,
      department: faculty.department,
      designation: faculty.designation,
      office: faculty.office,
      phone: faculty.phone,
      qualification: faculty.qualification,
      experience: faculty.experience,
      specialization: faculty.specialization,
      courses_teaching: faculty.courses_teaching,
      role: "faculty",
      loginTime: new Date().toISOString(),
      lastActivity: new Date().toISOString(),
    };

    res.json({
      success: true,
      message: "Login successful",
      user: userData,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

app.post("/api/auth/logout", (req, res) => {
  res.json({
    success: true,
    message: "Logout successful",
  });
});

app.post("/api/auth/verify", (req, res) => {
  res.json({
    success: true,
    message: "Token valid",
  });
});

app.get("/api/faculty", (req, res) => {
  try {
    const facultyData = readJsonFile(facultyPath);
    if (!facultyData) {
      return res.status(500).json({ error: "Faculty data not available" });
    }
    res.json(facultyData);
  } catch (error) {
    console.error("Error fetching faculty data:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/api/students", (req, res) => {
  try {
    const studentsData = readJsonFile(studentsPath);
    if (!studentsData) {
      return res.status(500).json({ error: "Students data not available" });
    }
    res.json(studentsData);
  } catch (error) {
    console.error("Error fetching students data:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/api/courses", (req, res) => {
  try {
    const coursesData = readJsonFile(coursesPath);
    if (!coursesData) {
      return res.status(500).json({ error: "Courses data not available" });
    }
    res.json(coursesData);
  } catch (error) {
    console.error("Error fetching courses data:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/api/grades", (req, res) => {
  try {
    const gradesData = readJsonFile(gradesPath);
    if (!gradesData) {
      return res.status(500).json({ error: "Grades data not available" });
    }
    res.json(gradesData);
  } catch (error) {
    console.error("Error fetching grades data:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/api/attendance", (req, res) => {
  try {
    const attendanceData = readJsonFile(attendancePath);
    if (!attendanceData) {
      return res.status(500).json({ error: "Attendance data not available" });
    }
    res.json(attendanceData);
  } catch (error) {
    console.error("Error fetching attendance data:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/api/timetable", (req, res) => {
  try {
    const timetableData = readJsonFile(timetablePath);
    if (!timetableData) {
      return res.status(500).json({ error: "Timetable data not available" });
    }
    res.json(timetableData);
  } catch (error) {
    console.error("Error fetching timetable data:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/api/announcements", (req, res) => {
  try {
    const announcementsData = readJsonFile(announcementsPath);
    if (!announcementsData) {
      return res
        .status(500)
        .json({ error: "Announcements data not available" });
    }
    res.json(announcementsData);
  } catch (error) {
    console.error("Error fetching announcements data:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Library Integration
const { searchCatalog, getBorrowedBooks } = require('./libraryService');
const { searchIEEEXplore, searchSpringerLink, searchScienceDirect } = require('./eBookService');

app.get("/api/library/search", async (req, res) => {
  try {
    const { query } = req.query;
    if (!query) {
      return res.status(400).json({ error: "Search query is required" });
    }
    
    const results = await searchCatalog(query);
    res.json({ success: true, results });
  } catch (error) {
    console.error("Error searching library:", error);
    res.status(500).json({ error: "Search failed" });
  }
});

app.get("/api/library/borrowed/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;
    const data = await getBorrowedBooks(studentId);
    res.json({ success: true, ...data });
  } catch (error) {
    console.error("Error fetching borrowed books:", error);
    res.status(500).json({ error: "Failed to fetch borrowed books" });
  }
});

app.get("/api/library/ebook-search", async (req, res) => {
  const { query } = req.query;
  if (!query) {
    return res.status(400).json({ error: "A search query is required." });
  }

  try {
    const [ieeeResults, springerResults, scienceDirectResults] = await Promise.all([
      searchIEEEXplore(query).catch(e => { console.error("IEEE Search Failed:", e); return []; }),
      searchSpringerLink(query).catch(e => { console.error("Springer Search Failed:", e); return []; }),
      searchScienceDirect(query).catch(e => { console.error("ScienceDirect Search Failed:", e); return []; })
    ]);

    const allResults = [...ieeeResults, ...springerResults, ...scienceDirectResults];
    allResults.sort(() => Math.random() - 0.5);

    res.json({ success: true, results: allResults });
  } catch (error) {
    res.status(500).json({ success: false, error: "An error occurred during the e-book search." });
  }
});



app.get("/api/calendar/:year/:month", (req, res) => {
  const { year, month } = req.params;
  const calendarFile = `calendar_${year}_${month.padStart(2, "0")}.json`;
  const calendarPath = path.join(dataPath, calendarFile);

  try {
    const calendarData = readJsonFile(calendarPath);
    if (!calendarData) {
      return res
        .status(404)
        .json({ error: "Calendar data not found for specified month" });
    }
    res.json(calendarData);
  } catch (error) {
    console.error("Error fetching calendar data:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/api/research-news/:specialization", async (req, res) => {
  try {
    const { specialization } = req.params;
    const { limit = 6 } = req.query;

    const useRealAPI =
      process.env.NEWS_API_KEY && process.env.USE_REAL_NEWS === "true";

    if (useRealAPI) {
      try {
        const realNews = await fetchRealNews(specialization, limit);
        return res.json({
          success: true,
          articles: realNews,
          totalResults: realNews.length,
          specialization: specialization,
          source: "Live News API",
        });
      } catch (apiError) {
        console.error(
          "Real news API failed, falling back to mock data:",
          apiError
        );
      }
    }

    const mockNewsData = generateMockNews(specialization, parseInt(limit));

    res.json({
      success: true,
      articles: mockNewsData,
      totalResults: mockNewsData.length,
      specialization: specialization,
      source: "Mock Data",
    });
  } catch (error) {
    console.error("Error fetching research news:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch research news",
      articles: [],
    });
  }
});

app.get("/api/research-news", async (req, res) => {
  try {
    const { limit = 6 } = req.query;

    const useRealAPI =
      process.env.NEWS_API_KEY && process.env.USE_REAL_NEWS === "true";

    if (useRealAPI) {
      try {
        const realNews = await fetchRealNews(null, limit);
        return res.json({
          success: true,
          articles: realNews,
          totalResults: realNews.length,
          specialization: "General Computer Science",
          source: "Live News API",
        });
      } catch (apiError) {
        console.error(
          "Real news API failed, falling back to mock data:",
          apiError
        );
      }
    }

    const mockNewsData = generateMockNews(null, parseInt(limit));

    res.json({
      success: true,
      articles: mockNewsData,
      totalResults: mockNewsData.length,
      specialization: "General Computer Science",
      source: "Mock Data",
    });
  } catch (error) {
    console.error("Error fetching research news:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch research news",
      articles: [],
    });
  }
});

async function fetchRealNews(specialization, limit) {
  const NEWS_API_KEY = process.env.NEWS_API_KEY;

  let searchQuery = "computer science technology research";

  if (specialization) {
    const keywords = {
      "Machine Learning":
        "machine learning artificial intelligence neural networks",
      "Data Science": "data science big data analytics",
      "Artificial Intelligence":
        "artificial intelligence AI robotics automation",
      Cybersecurity: "cybersecurity information security network security",
      "Software Engineering": "software engineering programming development",
      "Computer Networks": "computer networks networking internet protocols",
      "Database Systems": "database systems data management SQL",
      "Human Computer Interaction": "human computer interaction UX UI design",
    };

    searchQuery = keywords[specialization] || searchQuery;
  }

  try {
    const newsApiUrl = `https://newsapi.org/v2/everything?q=${encodeURIComponent(
      searchQuery
    )}&domains=techcrunch.com,wired.com,arstechnica.com,ieee.org&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${NEWS_API_KEY}`;

    const response = await fetch(newsApiUrl);

    if (!response.ok) {
      throw new Error(`NewsAPI error: ${response.status}`);
    }

    const data = await response.json();

    if (data.status === "ok" && data.articles) {
      return data.articles.map((article) => ({
        title: article.title,
        description:
          article.description || article.content?.substring(0, 200) + "...",
        source: article.source.name,
        publishedAt: article.publishedAt,
        url: article.url,
        urlToImage: article.urlToImage,
        category: getCategoryFromContent(
          article.title + " " + (article.description || ""),
          specialization
        ),
      }));
    }
  } catch (newsApiError) {
    console.error("NewsAPI failed:", newsApiError);
  }

  throw new Error("All real news sources failed");
}

function getCategoryFromContent(content, specialization) {
  const lowerContent = content.toLowerCase();

  if (
    lowerContent.includes("machine learning") ||
    lowerContent.includes("neural network")
  ) {
    return "Machine Learning";
  }
  if (
    lowerContent.includes("artificial intelligence") ||
    lowerContent.includes(" ai ")
  ) {
    return "AI Research";
  }
  if (
    lowerContent.includes("data science") ||
    lowerContent.includes("big data")
  ) {
    return "Data Analytics";
  }
  if (lowerContent.includes("security") || lowerContent.includes("cyber")) {
    return "Security";
  }
  if (
    lowerContent.includes("programming") ||
    lowerContent.includes("software")
  ) {
    return "Development";
  }

  return specialization || "Technology";
}

function generateMockNews(specialization, limit) {
  const baseNews = {
    "Machine Learning": [
      {
        title:
          "Breakthrough in Transformer Architecture Reduces Training Time by 60%",
        description:
          "Stanford researchers develop new attention mechanism that significantly improves efficiency in large language models while maintaining performance.",
        source: "IEEE Computer Society",
        publishedAt: new Date(
          Date.now() - 2 * 24 * 60 * 60 * 1000
        ).toISOString(),
        url: "https://ieeexplore.ieee.org/document/ml-breakthrough-2024",
        urlToImage: null,
        category: "AI Research",
      },
      {
        title:
          "Federated Learning Framework Enables Privacy-Preserving Healthcare AI",
        description:
          "New federated learning approach allows hospitals to collaborate on AI model training without sharing sensitive patient data.",
        source: "Nature Machine Intelligence",
        publishedAt: new Date(
          Date.now() - 5 * 24 * 60 * 60 * 1000
        ).toISOString(),
        url: "https://nature.com/articles/federated-learning-healthcare",
        urlToImage: null,
        category: "Healthcare AI",
      },
      {
        title:
          "Meta-Learning Algorithm Achieves State-of-the-Art Few-Shot Learning",
        description:
          "Researchers propose novel meta-learning framework that enables AI models to learn new tasks with minimal training examples.",
        source: "Proceedings of NeurIPS",
        publishedAt: new Date(
          Date.now() - 7 * 24 * 60 * 60 * 1000
        ).toISOString(),
        url: "https://neurips.cc/papers/meta-learning-few-shot",
        urlToImage: null,
        category: "Machine Learning",
      },
    ],
    "Data Science": [
      {
        title: "Real-Time Analytics Platform Processes Petabyte-Scale Data",
        description:
          "New distributed computing framework enables real-time processing of massive datasets with sub-second latency.",
        source: "ACM Transactions on Database Systems",
        publishedAt: new Date(
          Date.now() - 3 * 24 * 60 * 60 * 1000
        ).toISOString(),
        url: "https://dl.acm.org/doi/real-time-analytics-platform",
        urlToImage: null,
        category: "Big Data",
      },
      {
        title: "AutoML Pipeline Democratizes Data Science for Non-Experts",
        description:
          "Automated machine learning platform enables domain experts to build predictive models without programming expertise.",
        source: "Journal of Data Science",
        publishedAt: new Date(
          Date.now() - 6 * 24 * 60 * 60 * 1000
        ).toISOString(),
        url: "https://jds.org/articles/automl-democratization",
        urlToImage: null,
        category: "Data Analytics",
      },
    ],
    "Artificial Intelligence": [
      {
        title: "Ethical AI Guidelines Published by Major Tech Consortium",
        description:
          "Industry leaders collaborate on comprehensive framework for responsible AI development and deployment in enterprise applications.",
        source: "AI Ethics Quarterly",
        publishedAt: new Date(
          Date.now() - 4 * 24 * 60 * 60 * 1000
        ).toISOString(),
        url: "https://ai-ethics.org/industry-guidelines-2024",
        urlToImage: null,
        category: "AI Ethics",
      },
      {
        title:
          "Quantum-Classical Hybrid AI Shows Promise for Optimization Problems",
        description:
          "Research demonstrates significant speedup in solving complex optimization problems using quantum-enhanced machine learning algorithms.",
        source: "Quantum Computing Today",
        publishedAt: new Date(
          Date.now() - 8 * 24 * 60 * 60 * 1000
        ).toISOString(),
        url: "https://quantum-computing.org/hybrid-ai-optimization",
        urlToImage: null,
        category: "Quantum AI",
      },
    ],
  };

  const generalNews = [
    {
      title: "Open Source Initiative Launches Developer Education Program",
      description:
        "New program aims to train 10,000 developers in open source contribution best practices and collaborative development.",
      source: "Open Source Foundation",
      publishedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      url: "https://opensource.org/developer-education-2024",
      urlToImage: null,
      category: "Development",
    },
    {
      title: "Cybersecurity Framework 2.0 Released for Critical Infrastructure",
      description:
        "Updated NIST framework provides enhanced guidance for protecting critical infrastructure from evolving cyber threats.",
      source: "NIST Cybersecurity",
      publishedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      url: "https://nist.gov/cybersecurity-framework-2024",
      urlToImage: null,
      category: "Security",
    },
    {
      title: "Computer Science Enrollment Reaches Record High in Universities",
      description:
        "Latest statistics show 40% increase in CS program enrollment, driven by demand for technology skills across industries.",
      source: "CS Education Alliance",
      publishedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      url: "https://cs-education.org/enrollment-statistics-2024",
      urlToImage: null,
      category: "Education",
    },
  ];

  let selectedNews = [];

  if (specialization && baseNews[specialization]) {
    selectedNews = [...baseNews[specialization]];
  }

  const remaining = limit - selectedNews.length;
  if (remaining > 0) {
    selectedNews = [...selectedNews, ...generalNews.slice(0, remaining)];
  }

  return selectedNews.slice(0, limit);
}

app.put("/api/timetable", (req, res) => {
  try {
    const newTimetable = req.body;

    if (!newTimetable || !newTimetable.timetable) {
      return res.status(400).json({ error: "Invalid timetable data" });
    }

    const success = writeJsonFile(timetablePath, newTimetable);
    if (!success) {
      return res.status(500).json({ error: "Failed to update timetable" });
    }

    res.json({
      success: true,
      message: "Timetable updated successfully",
    });
  } catch (error) {
    console.error("Error updating timetable:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/api/hackathons", async (req, res) => {
  try {
    const { limit = 6, challenge_type = "Upcoming" } = req.query;

    console.log(
      `🚀 Fetching hackathons: type=${challenge_type}, limit=${limit}`
    );

    let hackathons = [];
    let source = "Mock Data";

    try {
      const apiUrl = `https://devpost.com/api/hackathons?challenge_type=${challenge_type}&per_page=${limit}`;
      console.log(`📡 Attempting direct API call: ${apiUrl}`);

      const response = await fetch(apiUrl, {
        method: "GET",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "User-Agent": "StudentPortal/1.0",
        },
        timeout: 10000,
      });

      if (response.ok) {
        const data = await response.json();
        hackathons = data.hackathons || data || [];
        source = "Devpost API";
        console.log(
          `✅ Successfully fetched ${hackathons.length} hackathons from Devpost`
        );
      } else {
        throw new Error(`API responded with status: ${response.status}`);
      }
    } catch (directError) {
      console.log(`❌ Direct API call failed: ${directError.message}`);

      try {
        const proxyUrl =
          "https://api.allorigins.win/get?url=" +
          encodeURIComponent(
            `https://devpost.com/api/hackathons?challenge_type=${challenge_type}&per_page=${limit}`
          );

        console.log(`📡 Attempting proxy API call: ${proxyUrl}`);

        const proxyResponse = await fetch(proxyUrl, {
          method: "GET",
          timeout: 15000,
        });

        if (proxyResponse.ok) {
          const proxyData = await proxyResponse.json();
          const data = JSON.parse(proxyData.contents);
          hackathons = data.hackathons || data || [];
          source = "Devpost API (via proxy)";
          console.log(
            `✅ Successfully fetched ${hackathons.length} hackathons via proxy`
          );
        } else {
          throw new Error(
            `Proxy responded with status: ${proxyResponse.status}`
          );
        }
      } catch (proxyError) {
        console.log(`❌ Proxy API call failed: ${proxyError.message}`);
        throw new Error("All API methods failed");
      }
    }

    if (hackathons.length === 0) {
      throw new Error("No hackathons returned from API");
    }

    res.json({
      success: true,
      hackathons: hackathons,
      count: hackathons.length,
      source: source,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error(`❌ Error fetching hackathons: ${error.message}`);

    const mockHackathons = [
      {
        id: 1,
        title: "Tech Innovation Challenge 2025",
        tagline: "Build the future with cutting-edge technology",
        thumbnail_url: "https://via.placeholder.com/300x200?text=Hackathon",
        url: "https://example.com/hackathon1",
        submission_period_dates: "Jan 15 - Jan 17, 2025",
        themes: [{ name: "AI/ML" }, { name: "Web Dev" }, { name: "Mobile" }],
        prizes: [{ title: "1st Place", amount: "$5,000" }],
        registrations_count: 1250,
        description:
          "Join us for an exciting 48-hour hackathon where you'll build innovative solutions using the latest technologies.",
      },
      {
        id: 2,
        title: "Green Tech Hackathon",
        tagline: "Coding for a sustainable future",
        thumbnail_url: "https://via.placeholder.com/300x200?text=Green+Tech",
        url: "https://example.com/hackathon2",
        submission_period_dates: "Feb 10 - Feb 12, 2025",
        themes: [{ name: "Sustainability" }, { name: "Clean Energy" }],
        prizes: [{ title: "Grand Prize", amount: "$10,000" }],
        registrations_count: 890,
        description:
          "Create innovative solutions for environmental challenges.",
      },
      {
        id: 3,
        title: "Fintech Innovation Sprint",
        tagline: "Revolutionize financial technology",
        thumbnail_url: "https://via.placeholder.com/300x200?text=Fintech",
        url: "https://example.com/hackathon3",
        submission_period_dates: "Mar 5 - Mar 7, 2025",
        themes: [
          { name: "Blockchain" },
          { name: "Payments" },
          { name: "Banking" },
        ],
        prizes: [{ title: "Winner", amount: "$7,500" }],
        registrations_count: 650,
        description:
          "Transform the future of finance with innovative solutions.",
      },
      {
        id: 4,
        title: "Healthcare Hack 2025",
        tagline: "Technology for better health outcomes",
        thumbnail_url: "https://via.placeholder.com/300x200?text=Healthcare",
        url: "https://example.com/hackathon4",
        submission_period_dates: "Apr 12 - Apr 14, 2025",
        themes: [{ name: "Digital Health" }, { name: "Telemedicine" }],
        prizes: [{ title: "Top Prize", amount: "$8,000" }],
        registrations_count: 420,
        description:
          "Build solutions that improve healthcare delivery and patient outcomes.",
      },
    ];

    res.json({
      success: true,
      hackathons: mockHackathons.slice(0, parseInt(limit)),
      count: Math.min(mockHackathons.length, parseInt(limit)),
      source: "Mock Data (API unavailable)",
      error: "Live data unavailable, showing sample hackathons",
      timestamp: new Date().toISOString(),
    });
  }
});

const OPENAI_API_KEY = process.env.OPENAI_API_KEY || "YOUR_OPENAI_API_KEY";

app.post("/api/generate-questions", async (req, res) => {
  try {
    const { topics, n } = req.body;

    if (!topics || topics.length === 0) {
      return res.status(400).json({ error: "Topics cannot be empty" });
    }
    if (!n || n <= 0) {
      return res
        .status(400)
        .json({ error: "Number of questions must be greater than 0" });
    }

    console.log(
      `🧠 Generating ${n} questions for topics: ${topics.join(", ")}`
    );

    if (!OPENAI_API_KEY || OPENAI_API_KEY === "YOUR_OPENAI_API_KEY") {
      console.log(
        "⚠️ OpenAI API key not configured, returning sample questions"
      );

      // Generate exactly n questions total, not n per topic
      const sampleQuestions = Array.from({ length: n }, (_, i) => {
        const topic = topics[0];
        const questionTypes = [
          {
            topic: topic,
            type: "MCQ",
            question: `What is a key concept in ${topic}?`,
            options: ["Option A", "Option B", "Option C", "Option D"],
            correct_answer: "Option A",
          },
          {
            topic: topic,
            type: "True/False",
            question: `${topic} is an important field in computer science.`,
            correct_answer: "True",
          },
        ];
        return questionTypes[i % 2];
      });

      return res.json({
        questions: sampleQuestions,
        note: "Sample questions - Configure OpenAI API key for AI-generated content",
      });
    }

    const prompt = `
You are a question generator for quizzes. Always respond with only valid JSON.

Generate a total of ${n} questions (not per topic) for the following topics: ${topics.join(", ")}.
The questions should be a mix of:
- Multiple Choice Questions (MCQ) with 4 options.
- True/False questions.

Format the response as a JSON array of objects where each object has:
- "topic": The topic name
- "type": Either "MCQ" or "True/False"
- "question": The question text
- "options": An array of answer options (for MCQ only)
- "correct_answer": The correct option or "True"/"False" for T/F

Only provide information that you can confirm.
Do not Hallucinate
Do not include any text outside the JSON.
`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4",
        messages: [
          {
            role: "system",
            content:
              "You are a helpful assistant that generates educational quiz questions.",
          },
          { role: "user", content: prompt },
        ],
        max_tokens: 1500,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error("OpenAI API Error:", errorData);

        // fallback: generate n questions total
      const fallbackQuestions = Array.from({ length: n }, (_, i) => {
        const topic = topics[0];
        const questionTypes = [
          {
            topic: topic,
            type: "MCQ",
            question: `Sample question ${i + 1} about ${topic}?`,
            options: ["Option A", "Option B", "Option C", "Option D"],
            correct_answer: "Option A",
          },
          {
            topic: topic,
            type: "True/False",
            question: `${topic} is an important field in computer science.`,
            correct_answer: "True",
          },
        ];
        return questionTypes[i % 2];
      });

      return res.json({
        questions: fallbackQuestions,
        note: "Fallback questions - OpenAI API unavailable",
      });
    }

    const data = await response.json();
    const answer = data?.choices?.[0]?.message?.content;

    if (!answer) {
      console.error("No content received from OpenAI");
      const fallbackQuestions = Array.from({ length: n }, (_, i) => {
        const topic = topics[0];
        const questionTypes = [
          {
            topic: topic,
            type: "MCQ",
            question: `Sample question ${i + 1} about ${topic}?`,
            options: ["Option A", "Option B", "Option C", "Option D"],
            correct_answer: "Option A",
          },
          {
            topic: topic,
            type: "True/False",
            question: `${topic} is an important field in computer science.`,
            correct_answer: "True",
          },
        ];
        return questionTypes[i % 2];
      });

      return res.json({
        questions: fallbackQuestions,
        note: "Fallback questions - No content from OpenAI",
      });
    }

    let parsedQuestions;
    try {
      parsedQuestions = JSON.parse(answer);
    } catch (err) {
      console.error("JSON Parse Error:", err);
      console.error("Raw OpenAI Response:", answer);

      const fallbackQuestions = Array.from({ length: n }, (_, i) => {
        const topic = topics[0];
        const questionTypes = [
          {
            topic: topic,
            type: "MCQ",
            question: `Sample question ${i + 1} about ${topic}?`,
            options: ["Option A", "Option B", "Option C", "Option D"],
            correct_answer: "Option A",
          },
          {
            topic: topic,
            type: "True/False",
            question: `${topic} is an important field in computer science.`,
            correct_answer: "True",
          },
        ];
        return questionTypes[i % 2];
      });

      return res.json({
        questions: fallbackQuestions,
        note: "Fallback questions - Invalid JSON from OpenAI",
      });
    }

    // If OpenAI returns more than n questions, trim to n
    const trimmedQuestions = Array.isArray(parsedQuestions)
      ? parsedQuestions.slice(0, n)
      : [];
    console.log('Successfully generated ' + trimmedQuestions.length + ' questions');
    return res.json({ questions: trimmedQuestions });
  } catch (error) {
    console.error("Error generating questions:", error);

    const { topics, n } = req.body;
    const fallbackQuestions = topics.flatMap((topic) =>
      Array.from({ length: n }, (_, i) => ({
        topic: topic,
        type: i % 2 === 0 ? "MCQ" : "True/False",
        question: `Sample question ${i + 1} about ${topic}?`,
        options:
          i % 2 === 0
            ? ["Option A", "Option B", "Option C", "Option D"]
            : undefined,
        correct_answer: i % 2 === 0 ? "Option A" : "True",
      }))
    );

    return res.json({
      questions: fallbackQuestions,
      note: "Fallback questions - Server error occurred",
    });
  }
});

const photoPath = path.join(dataPath, "assets", "students");
app.use("/api/photos", express.static(photoPath));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Something went wrong!" });
});

console.log("🚀 Initializing WhatsApp Client...");
client.initialize().catch((error) => {
  console.error("❌ WhatsApp init failed:", error);
});

server.listen(PORT, () => {
  console.log('Server with WhatsApp integration live @ http://localhost:' + PORT);
});

process.on("SIGINT", async () => {
  console.log("🛑 Gracefully shutting down...");
  try {
    await client.destroy();
    server.close(() => {
      console.log("✅ Shutdown complete");
      process.exit(0);
    });
  } catch (err) {
    console.error("❌ Shutdown error:", err);
    process.exit(1);
  }
});
