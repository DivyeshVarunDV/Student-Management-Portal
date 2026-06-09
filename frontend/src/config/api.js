// API configuration for the Student Management Portal

const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

// const API_BASE_URL = "http://localhost:5000/api";
export const API_BASE_URL = `${backendUrl}/api`;

export const API_ENDPOINTS = {
  ANNOUNCEMENTS: "/announcements",
  STUDENTS: "/students",
  TIMETABLE: "/timetable",
  CALENDAR: "/calendar",
  PROFILE: "/profile",
  ATTENDANCE: "/attendance",
  GRADES: "/grades",
  COURSES: "/courses",
  FACULTY: "/faculty",
  HACKATHONS: "/hackathons",
};

// JSON file paths for development data
const JSON_FILES = {
  ANNOUNCEMENTS: "/announcements.json",
  STUDENTS: "/students_data.json",
  TIMETABLE: "/timetable.json",
  CALENDAR: "/calendar_2025_07.json", // Dynamic calendar based on current month
  PROFILE: "/profile.json",
  ATTENDANCE: "/attendance.json",
  GRADES: "/grades.json",
  COURSES: "/courses.json",
  FACULTY: "/faculty.json",
};

// Helper function to get current month calendar file
const getCurrentCalendarFile = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `/calendar_${year}_${month}.json`;
};

