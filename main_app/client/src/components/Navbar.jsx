import React from 'react';
import { Link } from 'react-router-dom';
import { Map, Home } from 'lucide-react'; // Assuming you still have lucide-react installed

export default function Navbar() {
  return (
    <nav className="bg-slate-900 text-white p-4 shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        <Link to="/" className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400">
          Concert Planner
        </Link>
        
        <div className="flex space-x-6">
          <Link to="/" className="flex items-center space-x-2 hover:text-indigo-300 transition-colors">
            <Home size={20} />
            <span>Home</span>
          </Link>
          <Link to="/map" className="flex items-center space-x-2 hover:text-indigo-300 transition-colors">
            <Map size={20} />
            <span>Map</span>
          </Link>
        </div>
      </div>
    </nav>
  );
}