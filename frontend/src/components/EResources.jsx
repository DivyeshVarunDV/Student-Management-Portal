import React, { useState, useEffect } from "react";

function EResources() {
  const [selectedSubject, setSelectedSubject] = useState("");
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentFaculty, setCurrentFaculty] = useState(null);
  const [allFaculties, setAllFaculties] = useState([]);

  useEffect(() => {
    // Load all faculties
    const faculties = [
      {
        id: 'fac001',
        name: 'Dr. Ramaranjini',
        courses_teaching: ['DevOps', 'ASSP', 'DCN']
      },
      {
        id: 'fac002', 
        name: 'Dr. Priya Sharma',
        courses_teaching: ['ML', 'AI', 'DataScience']
      },
      {
        id: 'fac003',
        name: 'Prof. Rajesh Kumar',
        courses_teaching: ['WebDev', 'Mobile', 'Cloud']
      },
      {
        id: 'fac004',
        name: 'Dr. Anitha Reddy',
        courses_teaching: ['IoT', 'Embedded', 'VLSI']
      }
    ];
    
    setAllFaculties(faculties);
    setCurrentFaculty(faculties[0]);
    
    if (faculties[0].courses_teaching.length > 0) {
      setSelectedSubject(faculties[0].courses_teaching[0]);
      fetchResources(faculties[0].courses_teaching[0]);
    }
  }, []);

  const fetchResources = async (subject) => {
    setLoading(true);
    
    // Simulate API delay
    setTimeout(() => {
      const mockResources = {
        'DevOps': [
          {
            type: 'youtube',
            title: 'DevOps Complete Course',
            url: 'https://www.youtube.com/watch?v=hQcFE0RD0cQ',
            description: 'Complete DevOps tutorial covering CI/CD, Docker, Kubernetes',
            thumbnail: 'https://img.youtube.com/vi/hQcFE0RD0cQ/maxresdefault.jpg'
          },
          {
            type: 'google',
            title: 'Google Cloud DevOps',
            url: 'https://cloud.google.com/devops',
            description: 'Official Google Cloud DevOps documentation and best practices'
          },
          {
            type: 'reference',
            title: 'The DevOps Handbook',
            url: '#',
            description: 'Essential reading for DevOps practices and methodologies',
            author: 'Gene Kim, Patrick Debois'
          }
        ],
        'ASSP': [
          {
            type: 'youtube',
            title: 'Application Security Fundamentals',
            url: 'https://www.youtube.com/watch?v=F5KJVuii0Yw',
            description: 'Complete guide to application security and secure programming',
            thumbnail: 'https://img.youtube.com/vi/F5KJVuii0Yw/maxresdefault.jpg'
          },
          {
            type: 'google',
            title: 'OWASP Security Guide',
            url: 'https://owasp.org/www-project-application-security-verification-standard/',
            description: 'OWASP Application Security Verification Standard'
          },
          {
            type: 'reference',
            title: 'Web Application Security',
            url: '#',
            description: 'Comprehensive guide to web application security testing',
            author: 'Dafydd Stuttard, Marcus Pinto'
          }
        ],
        'DCN': [
          {
            type: 'youtube',
            title: 'Computer Networks Complete Course',
            url: 'https://www.youtube.com/watch?v=VwN91x5i25g',
            description: 'Complete computer networks course covering OSI, TCP/IP, routing',
            thumbnail: 'https://img.youtube.com/vi/VwN91x5i25g/maxresdefault.jpg'
          },
          {
            type: 'google',
            title: 'Google Network Documentation',
            url: 'https://cloud.google.com/network-connectivity/docs',
            description: 'Google Cloud networking concepts and implementation'
          },
          {
            type: 'reference',
            title: 'Computer Networking: A Top-Down Approach',
            url: '#',
            description: 'Comprehensive textbook on computer networking principles',
            author: 'James Kurose, Keith Ross'
          }
        ],
        'ML': [
          {
            type: 'youtube',
            title: 'Machine Learning Complete Course',
            url: 'https://www.youtube.com/watch?v=GwIo3gDZCVQ',
            description: 'Complete machine learning course from basics to advanced',
            thumbnail: 'https://img.youtube.com/vi/GwIo3gDZCVQ/maxresdefault.jpg'
          },
          {
            type: 'google',
            title: 'Google AI Education',
            url: 'https://ai.google/education/',
            description: 'Google AI courses and machine learning resources'
          },
          {
            type: 'reference',
            title: 'Pattern Recognition and Machine Learning',
            url: '#',
            description: 'Comprehensive ML textbook by Christopher Bishop',
            author: 'Christopher M. Bishop'
          }
        ],
        'AI': [
          {
            type: 'youtube',
            title: 'Artificial Intelligence Course',
            url: 'https://www.youtube.com/watch?v=JMUxmLyrhSk',
            description: 'Complete AI course covering algorithms and applications',
            thumbnail: 'https://img.youtube.com/vi/JMUxmLyrhSk/maxresdefault.jpg'
          },
          {
            type: 'google',
            title: 'Google AI Platform',
            url: 'https://cloud.google.com/ai-platform',
            description: 'Google Cloud AI and machine learning platform'
          },
          {
            type: 'reference',
            title: 'Artificial Intelligence: A Modern Approach',
            url: '#',
            description: 'Classic AI textbook by Russell and Norvig',
            author: 'Stuart Russell, Peter Norvig'
          }
        ],
        'DataScience': [
          {
            type: 'youtube',
            title: 'Data Science Complete Course',
            url: 'https://www.youtube.com/watch?v=ua-CiDNNj30',
            description: 'Complete data science course with Python and R',
            thumbnail: 'https://img.youtube.com/vi/ua-CiDNNj30/maxresdefault.jpg'
          },
          {
            type: 'google',
            title: 'Google Data Analytics',
            url: 'https://cloud.google.com/products/ai',
            description: 'Google Cloud data analytics and visualization tools'
          },
          {
            type: 'reference',
            title: 'Python for Data Analysis',
            url: '#',
            description: 'Essential Python tools for data analysis',
            author: 'Wes McKinney'
          }
        ]
      };
      
      setResources(mockResources[subject] || []);
      setLoading(false);
    }, 1000);
  };

  const handleFacultyChange = (facultyId) => {
    const faculty = allFaculties.find(f => f.id === facultyId);
    setCurrentFaculty(faculty);
    
    if (faculty.courses_teaching.length > 0) {
      setSelectedSubject(faculty.courses_teaching[0]);
      fetchResources(faculty.courses_teaching[0]);
    }
  };

  const handleSubjectChange = (subject) => {
    setSelectedSubject(subject);
    fetchResources(subject);
  };

  const getResourceIcon = (type) => {
    switch (type) {
      case 'youtube': return 'fab fa-youtube text-red-600';
      case 'google': return 'fab fa-google text-blue-600';
      case 'reference': return 'fas fa-book text-green-600';
      default: return 'fas fa-link text-gray-600';
    }
  };

  const getResourceColor = (type) => {
    switch (type) {
      case 'youtube': return 'border-red-200 bg-red-50';
      case 'google': return 'border-blue-200 bg-blue-50';
      case 'reference': return 'border-green-200 bg-green-50';
      default: return 'border-gray-200 bg-gray-50';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F9F7F7] to-[#DBE2EF] p-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[#112D4E] mb-2">
            <i className="fas fa-laptop-code mr-3 text-purple-600"></i>
            E-Resources
          </h1>
          <p className="text-[#3F72AF]">Digital learning resources for your subjects</p>
        </div>

        {/* Faculty Info & Subject Selection */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-[#112D4E]">
                Faculty Resources
              </h3>
              <p className="text-gray-600">Select faculty and subject to view resources</p>
            </div>
            
            <div className="flex items-center gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Faculty</label>
                <select
                  value={currentFaculty?.id || ''}
                  onChange={(e) => handleFacultyChange(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3F72AF] focus:border-transparent bg-white min-w-[200px]"
                >
                  {allFaculties.map((faculty) => (
                    <option key={faculty.id} value={faculty.id}>
                      {faculty.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          
          <div className="flex gap-4 flex-wrap">
            {currentFaculty?.courses_teaching?.map((subject) => (
              <button
                key={subject}
                onClick={() => handleSubjectChange(subject)}
                className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                  selectedSubject === subject
                    ? "bg-[#3F72AF] text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {subject}
              </button>
            ))}
          </div>
        </div>

        {/* Resources Grid */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
          <h3 className="text-xl font-bold text-[#112D4E] mb-6">
            Resources for {selectedSubject}
          </h3>
          
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#3F72AF]"></div>
              <span className="ml-3 text-[#3F72AF]">Loading resources...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {resources.map((resource, index) => (
                <div
                  key={index}
                  className={`border-2 rounded-lg p-6 transition-all hover:shadow-md ${getResourceColor(resource.type)}`}
                >
                  <div className="flex items-start gap-4">
                    <i className={`${getResourceIcon(resource.type)} text-2xl mt-1`}></i>
                    <div className="flex-1">
                      <h4 className="font-bold text-[#112D4E] mb-2">{resource.title}</h4>
                      <p className="text-gray-600 text-sm mb-3">{resource.description}</p>
                      
                      {resource.author && (
                        <p className="text-xs text-gray-500 mb-3">
                          <i className="fas fa-user mr-1"></i>
                          {resource.author}
                        </p>
                      )}
                      
                      <a
                        href={resource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center px-4 py-2 bg-[#3F72AF] text-white rounded-lg hover:bg-[#2e5a87] transition-colors text-sm"
                      >
                        <i className="fas fa-external-link-alt mr-2"></i>
                        Open Resource
                      </a>
                    </div>
                  </div>
                  
                  {resource.thumbnail && (
                    <div className="mt-4">
                      <img
                        src={resource.thumbnail}
                        alt={resource.title}
                        className="w-full h-32 object-cover rounded-lg"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          
          {!loading && resources.length === 0 && (
            <div className="text-center py-12">
              <i className="fas fa-search text-4xl text-gray-400 mb-4"></i>
              <p className="text-gray-600">No resources found for {selectedSubject}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default EResources;