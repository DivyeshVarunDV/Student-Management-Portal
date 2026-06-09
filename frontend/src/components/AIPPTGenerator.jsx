import React, { useState } from "react";

function AIPPTGenerator() {
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedPPT, setGeneratedPPT] = useState(null);
  const [pptSettings, setPptSettings] = useState({
    slides: 10,
    theme: 'professional',
    includeImages: true,
    bulletPoints: true
  });

  const handleFileUpload = (event) => {
    const files = Array.from(event.target.files);
    const newFiles = files.map(file => ({
      id: Date.now() + Math.random(),
      name: file.name,
      size: file.size,
      type: file.type,
      file: file
    }));
    
    setUploadedFiles(prev => [...prev, ...newFiles]);
  };

  const removeFile = (fileId) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== fileId));
  };

  const generatePPT = async () => {
    if (uploadedFiles.length === 0) {
      alert("Please upload at least one file");
      return;
    }

    setIsGenerating(true);
    
    // Simulate AI processing
    setTimeout(() => {
      const mockPPT = {
        id: Date.now(),
        title: `AI Generated Presentation - ${new Date().toLocaleDateString()}`,
        slides: [
          {
            id: 1,
            type: 'title',
            title: 'Introduction to Machine Learning',
            subtitle: 'Fundamentals and Applications',
            background: '#1e3a8a'
          },
          {
            id: 2,
            type: 'content',
            title: 'What is Machine Learning?',
            content: [
              'Machine Learning is a subset of Artificial Intelligence',
              'Enables computers to learn without explicit programming',
              'Uses algorithms to find patterns in data',
              'Applications: Image recognition, NLP, Recommendation systems'
            ],
            background: '#ffffff'
          },
          {
            id: 3,
            type: 'content',
            title: 'Types of Machine Learning',
            content: [
              'Supervised Learning: Uses labeled training data',
              'Unsupervised Learning: Finds patterns in unlabeled data',
              'Reinforcement Learning: Learns through trial and error',
              'Semi-supervised Learning: Combines both approaches'
            ],
            background: '#f8fafc'
          },
          {
            id: 4,
            type: 'image',
            title: 'ML Algorithm Workflow',
            content: ['Data Collection → Data Preprocessing → Model Training → Evaluation → Deployment'],
            image: 'https://via.placeholder.com/600x300/3b82f6/ffffff?text=ML+Workflow',
            background: '#ffffff'
          },
          {
            id: 5,
            type: 'conclusion',
            title: 'Key Takeaways',
            content: [
              'ML is transforming industries worldwide',
              'Understanding data is crucial for success',
              'Choose the right algorithm for your problem',
              'Continuous learning and adaptation is essential'
            ],
            background: '#059669'
          }
        ],
        createdAt: new Date().toISOString(),
        sourceFiles: uploadedFiles.map(f => f.name)
      };
      
      setGeneratedPPT(mockPPT);
      setIsGenerating(false);
      alert("✅ AI PPT generated successfully!");
    }, 3000);
  };

  const downloadPPT = () => {
    // Simulate download
    const link = document.createElement('a');
    link.href = '#';
    link.download = `${generatedPPT.title}.pptx`;
    alert("📥 PPT download started! (Simulated)");
  };

  const getFileIcon = (type) => {
    if (type.includes('pdf')) return 'fas fa-file-pdf text-red-500';
    if (type.includes('word') || type.includes('document')) return 'fas fa-file-word text-blue-500';
    if (type.includes('text')) return 'fas fa-file-alt text-gray-500';
    if (type.includes('image')) return 'fas fa-file-image text-green-500';
    return 'fas fa-file text-gray-400';
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F9F7F7] to-[#DBE2EF] p-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[#112D4E] mb-2">
            <i className="fas fa-magic mr-3 text-purple-600"></i>
            AI PPT Generator
          </h1>
          <p className="text-[#3F72AF]">Upload your documents and let AI create stunning presentations</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Upload Section */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
            <h3 className="text-xl font-bold text-[#112D4E] mb-6">
              <i className="fas fa-cloud-upload-alt mr-2 text-blue-500"></i>
              Upload Documents
            </h3>
            
            {/* File Upload Area */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center mb-6 hover:border-blue-400 transition-colors">
              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.txt,.ppt,.pptx,.jpg,.jpeg,.png"
                onChange={handleFileUpload}
                className="hidden"
                id="file-upload"
              />
              <label htmlFor="file-upload" className="cursor-pointer">
                <i className="fas fa-cloud-upload-alt text-4xl text-gray-400 mb-4"></i>
                <p className="text-lg font-medium text-gray-700 mb-2">
                  Drop files here or click to upload
                </p>
                <p className="text-sm text-gray-500">
                  Supports PDF, Word, Text, Images, PowerPoint files
                </p>
              </label>
            </div>

            {/* Uploaded Files List */}
            {uploadedFiles.length > 0 && (
              <div className="space-y-3 mb-6">
                <h4 className="font-semibold text-gray-700">Uploaded Files ({uploadedFiles.length})</h4>
                {uploadedFiles.map((file) => (
                  <div key={file.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <i className={getFileIcon(file.type)}></i>
                      <div>
                        <p className="font-medium text-gray-800 truncate max-w-[200px]">{file.name}</p>
                        <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => removeFile(file.id)}
                      className="text-red-500 hover:text-red-700 transition-colors"
                    >
                      <i className="fas fa-trash"></i>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* PPT Settings */}
            <div className="space-y-4 mb-6">
              <h4 className="font-semibold text-gray-700">Presentation Settings</h4>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Number of Slides</label>
                  <select
                    value={pptSettings.slides}
                    onChange={(e) => setPptSettings(prev => ({...prev, slides: parseInt(e.target.value)}))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value={5}>5 slides</option>
                    <option value={10}>10 slides</option>
                    <option value={15}>15 slides</option>
                    <option value={20}>20 slides</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Theme</label>
                  <select
                    value={pptSettings.theme}
                    onChange={(e) => setPptSettings(prev => ({...prev, theme: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="professional">Professional</option>
                    <option value="modern">Modern</option>
                    <option value="creative">Creative</option>
                    <option value="academic">Academic</option>
                  </select>
                </div>
              </div>
              
              <div className="flex gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={pptSettings.includeImages}
                    onChange={(e) => setPptSettings(prev => ({...prev, includeImages: e.target.checked}))}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-600">Include AI-generated images</span>
                </label>
                
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={pptSettings.bulletPoints}
                    onChange={(e) => setPptSettings(prev => ({...prev, bulletPoints: e.target.checked}))}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-600">Use bullet points</span>
                </label>
              </div>
            </div>

            {/* Generate Button */}
            <button
              onClick={generatePPT}
              disabled={uploadedFiles.length === 0 || isGenerating}
              className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGenerating ? (
                <>
                  <i className="fas fa-spinner fa-spin mr-2"></i>
                  Generating AI Presentation...
                </>
              ) : (
                <>
                  <i className="fas fa-magic mr-2"></i>
                  Generate AI PPT
                </>
              )}
            </button>
          </div>

          {/* Preview Section */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
            <h3 className="text-xl font-bold text-[#112D4E] mb-6">
              <i className="fas fa-eye mr-2 text-green-500"></i>
              Presentation Preview
            </h3>
            
            {!generatedPPT ? (
              <div className="flex items-center justify-center h-64 border-2 border-dashed border-gray-200 rounded-lg">
                <div className="text-center">
                  <i className="fas fa-presentation text-4xl text-gray-300 mb-4"></i>
                  <p className="text-gray-500">Upload files and generate PPT to see preview</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-gray-800">{generatedPPT.title}</h4>
                  <button
                    onClick={downloadPPT}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <i className="fas fa-download mr-2"></i>
                    Download PPT
                  </button>
                </div>
                
                <div className="grid grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                  {generatedPPT.slides.map((slide, index) => (
                    <div
                      key={slide.id}
                      className="border border-gray-200 rounded-lg p-3 hover:shadow-md transition-shadow cursor-pointer"
                      style={{ backgroundColor: slide.background }}
                    >
                      <div className="text-xs text-gray-500 mb-2">Slide {index + 1}</div>
                      <div className={`font-bold text-sm mb-2 ${slide.background === '#ffffff' || slide.background === '#f8fafc' ? 'text-gray-800' : 'text-white'}`}>
                        {slide.title}
                      </div>
                      {slide.subtitle && (
                        <div className={`text-xs mb-2 ${slide.background === '#ffffff' || slide.background === '#f8fafc' ? 'text-gray-600' : 'text-gray-200'}`}>
                          {slide.subtitle}
                        </div>
                      )}
                      {slide.content && (
                        <div className={`text-xs space-y-1 ${slide.background === '#ffffff' || slide.background === '#f8fafc' ? 'text-gray-700' : 'text-gray-100'}`}>
                          {slide.content.slice(0, 3).map((item, i) => (
                            <div key={i}>• {item}</div>
                          ))}
                          {slide.content.length > 3 && <div>...</div>}
                        </div>
                      )}
                      {slide.image && (
                        <div className="mt-2">
                          <img src={slide.image} alt="Slide content" className="w-full h-16 object-cover rounded" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                
                <div className="text-xs text-gray-500 mt-4">
                  Generated from: {generatedPPT.sourceFiles.join(', ')}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AIPPTGenerator;