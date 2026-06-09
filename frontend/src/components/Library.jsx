import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";

function Library() {
  const [borrowedBooks, setBorrowedBooks] = useState([]);
  const [fines, setFines] = useState(0);
  const [searchResults, setSearchResults] = useState([]);
  const [eBookResults, setEBookResults] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [searchingEBooks, setSearchingEBooks] = useState(false);
  
  const { user } = useAuth();
  const studentId = user?.employee_id || "727723EUCI001";

  useEffect(() => {
    fetchBorrowedBooks();
  }, [studentId]);

  const fetchBorrowedBooks = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/library/borrowed/${studentId}`);
      const data = await response.json();
      if (data.success) {
        setBorrowedBooks(data.books);
        setFines(data.fines);
      }
    } catch (error) {
      console.error("Error fetching borrowed books:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    try {
      setSearching(true);
      setSearchResults([]);
      setEBookResults([]);
      
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/library/search?query=${encodeURIComponent(searchQuery)}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('Search response:', data);
      
      if (data.success && data.results) {
        setSearchResults(data.results);
      } else {
        console.error('Search failed:', data);
        setSearchResults([]);
      }
    } catch (error) {
      console.error("Error searching library:", error);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleEBookSearch = async () => {
    if (!searchQuery.trim()) return;
    
    try {
      setSearchingEBooks(true);
      setEBookResults([]);
      
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/library/ebook-search?query=${encodeURIComponent(searchQuery)}`);
      const data = await response.json();
      
      if (data.success && data.results) {
        setEBookResults(data.results);
      }
    } catch (error) {
      console.error("Error searching e-books:", error);
    } finally {
      setSearchingEBooks(false);
    }
  };

  const handleBookClick = (book) => {
    if (book.url) {
      window.open(book.url, '_blank');
    }
  };

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6 text-[#112D4E]">Digital Library</h1>
      
      {/* Unified Search Section */}
      <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
        <h2 className="text-xl font-semibold text-[#112D4E] mb-4">Search Catalog</h2>
        <form onSubmit={handleSearch} className="flex gap-2 mb-4">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search books, authors, subjects..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3F72AF]"
          />
          <button
            type="submit"
            disabled={searching}
            className="px-6 py-2 bg-[#3F72AF] text-white rounded-lg hover:bg-[#112D4E] disabled:opacity-50"
          >
            {searching ? "Searching..." : "Search"}
          </button>
        </form>
        
        {searchQuery.trim() && (
          <div className="mb-4">
            <button
              onClick={handleEBookSearch}
              disabled={searchingEBooks}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 text-sm"
            >
              {searchingEBooks ? "Searching E-Library..." : "🔍 Also search E-Library"}
            </button>
          </div>
        )}
        
        {searchResults.length > 0 && (
          <div className="mt-4">
            <h3 className="font-semibold mb-2">Physical Library Results:</h3>
            <div className="space-y-2">
              {searchResults.map((book, index) => (
                <div 
                  key={index} 
                  className="flex items-start gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => handleBookClick(book)}
                >
                  <div className="w-12 h-16 bg-[#3F72AF] rounded flex items-center justify-center text-white text-xs font-bold">
                    {book.title.substring(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-blue-600 hover:text-blue-800">{book.title}</h4>
                    <p className="text-gray-600">{book.author}</p>
                    <p className="text-sm text-green-600">{book.availability}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {eBookResults.length > 0 && (
          <div className="mt-6">
            <h3 className="font-semibold mb-2">E-Library Results:</h3>
            <div className="space-y-2">
              {eBookResults.map((item, index) => {
                const getPlatformColor = (platform) => {
                  switch (platform) {
                    case 'IEEE Xplore': return 'bg-blue-600';
                    case 'SpringerLink': return 'bg-yellow-500';
                    case 'ScienceDirect': return 'bg-orange-500';
                    default: return 'bg-gray-500';
                  }
                };
                return (
                  <a 
                    href={item.link} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    key={index} 
                    className="block p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-12 h-16 ${getPlatformColor(item.platform)} rounded flex items-center justify-center text-white text-xs font-bold`}>
                        {item.platform.substring(0, 3).toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium text-blue-600 hover:text-blue-800">{item.title}</h4>
                        <p className="text-gray-600">{item.authors}</p>
                        <span className={`text-xs text-white ${getPlatformColor(item.platform)} px-2 py-1 rounded-full mt-1 inline-block`}>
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
        )}
      </div>

      {/* My Library Account */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-[#112D4E] mb-4">My Library Account</h3>
        
        {loading ? (
          <p>Loading library data...</p>
        ) : (
          <div>
            {/* Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="p-4 bg-blue-50 rounded-lg">
                <h4 className="font-semibold text-[#3F72AF]">Borrowed Books</h4>
                <p className="text-2xl font-bold text-[#112D4E]">{borrowedBooks.length}</p>
              </div>
              <div className="p-4 bg-orange-50 rounded-lg">
                <h4 className="font-semibold text-[#3F72AF]">Outstanding Fines</h4>
                <p className="text-2xl font-bold text-orange-600">₹{fines.toFixed(2)}</p>
              </div>
            </div>

            {/* Borrowed Books List */}
            <div>
              <h4 className="font-semibold text-[#3F72AF] mb-3">Currently Borrowed</h4>
              {borrowedBooks.length > 0 ? (
                <div className="space-y-3">
                  {borrowedBooks.map(book => (
                    <div key={book.id} className="flex items-start gap-3 p-4 border rounded-lg">
                      <div className="w-12 h-16 bg-[#112D4E] rounded flex items-center justify-center text-white text-xs font-bold">
                        {book.title.substring(0, 2).toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start">
                          <div>
                            <h5 className="font-medium">{book.title}</h5>
                            <p className="text-gray-600">by {book.author}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm">Due: {book.dueDate}</p>
                            {book.isOverdue && (
                              <span className="text-red-600 text-sm font-semibold">Overdue</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No books currently borrowed</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Library;