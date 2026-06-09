import { useState } from 'react';

const getPlatformUI = (platform) => {
  switch (platform) {
    case 'IEEE Xplore':
      return { color: 'bg-blue-600' };
    case 'SpringerLink':
      return { color: 'bg-yellow-500' };
    case 'ScienceDirect':
      return { color: 'bg-orange-500' };
    default:
      return { color: 'bg-gray-500' };
  }
};

function EBookSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setResults([]);

    try {
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/library/ebook-search?query=${encodeURIComponent(query)}`);
      const data = await response.json();
      if (!data.success) throw new Error(data.error);
      setResults(data.results);
    } catch (err) {
      setError('Search failed. Please ensure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h3 className="text-2xl font-bold text-[#112D4E] mb-4">Unified E-Library Search</h3>
      <form onSubmit={handleSearch} className="flex gap-3 mb-6">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search all e-resources for topics like 'Machine Learning'..."
          className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3F72AF]"
        />
        <button 
          type="submit" 
          disabled={loading} 
          className="px-6 py-3 bg-[#3F72AF] text-white rounded-lg hover:bg-[#112D4E] disabled:opacity-50 font-semibold"
        >
          {loading ? <i className="fas fa-spinner fa-spin"></i> : <><i className="fas fa-search mr-2"></i>Search</>}
        </button>
      </form>

      {error && <div className="text-red-600 text-center p-4 bg-red-50 rounded-lg">{error}</div>}

      <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
        {results.map((item, index) => {
          const ui = getPlatformUI(item.platform);
          return (
            <a 
              href={item.link} 
              target="_blank" 
              rel="noopener noreferrer" 
              key={index} 
              className="block p-4 bg-gray-50 rounded-lg hover:shadow-md border border-transparent hover:border-blue-300 transition-all"
            >
              <div className="flex items-center gap-4">
                <div className={`flex-shrink-0 w-16 h-16 ${ui.color} rounded-md flex items-center justify-center text-white font-bold text-xs`}>
                  {item.platform.substring(0, 3).toUpperCase()}
                </div>
                <div className="flex-1">
                  <p className="font-bold text-[#112D4E] hover:underline">{item.title}</p>
                  <p className="text-sm text-gray-700 mt-1">{item.authors}</p>
                  <span className={`text-xs text-white ${ui.color} px-2 py-1 rounded-full mt-2 inline-block font-semibold`}>
                    {item.platform}
                  </span>
                </div>
                <i className="fas fa-external-link-alt text-gray-400"></i>
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}

export default EBookSearch;