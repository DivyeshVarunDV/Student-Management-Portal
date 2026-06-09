import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import DotGrid from "./Effects/DotGrid";

function Header() {
  const { user, logout } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [userImage, setUserImage] = useState(null);

  useEffect(() => {
    const fetchUserImage = async () => {
      if (user?.email) {
        try {
          const response = await fetch("/faculty.json");
          const data = await response.json();
          const currentFaculty = data.faculty.find(
            (f) => f.email === user.email
          );
          if (currentFaculty?.profile_picture) {
            setUserImage(currentFaculty.profile_picture);
          }
        } catch (error) {
          console.error("Failed to fetch user image:", error);
        }
      }
    };

    fetchUserImage();
  }, [user]);

  const handleLogout = () => {
    logout();
    setIsDropdownOpen(false);
  };

  return (
    <header className="relative z-50 bg-blue-600">
      {/* DotGrid Background */}
      <div className="absolute top-0 left-0 w-full h-full z-0 opacity-20 pointer-events-none overflow-hidden">
        <DotGrid
          dotSize={3}
          gap={4}
          baseColor="#ffffff"
          activeColor="#ffcccc"
          proximity={40}
          shockRadius={120}
          shockStrength={6}
          resistance={50}
          returnDuration={1}
        />
      </div>

      <div className="relative z-10">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                <Link
                  to="/"
                  className="hover:text-[#DBE2EF] transition-colors duration-200 flex items-center gap-2"
                >
                  <i className="fas fa-chalkboard-teacher text-[#DBE2EF]"></i>
                  <span className="hidden sm:inline">
                    Smart Classroom 
                  </span>
                  <span className="sm:hidden">SCM</span>
                </Link>
              </h1>
            </div>

            <nav className="flex items-center gap-4">
              <Link
                to="/dashboard"
                className="hidden md:flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-white hover:bg-[#3F72AF] hover:text-[#F9F7F7] transition-all duration-200"
              >
                <i className="fas fa-tachometer-alt text-sm"></i>
                Dashboard
              </Link>
              
              <Link
                to="/classroom"
                className="hidden md:flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-white hover:bg-[#3F72AF] hover:text-[#F9F7F7] transition-all duration-200"
              >
                <i className="fas fa-chalkboard text-sm"></i>
                Classroom
              </Link>
              
              <Link
                to="/analytics"
                className="hidden md:flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-white hover:bg-[#3F72AF] hover:text-[#F9F7F7] transition-all duration-200"
              >
                <i className="fas fa-chart-line text-sm"></i>
                Analytics
              </Link>
              
              <Link
                to="/students"
                className="hidden md:flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-white hover:bg-[#3F72AF] hover:text-[#F9F7F7] transition-all duration-200"
              >
                <i className="fas fa-users text-sm"></i>
                Students
              </Link>
              
              <Link
                to="/timetable-scheduler"
                className="hidden md:flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-white hover:bg-[#3F72AF] hover:text-[#F9F7F7] transition-all duration-200"
              >
                <i className="fas fa-calendar-plus text-sm"></i>
                Scheduler
              </Link>
              
              <Link
                to="/tools"
                className="hidden md:flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-white hover:bg-[#3F72AF] hover:text-[#F9F7F7] transition-all duration-200"
              >
                <i className="fas fa-tools text-sm"></i>
                Tools
              </Link>
              
              <Link
                to="/e-resources"
                className="hidden md:flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-white hover:bg-red-700 hover:text-[#DBE2EF] transition-all duration-200"
              >
                <i className="fas fa-laptop-code text-sm"></i>
                E-Resources
              </Link>
              
              <Link
                to="/ai-ppt-generator"
                className="hidden md:flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-white hover:bg-red-700 hover:text-[#DBE2EF] transition-all duration-200"
              >
                <i className="fas fa-magic text-sm"></i>
                AI PPT
              </Link>
              
              <Link
                to="/library"
                className="hidden md:flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-white hover:bg-[#3F72AF] hover:text-[#F9F7F7] transition-all duration-200"
              >
                <i className="fas fa-book text-sm"></i>
                Library
              </Link>

              {user ? (
                <div className="relative">
                  {/* Button that toggles dropdown */}
                  <button
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#3F72AF] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#DBE2EF] focus:ring-opacity-50 text-white"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#DBE2EF] flex items-center justify-center shadow-md overflow-hidden border-2 border-white">
                      {userImage ? (
                        <img
                          src={userImage}
                          alt={user.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = "none";
                            e.target.nextSibling.style.display = "flex";
                          }}
                        />
                      ) : null}
                      <div
                        className={`w-full h-full flex items-center justify-center ${
                          userImage ? "hidden" : "flex"
                        }`}
                      >
                        <i className="fas fa-user text-[#3F72AF] text-sm"></i>
                      </div>
                    </div>
                    <div className="hidden sm:block text-left">
                      <div className="font-semibold text-sm leading-tight">
                        {user.name}
                      </div>
                      <div className="text-xs text-[#DBE2EF] leading-tight">
                        {user.email}
                      </div>
                    </div>
                    <i
                      className={`fas fa-chevron-down text-xs text-[#DBE2EF] transition-transform duration-200 ${
                        isDropdownOpen ? "rotate-180" : ""
                      }`}
                    ></i>
                  </button>

                  {/* Dropdown */}
                  {isDropdownOpen && (
                    <>
                      {/* Overlay */}
                      <div
                        className="fixed inset-0 z-[9998]"
                        onClick={() => setIsDropdownOpen(false)}
                      ></div>

                      {/* Dropdown Menu */}
                      <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-2xl border border-gray-200 py-2 z-[9999]">
                        <div className="px-4 py-3 border-b border-gray-100">
                          <p className="text-sm font-medium text-gray-900">
                            {user.name}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {user.email}
                          </p>
                        </div>

                        <Link
                          to="/profile"
                          onClick={() => setIsDropdownOpen(false)}
                          className="block px-4 py-3 text-sm text-gray-700 hover:bg-blue-50 transition-colors duration-200"
                        >
                          <div className="flex items-center gap-3">
                            <i className="fas fa-user-circle text-gray-400"></i>
                            View Profile
                          </div>
                        </Link>

                        <div className="border-t border-gray-100">
                          <button
                            onClick={handleLogout}
                            className="w-full block px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors duration-200 text-left"
                          >
                            <div className="flex items-center gap-3">
                              <i className="fas fa-sign-out-alt text-red-400"></i>
                              Sign Out
                            </div>
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <Link
                  to="/login"
                  className="flex items-center gap-2 px-4 py-2 bg-red-700 rounded-lg text-sm font-medium text-white hover:bg-red-800 transition-all duration-200"
                >
                  <i className="fas fa-sign-in-alt text-sm"></i>
                  Login
                </Link>
              )}
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;
