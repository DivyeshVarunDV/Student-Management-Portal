import React from "react";

function TimetableSchedulerSimple() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F9F7F7] to-[#DBE2EF] p-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[#112D4E] mb-2">Time Table Scheduling</h1>
          <p className="text-[#3F72AF]">Schedule your classes and manage your timetable</p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100">
          <h3 className="text-lg font-bold text-[#112D4E] mb-4">Timetable Scheduler</h3>
          <p className="text-gray-600">
            This is a test version of the scheduler. The full version is being loaded...
          </p>
          
          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <h4 className="font-semibold text-blue-800 mb-2">Features Coming Soon:</h4>
            <ul className="text-blue-700 space-y-1">
              <li>• Schedule classes by subject and time</li>
              <li>• Conflict detection</li>
              <li>• Personal timetable management</li>
              <li>• Subject assignment tracking</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TimetableSchedulerSimple;