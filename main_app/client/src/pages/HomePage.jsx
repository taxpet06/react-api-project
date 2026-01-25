import React, { useState } from 'react';
import { Music, Map as MapIcon, ArrowRight, Search, Calendar, Loader } from 'lucide-react';

export default function HomePage({ onEnterMap, onDirectSelect }) {
  // Data Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Search state
  const [keyword, setKeyword] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // Search Fetch
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!keyword.trim()) return;

    setIsSearching(true);
    try {
        // USE SEARCH DATES
        let url = `https://concert-planner.onrender.com/api/concerts?keyword=${encodeURIComponent(keyword)}`;
        if (startDate) url += `&startDate=${startDate}`;
        if (endDate) url += `&endDate=${endDate}`;

        const res = await fetch(url);
        const data = await res.json();
        setSearchResults(data);
    } catch (error) {
        console.error("Search failed", error);
    } finally {
        setIsSearching(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-black text-white flex flex-col items-center justify-start pt-20 p-6 relative overflow-y-auto">
      
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 opacity-20 pointer-events-none">
        <div className="absolute top-10 left-10 w-72 h-72 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl animate-blob"></div>
        <div className="absolute top-10 right-10 w-72 h-72 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-32 left-20 w-72 h-72 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-4000"></div>
      </div>

      <div className="relative z-10 text-center max-w-3xl w-full">
        <div className="flex justify-center mb-6">
          <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-sm border border-white/10">
            <Music className="w-12 h-12 text-purple-300" />
          </div>
        </div>
        
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-4 bg-clip-text text-transparent bg-gradient-to-r from-purple-200 to-blue-200">
          Concert Planner
        </h1>
        
        <p className="text-xl text-gray-300 mb-10">
          Never Worry, Plan Safely
        </p>

        {/*CONTROLS CONTAINER*/}
        <div className="bg-white/10 backdrop-blur-md border border-white/20 p-6 rounded-2xl shadow-2xl mb-10">
            
            {/*Date Range Selection*/}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                    <label className="block text-left text-sm font-bold text-gray-300 mb-1 ml-1">Start Date</label>
                    <div className="relative">
                        <Calendar className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                        <input 
                            type="date" 
                            className="w-full bg-white/5 border border-white/10 rounded-lg py-2 pl-10 pr-3 text-white focus:ring-2 focus:ring-purple-500 outline-none transition-all"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                        />
                    </div>
                </div>
                <div>
                    <label className="block text-left text-sm font-bold text-gray-300 mb-1 ml-1">End Date</label>
                    <div className="relative">
                        <Calendar className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                        <input 
                            type="date" 
                            className="w-full bg-white/5 border border-white/10 rounded-lg py-2 pl-10 pr-3 text-white focus:ring-2 focus:ring-purple-500 outline-none transition-all"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/*Search Bar*/}
            <form onSubmit={handleSearch} className="relative mb-6">
                <Search className="absolute left-4 top-3.5 h-5 w-5 text-gray-400" />
                <input 
                    type="text" 
                    placeholder="Search for an artist (e.g., Taylor Swift)..."
                    className="w-full bg-white/90 text-gray-900 rounded-full py-3 pl-12 pr-4 font-medium focus:ring-4 focus:ring-purple-500/50 outline-none shadow-lg"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                />
                <button 
                    type="submit"
                    className="absolute right-2 top-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-1.5 rounded-full font-bold text-sm transition-colors"
                >
                    {isSearching ? <Loader className="h-4 w-4 animate-spin" /> : 'Search'}
                </button>
            </form>

            {/*DIVIDER*/}
            <div className="flex items-center justify-center space-x-4 mb-6">
                <div className="h-px bg-white/20 w-full"></div>
                <span className="text-gray-400 text-sm font-bold">OR</span>
                <div className="h-px bg-white/20 w-full"></div>
            </div>

            {/*Go to Map Button*/}
            <button 
                onClick={() => onEnterMap({ start: startDate, end: endDate })}
                className="w-full group relative inline-flex items-center justify-center px-8 py-3 text-lg font-bold text-white transition-all duration-200 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl focus:outline-none hover:from-blue-500 hover:to-indigo-500 hover:shadow-lg hover:scale-[1.02]"
            >
                <MapIcon className="w-5 h-5 mr-2" />
                Explore on Map
                <ArrowRight className="w-5 h-5 ml-2 transition-transform group-hover:translate-x-1" />
            </button>
        </div>

        {/*SEARCH RESULTS*/}
        {searchResults.length > 0 && (
            <div className="w-full max-w-3xl animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
                <h3 className="text-left text-xl font-bold text-white mb-4">Search Results</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {searchResults.map((event) => (
                        <div 
                            key={event.id} 
                            onClick={() => onDirectSelect(event)} // Skip map, go to details
                            className="bg-white text-left p-4 rounded-xl shadow-lg hover:shadow-2xl hover:scale-[1.02] transition-all cursor-pointer group"
                        >
                            <div className="flex items-start space-x-4">
                                <img 
                                    src={event.imageUrl} 
                                    alt={event.name} 
                                    className="w-16 h-16 rounded-lg object-cover bg-gray-200"
                                />
                                <div>
                                    <h4 className="font-bold text-gray-900 group-hover:text-purple-600 line-clamp-1">{event.name}</h4>
                                    <p className="text-sm text-gray-500 mt-1">
                                        Date: {event.date}
                                    </p>
                                    <p className="text-sm text-gray-500">
                                        Location: {event.city}, {event.venueName}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )}

      </div>
    </div>
  );
}