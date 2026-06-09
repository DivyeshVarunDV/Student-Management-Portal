import React, { useEffect, useState } from "react";
import { useWhatsApp } from "../../context/WhatsAppContext";

function StudentDM() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const {
    whatsappStatus,
    isConnected,
    sendWhatsAppMessage,
    getStatusColor,
    getStatusIcon,
    getStatusText,
  } = useWhatsApp();

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const res = await fetch("/students_data.json");
        if (!res.ok) throw new Error("Failed to load data");
        const data = await res.json();
        setStudents(data.students || []);
      } catch (err) {
        console.error("Error fetching data:", err);
        setError(err.message);
        setStudents([
          {
            id: 1,
            name: "John Doe",
            roll_number: "727723EUCI001",
            phone: "9876543210",
          },
          {
            id: 2,
            name: "Jane Smith",
            roll_number: "727723EUCI002",
            phone: "9876543211",
          },
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchStudents();
  }, []);

  const filteredStudents = students.filter(
    (student) =>
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.roll_number.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSendMessage = async () => {
    if (!selectedStudent || !message.trim()) {
      alert("Please select a student and enter a message");
      return;
    }

    if (!isConnected) {
      alert("WhatsApp is not connected. Please check the connection status.");
      return;
    }

    setSending(true);

    try {
      const result = await sendWhatsAppMessage(selectedStudent.phone, message, {
        studentName: selectedStudent.name,
        rollNumber: selectedStudent.roll_number,
      });

      alert(`✅ Message sent successfully to ${selectedStudent.name}`);
      setMessage("");
      console.log("Message sent:", result);
    } catch (error) {
      console.error("Error sending message:", error);
      alert(`❌ Failed to send message: ${error.message}`);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-[#F9F7F7] p-4 sm:p-6 rounded-xl shadow-sm mb-4 border border-[#DBE2EF]">
        <h2 className="text-lg sm:text-xl font-bold text-[#112D4E] mb-4 flex items-center gap-2">
          <span className="inline-block w-2 h-6 bg-[#3F72AF] rounded-sm mr-2"></span>
          Student Direct Messaging
        </h2>
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-6 w-6 border-4 border-[#3F72AF] border-t-transparent"></div>
          <span className="ml-3 text-[#112D4E]">Loading students...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F9F7F7] p-4 sm:p-6 rounded-xl shadow-sm mb-4 border border-[#DBE2EF]">
      <div className="flex items-center justify-between mb-4">
        {/* <h2 className="text-lg sm:text-xl font-bold text-[#112D4E] flex items-center gap-2">
          <span className="inline-block w-2 h-6 bg-[#3F72AF] rounded-sm mr-2"></span>
          Student Direct Messaging
        </h2> */}

        {/* WhatsApp Status Indicator */}
        <div className={`flex items-center gap-2 text-sm ${getStatusColor()}`}>
          <i className={getStatusIcon()}></i>
          <span>{getStatusText()}</span>
        </div>
      </div>

      {/* WhatsApp Status Warning */}
      {!isConnected && (
        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <div className="flex items-center gap-2 text-yellow-800">
            <i className="fas fa-exclamation-triangle"></i>
            <span className="text-sm">
              {whatsappStatus === "qr"
                ? "Please scan the QR code in the server console to connect WhatsApp"
                : "WhatsApp is not connected. Messages cannot be sent until connected."}
            </span>
          </div>
        </div>
      )}

      {!selectedStudent && (
        <div className="mb-4">
          <input
            type="text"
            placeholder="Search by name or roll number"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full p-2 border border-[#DBE2EF] rounded-lg bg-white text-[#112D4E] focus:ring-2 focus:ring-[#3F72AF] focus:outline-none focus:border-[#3F72AF]"
          />
        </div>
      )}

      {!selectedStudent && (
        <div className="mb-4">
          <label className="block text-sm font-medium text-[#112D4E] mb-1">
            Select Student:
          </label>
          <div className="max-h-40 overflow-y-auto rounded-lg bg-white border border-[#DBE2EF] divide-y divide-[#DBE2EF]">
            {filteredStudents.length > 0 ? (
              filteredStudents.map((student) => (
                <div
                  key={student.id}
                  onClick={() => setSelectedStudent(student)}
                  className={`p-2 px-3 cursor-pointer transition-colors ${
                    selectedStudent?.id === student.id
                      ? "bg-[#DBE2EF]"
                      : "hover:bg-[#DBE2EF]/60"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-[#112D4E]">
                        {student.name}
                      </div>
                      <div className="text-sm text-[#3F72AF]">
                        {student.roll_number}
                      </div>
                    </div>
                    <div className="text-xs text-[#3F72AF] bg-[#DBE2EF] px-2 py-1 rounded">
                      <i className="fab fa-whatsapp mr-1"></i>
                      {student.phone}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-3 text-center text-[#112D4E]/60">
                No students found
              </div>
            )}
          </div>
        </div>
      )}

      {selectedStudent && (
        <div
          className="mb-4 p-3 bg-white rounded-lg border border-[#DBE2EF] cursor-pointer hover:bg-[#DBE2EF]/30 transition-colors"
          onClick={() => setSelectedStudent(null)}
        >
          <div className="text-sm text-[#3F72AF] mb-1">
            Selected Student (Click to change)
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-[#112D4E]">
                {selectedStudent.name}
              </div>
              <div className="text-sm text-[#3F72AF]">
                {selectedStudent.roll_number}
              </div>
            </div>
            <div className="text-xs text-[#3F72AF] bg-[#DBE2EF] px-2 py-1 rounded">
              <i className="fab fa-whatsapp mr-1"></i>
              {selectedStudent.phone}
            </div>
          </div>
        </div>
      )}

      {selectedStudent && (
        <div className="mb-4">
          <label className="block text-sm font-medium text-[#112D4E] mb-1">
            WhatsApp Message
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type your message... (Tamil/English supported)"
            rows={4}
            className="w-full p-3 rounded-lg border border-[#DBE2EF] bg-white text-[#112D4E] focus:ring-2 focus:ring-[#3F72AF] focus:outline-none focus:border-[#3F72AF] resize-none"
          />
          <div className="mt-1 text-xs text-[#3F72AF]">
            Message will be sent via WhatsApp to +91 {selectedStudent.phone}
          </div>
        </div>
      )}

      <button
        onClick={handleSendMessage}
        disabled={
          !selectedStudent || !message.trim() || sending || !isConnected
        }
        className="w-full px-4 py-2 bg-[#3F72AF] text-white rounded-lg font-semibold hover:bg-[#112D4E] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {sending ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
            Sending...
          </>
        ) : (
          <>
            <i className="fab fa-whatsapp"></i>
            Send WhatsApp Message
          </>
        )}
      </button>

      {error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center gap-2 text-red-800">
            <i className="fas fa-exclamation-circle"></i>
            <span className="text-sm">Error: {error}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentDM;
