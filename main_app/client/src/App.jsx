import React, { useState } from 'react';
import HomePage from './pages/HomePage';
import MapPage from './pages/MapPage';
import TripDetailsPage from './pages/TripDetailsPage';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function App() {
  const [currentView, setCurrentView] = useState('home');
  const [selectedEvent, setSelectedEvent] = useState(null);
  
  // Store data filter
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  const handleEnterMap = (range) => {
    setDateRange(range);
    setCurrentView('map');
  };

  const handleEventSelect = (event) => {
    setSelectedEvent(event);
    setCurrentView('details');
  };

  const handleBackToMap = () => {
    setSelectedEvent(null);
    setCurrentView('map');
  };
  
  const handleBackToHome = () => {
    setSelectedEvent(null);
    setCurrentView('home');
  }

  return (
    <div>
      {currentView === 'home' && (
        <HomePage 
            onEnterMap={handleEnterMap} 
            onDirectSelect={handleEventSelect} // Allows Home to jump straight to Details
        />
      )}
      
      {currentView === 'map' && (
        <MapPage 
            dateRange={dateRange} // Pass the dates to the map
            onEventSelect={handleEventSelect} 
            onBack={handleBackToHome}
        />
      )}
      
      {currentView === 'details' && selectedEvent && (
        <TripDetailsPage 
          event={selectedEvent} 
          onBack={handleBackToMap} 
        />
      )}
    </div>
  );
}