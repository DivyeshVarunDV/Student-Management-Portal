import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAuth } from "../../context/AuthContext";

export default function PortionsGraph() {
  const { user } = useAuth();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [newTopic, setNewTopic] = useState("");
  const [selectedModuleId, setSelectedModuleId] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  const [subjectModules, setSubjectModules] = useState({});

  useEffect(() => {
    if (user?.email) {
      fetchCoursesData();
    }
  }, [user?.email]);

  const fetchCoursesData = async () => {
    try {
      setLoading(true);
      const response = await fetch("/courses.json");
      const data = await response.json();

      const userCourses = data.courses.filter(
        (course) => course.instructor.email === user?.email
      );

      console.log("User email:", user?.email);
      console.log("Filtered courses for user:", userCourses);

      setCourses(userCourses);

      const modulesData = {};
      let moduleIdCounter = 1;

      userCourses.forEach((course) => {
        const modules = [];
        const syllabusKeys = Object.keys(course.syllabus);

        syllabusKeys.forEach((moduleTitle, index) => {
          const topics = course.syllabus[moduleTitle].map((topic) => ({
            name: topic,
            completed: false,
          }));

          modules.push({
            id: moduleIdCounter++,
            title: `Module ${index + 1}: ${moduleTitle}`,
            topics: topics,
          });
        });

        modulesData[course.course_name] = modules;
      });

      setSubjectModules(modulesData);

      if (userCourses.length > 0) {
        setSelectedSubject(userCourses[0].course_name);
      }
    } catch (error) {
      console.error("Error fetching courses data:", error);
    } finally {
      setLoading(false);
    }
  };

  const modules = subjectModules[selectedSubject] || [];
  const totalSlides = modules.length;

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % totalSlides);
  const prevSlide = () =>
    setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
  const goToSlide = (slideIndex) => setCurrentSlide(slideIndex);
  const openModal = (moduleId) => setSelectedModuleId(moduleId);
  const closeModal = () => setSelectedModuleId(null);

  const toggleTopic = (moduleId, topicIndex) => {
    setSubjectModules((prev) => ({
      ...prev,
      [selectedSubject]: prev[selectedSubject].map((module) =>
        module.id === moduleId
          ? {
              ...module,
              topics: module.topics.map((t, i) =>
                i === topicIndex ? { ...t, completed: !t.completed } : t
              ),
            }
          : module
      ),
    }));
  };

  const addTopic = () => {
    if (!newTopic.trim()) return;
    setSubjectModules((prev) => ({
      ...prev,
      [selectedSubject]: prev[selectedSubject].map((module) =>
        module.id === selectedModuleId
          ? {
              ...module,
              topics: [...module.topics, { name: newTopic, completed: false }],
            }
          : module
      ),
    }));
    setNewTopic("");
  };

  const calculateProgress = (module) => {
    const completed = module.topics.filter((t) => t.completed).length;
    return Math.round((completed / module.topics.length) * 100);
  };

  const selectedModule = modules.find((m) => m.id === selectedModuleId);

  if (loading) {
    return (
      <div className="w-full">
        <div className="bg-[#F9F7F7] rounded-lg p-4 border border-[#DBE2EF] text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#3F72AF] mx-auto mb-2"></div>
          <p className="text-sm text-[#112D4E]">Loading course data...</p>
        </div>
      </div>
    );
  }

  if (!user?.email) {
    return (
      <div className="w-full">
        <div className="bg-[#F9F7F7] rounded-lg p-4 border border-[#DBE2EF] text-center">
          <p className="text-sm text-[#112D4E]">
            Please log in to view your courses
          </p>
        </div>
      </div>
    );
  }

  if (!selectedSubject || modules.length === 0) {
    return (
      <div className="w-full">
        <div className="bg-[#F9F7F7] rounded-lg p-4 border border-[#DBE2EF] text-center">
          <p className="text-sm text-[#112D4E]">
            {Object.keys(subjectModules).length === 0
              ? `No courses assigned to ${user?.email}`
              : "No course data available"}
          </p>
        </div>
      </div>
    );
  }

  const ModuleModal = () => {
    if (!selectedModuleId || !selectedModule) return null;
    return (
      <div
        className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-[9999] p-2 sm:p-4 overflow-auto"
        onClick={closeModal}
      >
        <div
          className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl sm:max-w-3xl h-full sm:h-auto max-h-[95vh] p-2 sm:p-8 overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between mb-4">
            <h2 className="text-2xl font-bold">
              {selectedModule.title} Topics
            </h2>
            <button onClick={closeModal} className="text-gray-500 text-2xl">
              ×
            </button>
          </div>
          <ul className="space-y-3 mb-4">
            {selectedModule.topics.map((topic, idx) => (
              <li
                key={idx}
                className="flex justify-between items-center border-b pb-2"
              >
                <span>{topic.name}</span>
                <input
                  type="checkbox"
                  checked={topic.completed}
                  onChange={() => toggleTopic(selectedModule.id, idx)}
                  className="w-5 h-5"
                />
              </li>
            ))}
          </ul>
          <div className="flex gap-3">
            <input
              type="text"
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              placeholder="Add new topic"
              className="flex-1 px-3 py-2 border rounded-lg"
              autoFocus
            />
            <button
              onClick={addTopic}
              className="px-4 py-2 bg-[#3F72AF] text-white rounded-lg hover:bg-[#112D4E]"
            >
              Add
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full">
      {/* Subject Dropdown */}
      <div className="mb-2">
        <label className="text-sm font-bold text-[#112D4E] mr-2">
          Select Subject:
        </label>
        <select
          value={selectedSubject}
          onChange={(e) => {
            setSelectedSubject(e.target.value);
            setCurrentSlide(0);
          }}
          className="border border-[#3F72AF] px-2 py-1 rounded text-sm"
        >
          <option value="" className="">
            Select Subject
          </option>
          {Object.keys(subjectModules).map((subject) => (
            <option key={subject} value={subject}>
              {subject}
            </option>
          ))}
        </select>
      </div>

      {/* Heading */}
      <div className="mb-2">
        <h2 className="text-sm font-bold text-[#112D4E] mb-1 flex items-center gap-1">
          <span className="inline-block w-1 h-3 bg-[#3F72AF] rounded-sm"></span>
          Course Progress
        </h2>
      </div>

      {/* Carousel */}
      <div className="relative bg-[#F9F7F7] rounded-lg p-2 border border-[#DBE2EF]">
        {totalSlides > 1 && (
          <>
            <button
              onClick={prevSlide}
              className="absolute left-1 top-1/2 -translate-y-1/2 z-10 w-5 h-5 bg-[#3F72AF] text-white rounded-full flex items-center justify-center hover:bg-[#112D4E] transition-colors text-xs"
            >
              ←
            </button>
            <button
              onClick={nextSlide}
              className="absolute right-1 top-1/2 -translate-y-1/2 z-10 w-5 h-5 bg-[#3F72AF] text-white rounded-full flex items-center justify-center hover:bg-[#112D4E] transition-colors text-xs"
            >
              →
            </button>
          </>
        )}

        <div className="overflow-hidden w-full">
          <motion.div
            className="flex transition-transform duration-300 ease-in-out"
            style={{
              width: `${totalSlides * 90}%`,
              transform: `translateX(-${currentSlide * (100 / totalSlides)}%)`,
            }}
          >
            {modules.map((module) => {
              const progress = calculateProgress(module);
              return (
                <div
                  key={module.id}
                  className="w-full flex-shrink-0 px-1 truncate max-w-[300px]"
                >
                  <motion.div className="bg-white rounded-lg p-2 shadow-sm border border-[#DBE2EF] hover:shadow-md transition-all duration-300 max-w-[300px]">
                    <div className="flex justify-between items-center mb-2">
                      <h3
                        className="text-xs font-bold text-[#112D4E] truncate pr-2 flex-1 overflow-hidden text-ellipsis whitespace-nowrap max-w-[120px]"
                        title={module.title}
                      >
                        Module {modules.indexOf(module) + 1}
                      </h3>
                      <div className="text-sm font-bold text-[#112D4E] flex-shrink-0">
                        {progress}%
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-[#DBE2EF] rounded-full overflow-hidden mb-2">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 1 }}
                        className={`h-full transition-all duration-500 ${
                          progress >= 80
                            ? "bg-green-500"
                            : progress >= 60
                            ? "bg-blue-500"
                            : progress >= 40
                            ? "bg-yellow-500"
                            : progress >= 20
                            ? "bg-orange-500"
                            : "bg-red-400"
                        }`}
                      ></motion.div>
                    </div>
                    <div className="flex justify-between items-center mb-2 text-xs">
                      <span className="text-[#3F72AF]">
                        {module.topics.filter((t) => t.completed).length}/
                        {module.topics.length} topics
                      </span>
                    </div>
                    <button
                      onClick={() => openModal(module.id)}
                      className="w-full px-2 py-1 rounded text-xs font-semibold transition-colors bg-[#3F72AF] text-white hover:bg-[#112D4E]"
                    >
                      View
                    </button>
                  </motion.div>
                </div>
              );
            })}
          </motion.div>
        </div>

        {/* Slide Indicators */}
        {totalSlides > 1 && (
          <div className="flex justify-center mt-2 space-x-1">
            {modules.map((_, index) => (
              <button
                key={index}
                onClick={() => goToSlide(index)}
                className={`w-1.5 h-1.5 rounded-full transition-colors ${
                  index === currentSlide ? "bg-[#3F72AF]" : "bg-[#DBE2EF]"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Summary Stats */}
      <div className="mt-2 grid grid-cols-3 gap-1">
        <div className="bg-[#F9F7F7] rounded p-1 text-center border border-[#DBE2EF]">
          <div className="text-xs font-bold text-[#112D4E]">
            {modules.length}
          </div>
          <div className="text-xs text-[#3F72AF]">Modules</div>
        </div>
        <div className="bg-[#F9F7F7] rounded p-1 text-center border border-[#DBE2EF]">
          <div className="text-xs font-bold text-[#112D4E]">
            {modules.reduce(
              (acc, m) => acc + m.topics.filter((t) => t.completed).length,
              0
            )}
          </div>
          <div className="text-xs text-[#3F72AF]">Done</div>
        </div>
        <div className="bg-[#F9F7F7] rounded p-1 text-center border border-[#DBE2EF]">
          <div className="text-xs font-bold text-[#112D4E]">
            {Math.round(
              (modules.reduce(
                (acc, m) => acc + m.topics.filter((t) => t.completed).length,
                0
              ) /
                modules.reduce((acc, m) => acc + m.topics.length, 0)) *
                100
            ) || 0}
            %
          </div>
          <div className="text-xs text-[#3F72AF]">Total</div>
        </div>
      </div>

      <ModuleModal />
    </div>
  );
}
