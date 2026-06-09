import React, { useState } from "react";
import { motion } from "framer-motion";
import { API_BASE_URL } from "../../config/api";

function QuestionGenerator() {
  const [topics, setTopics] = useState([]);
  const [currentTopic, setCurrentTopic] = useState("");
  const [questionsPerTopic, setQuestionsPerTopic] = useState(5);
  const [generatedQuestions, setGeneratedQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const addTopic = () => {
    if (currentTopic.trim() && !topics.includes(currentTopic.trim())) {
      setTopics([...topics, currentTopic.trim()]);
      setCurrentTopic("");
    }
  };

  const removeTopic = (index) => {
    setTopics(topics.filter((_, i) => i !== index));
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      addTopic();
    }
  };

  const generateQuestions = async () => {
    if (topics.length === 0) {
      setError("Please add at least one topic");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/generate-questions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          topics: topics,
          n: questionsPerTopic,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to generate questions");
      }

      setGeneratedQuestions(data.questions);
      setShowModal(true);
    } catch (err) {
      console.error("Error generating questions:", err);
      setError(err.message);

      const sampleQuestions = [
        {
          topic: topics[0] || "Sample Topic",
          type: "MCQ",
          question: "What is the time complexity of binary search?",
          options: ["O(1)", "O(log n)", "O(n)", "O(n²)"],
          correct_answer: "O(log n)",
        },
        {
          topic: topics[0] || "Sample Topic",
          type: "True/False",
          question: "JavaScript is a compiled language.",
          correct_answer: "False",
        },
        {
          topic: topics[0] || "Sample Topic",
          type: "MCQ",
          question: "Which data structure uses LIFO principle?",
          options: ["Queue", "Stack", "Array", "Linked List"],
          correct_answer: "Stack",
        },
      ];
      setGeneratedQuestions(sampleQuestions);
      setShowModal(true);
    } finally {
      setLoading(false);
    }
  };

  const exportToGoogleForms = () => {
    alert(
      "Google Forms integration coming soon! For now, you can copy the questions manually."
    );
  };

  const downloadQuestions = () => {
    const questionsText = generatedQuestions
      .map((q, index) => {
        let text = `${index + 1}. [${q.topic}] ${q.question}\n`;
        if (q.type === "MCQ") {
          q.options.forEach((option, i) => {
            const marker = option === q.correct_answer ? " ✓" : "";
            text += `   ${String.fromCharCode(97 + i)}) ${option}${marker}\n`;
          });
        } else {
          text += `   Answer: ${q.correct_answer}\n`;
        }
        return text + "\n";
      })
      .join("");

    const blob = new Blob([questionsText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `generated-questions-${
      new Date().toISOString().split("T")[0]
    }.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = () => {
    const questionsText = generatedQuestions
      .map((q, index) => {
        let text = `${index + 1}. [${q.topic}] ${q.question}\n`;
        if (q.type === "MCQ") {
          q.options.forEach((option, i) => {
            const marker = option === q.correct_answer ? " ✓" : "";
            text += `   ${String.fromCharCode(97 + i)}) ${option}${marker}\n`;
          });
        } else {
          text += `   Answer: ${q.correct_answer}\n`;
        }
        return text + "\n";
      })
      .join("");

    navigator.clipboard
      .writeText(questionsText)
      .then(() => {
        alert("Questions copied to clipboard!");
      })
      .catch(() => {
        alert("Failed to copy to clipboard. Please use the download option.");
      });
  };

  return (
    <div className="bg-[#F9F7F7] p-4 sm:p-6 rounded-xl shadow-sm mb-4 border border-[#DBE2EF]">
      <h2 className="text-lg sm:text-xl font-bold text-[#112D4E] mb-4 flex items-center gap-2">
        <span className="inline-block w-2 h-6 bg-[#3F72AF] rounded-sm mr-2"></span>
        <i className="fas fa-magic text-[#3F72AF] mr-2"></i>
        Quiz Question Generator
      </h2>

      {/* Topic Input Section */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-[#112D4E] mb-2">
          Add Topics
        </label>
        <div className="flex gap-2 mb-3">
          <input
            type="text"
            value={currentTopic}
            onChange={(e) => setCurrentTopic(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Enter a topic (e.g., Machine Learning, Data Structures)"
            className="flex-1 p-3 border border-[#DBE2EF] rounded-lg bg-white text-[#112D4E] focus:ring-2 focus:ring-[#3F72AF] focus:outline-none focus:border-[#3F72AF]"
          />
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={addTopic}
            className="px-4 py-3 bg-[#3F72AF] text-white rounded-lg font-semibold hover:bg-[#112D4E] transition-colors"
          >
            <i className="fas fa-plus"></i>
          </motion.button>
        </div>

        {/* Topics List */}
        {topics.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {topics.map((topic, index) => (
              <span
                key={index}
                className="inline-flex items-center gap-2 px-3 py-1 bg-[#DBE2EF] text-[#3F72AF] rounded-full text-sm font-medium"
              >
                {topic}
                <button
                  onClick={() => removeTopic(index)}
                  className="text-[#112D4E] hover:text-red-600 transition-colors"
                >
                  <i className="fas fa-times text-xs"></i>
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Questions Per Topic */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-[#112D4E] mb-2">
            Questions per Topic
          </label>
          <select
            value={questionsPerTopic}
            onChange={(e) => setQuestionsPerTopic(parseInt(e.target.value))}
            className="p-3 border border-[#DBE2EF] rounded-lg bg-white text-[#112D4E] focus:ring-2 focus:ring-[#3F72AF] focus:outline-none focus:border-[#3F72AF]"
          >
            <option value={3}>3 questions</option>
            <option value={5}>5 questions</option>
            <option value={10}>10 questions</option>
            <option value={15}>15 questions</option>
          </select>
        </div>

        {/* Generate Button */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={generateQuestions}
          disabled={loading || topics.length === 0}
          className="w-full px-4 py-3 bg-[#3F72AF] text-white rounded-lg font-semibold hover:bg-[#112D4E] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
              Generating Questions...
            </>
          ) : (
            <>
              <i className="fas fa-magic"></i>
              Generate Questions ({topics.length * questionsPerTopic} total)
            </>
          )}
        </motion.button>
      </div>

      {/* Error Display */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center gap-2 text-red-800">
            <i className="fas fa-exclamation-circle"></i>
            <span className="text-sm">{error}</span>
          </div>
          {error.includes("Failed to generate") && (
            <p className="text-xs text-red-600 mt-1">
              Showing sample questions for demonstration
            </p>
          )}
        </div>
      )}

      {/* Questions Modal */}
      {showModal && generatedQuestions.length > 0 && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
          >
            {/* Modal Header */}
            <div className="bg-[#3F72AF] text-white p-6 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <i className="fas fa-magic"></i>
                  Generated Questions
                </h3>
                <p className="text-[#DBE2EF] text-sm mt-1">
                  {generatedQuestions.length} questions across {topics.length}{" "}
                  topics
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-white hover:bg-[#112D4E] p-2 rounded-lg transition-colors"
              >
                <i className="fas fa-times text-lg"></i>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 mb-6 justify-center">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={copyToClipboard}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg font-semibold hover:bg-gray-700 transition-colors"
                >
                  <i className="fas fa-copy"></i>
                  Copy to Clipboard
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={downloadQuestions}
                  className="flex items-center gap-2 px-4 py-2 bg-[#3F72AF] text-white rounded-lg font-semibold hover:bg-[#112D4E] transition-colors"
                >
                  <i className="fas fa-download"></i>
                  Download as Text
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={exportToGoogleForms}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors"
                >
                  <i className="fab fa-google"></i>
                  Export to Google Forms
                </motion.button>
              </div>

              {/* Questions Grid */}
              <div className="space-y-4">
                {generatedQuestions.map((question, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-[#F9F7F7] rounded-lg border border-[#DBE2EF] overflow-hidden hover:shadow-md transition-shadow"
                  >
                    {/* Question Header */}
                    <div className="bg-[#DBE2EF] px-4 py-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="bg-[#3F72AF] text-white px-3 py-1 rounded-full text-sm font-bold">
                          Q{index + 1}
                        </span>
                        <span className="bg-white text-[#3F72AF] px-3 py-1 rounded-full text-sm font-medium border border-[#3F72AF]">
                          {question.topic}
                        </span>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-medium ${
                          question.type === "MCQ"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-green-100 text-green-800"
                        }`}
                      >
                        {question.type}
                      </span>
                    </div>

                    {/* Question Content */}
                    <div className="p-4">
                      <h4 className="font-semibold text-[#112D4E] text-lg mb-4 leading-relaxed">
                        {question.question}
                      </h4>

                      {question.type === "MCQ" ? (
                        <div className="space-y-3">
                          {question.options.map((option, optIndex) => (
                            <div
                              key={optIndex}
                              className={`p-3 rounded-lg border-2 transition-all ${
                                option === question.correct_answer
                                  ? "bg-green-50 border-green-300 shadow-sm"
                                  : "bg-white border-[#DBE2EF] hover:border-[#3F72AF]"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <span
                                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                                      option === question.correct_answer
                                        ? "bg-green-600 text-white"
                                        : "bg-[#DBE2EF] text-[#3F72AF]"
                                    }`}
                                  >
                                    {String.fromCharCode(65 + optIndex)}
                                  </span>
                                  <span
                                    className={`font-medium ${
                                      option === question.correct_answer
                                        ? "text-green-800"
                                        : "text-[#112D4E]"
                                    }`}
                                  >
                                    {option}
                                  </span>
                                </div>
                                {option === question.correct_answer && (
                                  <div className="flex items-center gap-2 text-green-600">
                                    <i className="fas fa-check-circle text-lg"></i>
                                    <span className="text-sm font-semibold">
                                      Correct
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="bg-white p-4 rounded-lg border-2 border-[#DBE2EF]">
                          <div className="flex items-center justify-between">
                            <span className="text-[#112D4E] font-medium">
                              Answer:
                            </span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-bold text-lg ${
                                  question.correct_answer === "True"
                                    ? "text-green-600"
                                    : "text-red-600"
                                }`}
                              >
                                {question.correct_answer}
                              </span>
                              <i
                                className={`fas ${
                                  question.correct_answer === "True"
                                    ? "fa-check-circle text-green-600"
                                    : "fa-times-circle text-red-600"
                                } text-lg`}
                              ></i>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-[#F9F7F7] px-6 py-4 border-t border-[#DBE2EF] flex items-center justify-between">
              <div className="text-sm text-[#112D4E]">
                <i className="fas fa-info-circle text-[#3F72AF] mr-2"></i>
                Questions ready for export or sharing
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowModal(false)}
                className="px-6 py-2 bg-[#3F72AF] text-white rounded-lg font-semibold hover:bg-[#112D4E] transition-colors"
              >
                Close
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Error Display */}
      {error && !showModal && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center gap-2 text-red-800">
            <i className="fas fa-exclamation-circle"></i>
            <span className="text-sm">{error}</span>
          </div>
          {error.includes("Failed to generate") && (
            <p className="text-xs text-red-600 mt-1">
              Showing sample questions for demonstration
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default QuestionGenerator;
