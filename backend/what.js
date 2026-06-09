const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const { Client, LocalAuth, Events } = require("whatsapp-web.js");
const qrcode = require("qrcode");
const cors = require("cors");

const app = express();
const server = http.createServer(app);

// Socket.IO setup
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

app.use(cors());

// WhatsApp client setup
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

// State
let isClientReady = false;
let subscribedChats = new Set();
let clientInfo = null;
let chatCache = new Map();
let allChatsCache = null;

// WhatsApp Events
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

  // Initial chat cache load
  try {
    console.log("🔄 Starting initial chat cache load...");
    allChatsCache = await client.getChats();
    console.log(`📦 Initial chat cache loaded: ${allChatsCache.length} chats`);

    // Also populate the chatCache for quick lookups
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

    // Emit available chats to all connected clients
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

// Refresh chat cache every 10 mins
setInterval(async () => {
  if (!isClientReady) {
    console.log("⏸️ Skipping cache refresh - client not ready");
    return;
  }

  try {
    console.log("🔄 Starting scheduled cache refresh...");
    allChatsCache = await client.getChats();

    // Update chatCache as well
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

    // Notify clients of updated chat list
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

// Message received handler
client.on(Events.MESSAGE_RECEIVED, async (message) => {
  try {
    const chatId = message.from;

    // Only process messages from subscribed chats
    if (!subscribedChats.has(chatId)) {
      return;
    }

    console.log(`📨 New message from subscribed chat: ${chatId}`);

    // Get chat and contact information
    const chat = await message.getChat();
    const contact = await message.getContact();

    // Cache chat info for future use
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

// Socket.IO Events
io.on("connection", (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);

  // Send current state to new clients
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

      // Filter for group chats only
      const groupChats = chats.filter((chat) => chat.isGroup);
      console.log(`👥 Group chats found: ${groupChats.length}`);

      // Prepare minimal chat data for performance
      const simplified = groupChats.slice(0, 20).map((chat) => {
        const chatData = {
          id: chat.id._serialized,
          name: chat.name || `Group ${chat.id.user}`,
          isGroup: chat.isGroup,
          // Do NOT access chat.participants or chat.lastMessage for speed
          unreadCount: chat.unreadCount || 0,
          isSubscribed: subscribedChats.has(chat.id._serialized),
        };
        // Cache chat info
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

    // Get chat name from cache if available
    const chatInfo = chatCache.get(chatId);
    const chatName = chatInfo ? chatInfo.name : "Unknown Chat";

    socket.emit("subscription_success", {
      chatId,
      chatName,
      message: `Successfully subscribed to ${chatName}`,
    });

    console.log(`📊 Total subscribed chats: ${subscribedChats.size}`);

    // Broadcast subscription update to all clients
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

    // Get chat name from cache if available
    const chatInfo = chatCache.get(chatId);
    const chatName = chatInfo ? chatInfo.name : "Unknown Chat";

    socket.emit("unsubscription_success", {
      chatId,
      chatName,
      message: `Successfully unsubscribed from ${chatName}`,
    });

    console.log(`📊 Total subscribed chats: ${subscribedChats.size}`);

    // Broadcast subscription update to all clients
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

  socket.on("disconnect", () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

// Start WhatsApp
console.log("🚀 Initializing WhatsApp Client...");
client.initialize().catch((error) => {
  console.error("❌ WhatsApp init failed:", error);
});

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🌍 Server live @ http://localhost:${PORT}`);
});

// Graceful shutdown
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
