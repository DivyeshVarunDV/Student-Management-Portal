import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from "react";
import { io } from "socket.io-client";

const WhatsAppContext = createContext();

const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

const checkBackendHealth = async () => {
  try {
    const response = await fetch(`${backendUrl}/`, { timeout: 5000 });
    return response.ok;
  } catch {
    return false;
  }
};

export const WhatsAppProvider = ({ children }) => {
  const [whatsappStatus, setWhatsappStatus] = useState("disconnected");
  const [isConnected, setIsConnected] = useState(false);
  const [lastChecked, setLastChecked] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);

  const socketRef = useRef(null);

  useEffect(() => {
    const connectSocket = async () => {
      // Check if backend is running first
      const isBackendHealthy = await checkBackendHealth();
      if (!isBackendHealthy) {
        console.error("❌ Backend server is not running at", backendUrl);
        setWhatsappStatus("error");
        setIsConnected(false);
        return;
      }

      const socketUrl = backendUrl.endsWith("/")
        ? backendUrl.slice(0, -1)
        : backendUrl;

      const socket = io(`${socketUrl}/`, {
        timeout: 20000,
        forceNew: true,
        transports: ["websocket", "polling"],
      });

      socketRef.current = socket;

      socket.on("connect", () => {
        console.log("✅ WhatsApp Context - Connected to server:", socket.id);
        setSocketConnected(true);
      });

      socket.on("connect_error", (error) => {
        console.error("❌ WhatsApp Context - Connection error:", error);
        setSocketConnected(false);
        setWhatsappStatus("error");
        setIsConnected(false);
      });

      socket.on("disconnect", () => {
        console.log("🔌 WhatsApp Context - Disconnected from server");
        setSocketConnected(false);
        setWhatsappStatus("disconnected");
        setIsConnected(false);
      });

      socket.on("client_status", (status) => {
        console.log("📱 WhatsApp Context - Client status:", status);
        setWhatsappStatus(status.ready ? "ready" : "connecting");
        setIsConnected(status.ready);
        setLastChecked(new Date());
      });

      socket.on("qr", (qrData) => {
        console.log("📱 WhatsApp Context - QR Code received");
        setWhatsappStatus("qr");
        setIsConnected(false);
        setLastChecked(new Date());
      });

      socket.on("ready", (clientInfo) => {
        console.log("✅ WhatsApp Context - WhatsApp ready:", clientInfo);
        setWhatsappStatus("ready");
        setIsConnected(true);
        setLastChecked(new Date());
      });

      socket.on("auth_failure", (error) => {
        console.error("❌ WhatsApp Context - Authentication failed:", error);
        setWhatsappStatus("disconnected");
        setIsConnected(false);
        setLastChecked(new Date());
      });
    };

    connectSocket().catch(console.error);

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  const sendWhatsAppMessage = async (phone, message, additionalData = {}) => {
    if (!isConnected || !socketRef.current) {
      throw new Error("WhatsApp is not connected");
    }

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error("Message sending timeout"));
      }, 30000);

      const messageHandler = (response) => {
        clearTimeout(timeout);
        socketRef.current.off("message_sent", messageHandler);
        socketRef.current.off("message_error", errorHandler);

        if (response.success) {
          resolve(response);
        } else {
          reject(new Error(response.error || "Failed to send message"));
        }
      };

      const errorHandler = (error) => {
        clearTimeout(timeout);
        socketRef.current.off("message_sent", messageHandler);
        socketRef.current.off("message_error", errorHandler);
        reject(new Error(error.message || "Failed to send message"));
      };

      socketRef.current.on("message_sent", messageHandler);
      socketRef.current.on("message_error", errorHandler);

      socketRef.current.emit("send_message", {
        phone,
        message,
        ...additionalData,
      });
    });
  };

  const checkWhatsAppStatus = async () => {
    if (socketRef.current && socketConnected) {
      socketRef.current.emit("get_status");
    }
    return { status: whatsappStatus, isConnected };
  };

  const restartWhatsApp = async () => {
    if (socketRef.current && socketConnected) {
      setWhatsappStatus("connecting");
      socketRef.current.emit("restart_whatsapp");
    }
  };

  const getStatusColor = () => {
    switch (whatsappStatus) {
      case "ready":
        return "text-green-600";
      case "connecting":
        return "text-yellow-600";
      case "qr":
        return "text-blue-600";
      case "disconnected":
        return "text-red-600";
      case "error":
        return "text-red-600";
      default:
        return "text-gray-600";
    }
  };

  const getStatusIcon = () => {
    switch (whatsappStatus) {
      case "ready":
        return "fas fa-check-circle";
      case "connecting":
        return "fas fa-spinner fa-spin";
      case "qr":
        return "fas fa-qrcode";
      case "disconnected":
        return "fas fa-times-circle";
      case "error":
        return "fas fa-exclamation-circle";
      default:
        return "fas fa-question-circle";
    }
  };

  const getStatusText = () => {
    switch (whatsappStatus) {
      case "ready":
        return "WhatsApp Connected";
      case "connecting":
        return "Connecting...";
      case "qr":
        return "Scan QR Code";
      case "disconnected":
        return "WhatsApp Disconnected";
      case "error":
        return "Connection Error";
      default:
        return "Unknown Status";
    }
  };

  const value = {
    whatsappStatus,
    isConnected,
    lastChecked,
    socketConnected,

    checkWhatsAppStatus,
    sendWhatsAppMessage,
    restartWhatsApp,

    getStatusColor,
    getStatusIcon,
    getStatusText,

    socket: socketRef.current,
  };

  return (
    <WhatsAppContext.Provider value={value}>
      {children}
    </WhatsAppContext.Provider>
  );
};

export const useWhatsApp = () => {
  const context = useContext(WhatsAppContext);
  if (!context) {
    throw new Error("useWhatsApp must be used within a WhatsAppProvider");
  }
  return context;
};