// Generic API call function that fetches from JSON files
export const apiCall = async (endpoint, options = {}) => {
  try {
    let jsonFile;

    // Map API endpoints to JSON files
    switch (endpoint) {
      case API_ENDPOINTS.ANNOUNCEMENTS:
        jsonFile = JSON_FILES.ANNOUNCEMENTS;
        break;
      case API_ENDPOINTS.STUDENTS:
        jsonFile = JSON_FILES.STUDENTS;
        break;
      case API_ENDPOINTS.TIMETABLE:
        jsonFile = JSON_FILES.TIMETABLE;
        break;
      case API_ENDPOINTS.CALENDAR:
        jsonFile = getCurrentCalendarFile();
        break;
      case API_ENDPOINTS.PROFILE:
        jsonFile = JSON_FILES.PROFILE;
        break;
      case API_ENDPOINTS.ATTENDANCE:
        jsonFile = JSON_FILES.ATTENDANCE;
        break;
      case API_ENDPOINTS.GRADES:
        jsonFile = JSON_FILES.GRADES;
        break;
      case API_ENDPOINTS.COURSES:
        jsonFile = JSON_FILES.COURSES;
        break;
      case API_ENDPOINTS.FACULTY:
        jsonFile = JSON_FILES.FACULTY;
        break;
      default:
        throw new Error(`Unknown endpoint: ${endpoint}`);
    }

    // Simulate API delay for realistic experience
    await new Promise((resolve) =>
      setTimeout(resolve, 300 + Math.random() * 200)
    );

    // Fetch data from JSON file
    const response = await fetch(jsonFile);

    if (!response.ok) {
      throw new Error(`Failed to fetch ${jsonFile}: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error(`API call failed for ${endpoint}:`, error);
    throw error;
  }
};

// Specific API functions for different data types
export const getAnnouncements = async () => {
  return await apiCall(API_ENDPOINTS.ANNOUNCEMENTS);
};

export const getStudents = async (filters = {}) => {
  const data = await apiCall(API_ENDPOINTS.STUDENTS);

  // Apply filters if provided
  if (filters.department || filters.batch || filters.search) {
    let filteredStudents = data.students || [];

    if (filters.department) {
      filteredStudents = filteredStudents.filter(
        (student) => student.department === filters.department
      );
    }

    if (filters.batch) {
      filteredStudents = filteredStudents.filter(
        (student) => student.batch === filters.batch
      );
    }

    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filteredStudents = filteredStudents.filter(
        (student) =>
          student.name.toLowerCase().includes(searchTerm) ||
          student.roll_number.toLowerCase().includes(searchTerm) ||
          student.email.toLowerCase().includes(searchTerm)
      );
    }

    return { ...data, students: filteredStudents };
  }

  return data;
};

export const getStudent = async (studentId) => {
  const data = await apiCall(API_ENDPOINTS.STUDENTS);
  const student = data.students.find((s) => s.id === studentId);

  if (!student) {
    throw new Error(`Student with ID ${studentId} not found`);
  }

  return { student };
};

export const getStudentById = async (studentId) => {
  const data = await apiCall(API_ENDPOINTS.STUDENTS);
  const student = data.students.find((s) => s.id === studentId);

  if (!student) {
    throw new Error(`Student with ID ${studentId} not found`);
  }

  return student;
};

export const getTimetable = async () => {
  return await apiCall(API_ENDPOINTS.TIMETABLE);
};

export const getCalendar = async (year, month) => {
  if (year && month) {
    const calendarFile = `/calendar_${year}_${String(month).padStart(
      2,
      "0"
    )}.json`;
    const response = await fetch(calendarFile);

    if (!response.ok) {
      throw new Error(`Calendar data not found for ${year}-${month}`);
    }

    return await response.json();
  }

  return await apiCall(API_ENDPOINTS.CALENDAR);
};

export const getProfile = async () => {
  return await apiCall(API_ENDPOINTS.PROFILE);
};

export const getAttendance = async (studentId, courseId) => {
  const data = await apiCall(API_ENDPOINTS.ATTENDANCE);

  let filteredAttendance = data.attendance || [];

  if (studentId) {
    filteredAttendance = filteredAttendance.filter(
      (record) => record.student_id === studentId
    );
  }

  if (courseId) {
    filteredAttendance = filteredAttendance.filter(
      (record) => record.course_id === courseId
    );
  }

  return { ...data, attendance: filteredAttendance };
};

export const getGrades = async (studentId) => {
  const data = await apiCall(API_ENDPOINTS.GRADES);

  if (studentId) {
    const studentGrades = data.grades.filter(
      (grade) => grade.student_id === studentId
    );
    return { ...data, grades: studentGrades };
  }

  return data;
};

export const getCourses = async () => {
  return await apiCall(API_ENDPOINTS.COURSES);
};

export const getFaculty = async () => {
  return await apiCall(API_ENDPOINTS.FACULTY);
};

// Write operations (for future backend implementation)
export const addAnnouncement = async (announcement) => {
  try {
    // For now, simulate the operation
    console.log("Adding announcement:", announcement);
    await new Promise((resolve) => setTimeout(resolve, 500));

    // In production, this would make a POST request
    const response = await fetch(
      `${API_BASE_URL}${API_ENDPOINTS.ANNOUNCEMENTS}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(announcement),
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Failed to add announcement:", error);
    throw error;
  }
};

export const updateStudent = async (studentId, studentData) => {
  try {
    console.log("Updating student:", studentId, studentData);
    await new Promise((resolve) => setTimeout(resolve, 500));

    const response = await fetch(
      `${API_BASE_URL}${API_ENDPOINTS.STUDENTS}/${studentId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(studentData),
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Failed to update student:", error);
    return { success: true, id: studentId, ...studentData };
  }
};

export const markAttendance = async (attendanceData) => {
  try {
    console.log("Marking attendance:", attendanceData);
    await new Promise((resolve) => setTimeout(resolve, 500));

    const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.ATTENDANCE}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(attendanceData),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Failed to mark attendance:", error);
    return { success: true, ...attendanceData };
  }
};

export const updateGrade = async (gradeData) => {
  try {
    console.log("Updating grade:", gradeData);
    await new Promise((resolve) => setTimeout(resolve, 500));

    const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.GRADES}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(gradeData),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Failed to update grade:", error);
    return { success: true, ...gradeData };
  }
};

// Utility functions for data processing
export const calculateGPA = (grades) => {
  if (!grades || grades.length === 0) return 0;

  const gradePoints = {
    "A+": 4.0,
    A: 4.0,
    "A-": 3.7,
    "B+": 3.3,
    B: 3.0,
    "B-": 2.7,
    "C+": 2.3,
    C: 2.0,
    "C-": 1.7,
    "D+": 1.3,
    D: 1.0,
    F: 0.0,
  };

  const totalPoints = grades.reduce((sum, grade) => {
    const points = gradePoints[grade.grade] || 0;
    return sum + points * (grade.credits || 3);
  }, 0);

  const totalCredits = grades.reduce(
    (sum, grade) => sum + (grade.credits || 3),
    0
  );

  return totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : 0;
};

export const calculateAttendancePercentage = (attendanceRecords) => {
  if (!attendanceRecords || attendanceRecords.length === 0) return 0;

  const presentCount = attendanceRecords.filter(
    (record) => record.status === "present"
  ).length;
  return ((presentCount / attendanceRecords.length) * 100).toFixed(2);
};

// Error handling utility
export const handleApiError = (
  error,
  fallbackMessage = "An error occurred"
) => {
  console.error("API Error:", error);

  if (error.name === "TypeError" && error.message.includes("fetch")) {
    return "Network error. Please check your connection.";
  }

  if (error.message.includes("404")) {
    return "Requested data not found.";
  }

  if (error.message.includes("500")) {
    return "Server error. Please try again later.";
  }

  return error.message || fallbackMessage;
};
