import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';

function WhatsAppConnection() {
  const [socket, setSocket] = useState(null);
  const [status, setStatus] = useState('disconnected');
  const [qrCode, setQrCode] = useState(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [message, setMessage] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [sentMessages, setSentMessages] = useState([]);
  const [useReal, setUseReal] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [connectionError, setConnectionError] = useState(null);
  const [debugInfo, setDebugInfo] = useState([]);

  const mockQrCode = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjU2IiBoZWlnaHQ9IjI1NiIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjU2IiBoZWlnaHQ9IjI1NiIgZmlsbD0iI2ZmZiIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBkb21pbmFudC1iYXNlbGluZT0ibWlkZGxlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXNpemU9IjE0Ij5Nb2NrIFFSIENvZGU8L3RleHQ+PC9zdmc+';

  const addDebug = (msg) => {
    setDebugInfo(prev => [...prev.slice(-4), `${new Date().toLocaleTimeString()}: ${msg}`]);
  };

  useEffect(() => {
    if (!useReal) return;

    const newSocket = io('http://localhost:5000', {
      timeout: 10000,
      forceNew: true
    });
    setSocket(newSocket);
    setConnectionError(null);

    newSocket.on('connect', () => {
      addDebug('Connected to backend');
      setStatus('connecting');
      setConnectionError(null);
    });

    newSocket.on('connect_error', (error) => {
      setConnectionError('Backend server not running');
      setStatus('error');
    });

    newSocket.on('qr', (qrData) => {
      setQrCode(qrData);
      setStatus('qr');
    });

    newSocket.on('ready', () => {
      setIsConnected(true);
      setStatus('ready');
      setQrCode(null);
    });

    newSocket.on('disconnected', () => {
      setIsConnected(false);
      setStatus('disconnected');
      setQrCode(null);
    });

    return () => newSocket.close();
  }, [useReal]);

  const handleConnect = () => {
    if (useReal && socket) {
      socket.emit('restart_whatsapp');
      setStatus('connecting');
    } else {
      setStatus('qr');
      setTimeout(() => {
        setStatus('ready');
        setIsConnected(true);
      }, 3000);
    }
  };

  const handleSendMessage = () => {
    if (!phoneNumber || !message) return;
    
    if (useReal && socket && isConnected) {
      socket.emit('send_message', { phone: phoneNumber, message: message });
    }
    
    setSentMessages(prev => [...prev, {
      phone: phoneNumber,
      message: message,
      timestamp: new Date().toLocaleTimeString(),
      type: useReal ? 'real' : 'mock'
    }]);
    setMessage('');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-green-500 to-green-600 rounded-2xl mb-4 shadow-lg">
          <i className="fab fa-whatsapp text-2xl text-white"></i>
        </div>
        <h2 className="text-2xl font-bold text-[#112D4E] mb-2">WhatsApp Integration</h2>
      </div>

      {/* Mode & Status Card */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg ${
            status === 'ready' ? 'bg-green-100 text-green-700' :
            status === 'qr' ? 'bg-blue-100 text-blue-700' :
            status === 'connecting' ? 'bg-yellow-100 text-yellow-700' :
            status === 'error' ? 'bg-red-100 text-red-700' :
            'bg-gray-100 text-gray-700'
          }`}>
            <i className={`fas ${
              status === 'ready' ? 'fa-check-circle' :
              status === 'qr' ? 'fa-qrcode' :
              status === 'connecting' ? 'fa-spinner fa-spin' :
              status === 'error' ? 'fa-exclamation-triangle' :
              'fa-times-circle'
            }`}></i>
            <span className="font-medium text-sm">
              {status === 'ready' ? 'Connected' :
               status === 'qr' ? 'Scan QR Code' :
               status === 'connecting' ? 'Connecting...' :
               status === 'error' ? 'Error' : 'Disconnected'}
            </span>
          </div>
          
          <button
            onClick={() => {
              setUseReal(!useReal);
              setStatus('disconnected');
              setIsConnected(false);
              setQrCode(null);
            }}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              useReal ? 'bg-green-600 text-white' : 'bg-blue-600 text-white'
            }`}
          >
            {useReal ? 'Real' : 'Mock'}
          </button>
        </div>

        {/* QR Code */}
        {status === 'qr' && (
          <div className="text-center mb-4">
            <div className="bg-gray-50 p-4 rounded-lg inline-block">
              <img 
                src={useReal && qrCode ? qrCode : mockQrCode} 
                alt="WhatsApp QR Code" 
                className="w-48 h-48" 
              />
            </div>
            <p className="text-sm text-gray-600 mt-2">
              {useReal ? 'Scan with WhatsApp' : 'Auto-connecting...'}
            </p>
          </div>
        )}

        {/* Action Buttons */}
        {!isConnected && (status === 'disconnected' || status === 'error') && (
          <button
            onClick={handleConnect}
            className="w-full px-4 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors"
          >
            Connect WhatsApp
          </button>
        )}

        {status === 'connecting' && useReal && (
          <div className="text-center">
            <p className="text-gray-600 mb-3 text-sm">Initializing WhatsApp...</p>
            <button
              onClick={() => {
                socket?.emit('restart_whatsapp');
                setStatus('connecting');
              }}
              className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm hover:bg-orange-700 transition-colors"
            >
              Force Restart
            </button>
          </div>
        )}

        {/* Error Message */}
        {connectionError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 mt-4">
            <p className="text-red-700 text-sm">{connectionError}</p>
          </div>
        )}
      </div>

      {/* Message Form */}
      {isConnected && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-[#112D4E] mb-4">Send Message</h3>
          <div className="space-y-4">
            <input
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="Phone number (e.g., 919876543210)"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type your message..."
              rows={3}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
            />
            <button
              onClick={handleSendMessage}
              disabled={!phoneNumber || !message}
              className="w-full px-4 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Send Message
            </button>
          </div>
        </div>
      )}

      {/* Sent Messages */}
      {sentMessages.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-[#112D4E]">Message History</h3>
            <span className="text-sm text-gray-500">{sentMessages.length} sent</span>
          </div>
          <div className="space-y-3 max-h-60 overflow-y-auto">
            {sentMessages.slice(-5).map((msg, index) => (
              <div key={index} className="bg-gray-50 p-3 rounded-lg">
                <div className="flex justify-between items-start mb-1">
                  <span className="font-medium text-green-600 text-sm">{msg.phone}</span>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-1 rounded ${
                      msg.type === 'real' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                    }`}>
                      {msg.type}
                    </span>
                    <span className="text-xs text-gray-500">{msg.timestamp}</span>
                  </div>
                </div>
                <p className="text-gray-700 text-sm">{msg.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Debug Toggle */}
      {useReal && (
        <div className="text-center">
          <button
            onClick={() => setShowDebug(!showDebug)}
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            {showDebug ? 'Hide' : 'Show'} Debug Info
          </button>
          {showDebug && debugInfo.length > 0 && (
            <div className="bg-gray-100 rounded-lg p-3 mt-2 text-left">
              {debugInfo.map((info, index) => (
                <div key={index} className="text-xs text-gray-600 font-mono">{info}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default WhatsAppConnection;