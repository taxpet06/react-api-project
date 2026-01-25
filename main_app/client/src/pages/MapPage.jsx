import React, { useEffect, useRef, useState } from 'react';

const cityFocusStyles = [
  { featureType: "all", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "all", elementType: "geometry", stylers: [{ color: "#f5f5f5" }] },
  { featureType: "administrative.locality", elementType: "labels", stylers: [{ visibility: "on" }, { weight: 2 }] },
  { featureType: "water", elementType: "geometry", stylers: [{ visibility: "on" }, { color: "#2129b8ff" }, { lightness: 0 }] },
  { featureType: "water", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "road", stylers: [{ visibility: "off" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] }
];

// dateRange and onBack prop
export default function MapPage({ onEventSelect, dateRange, onBack }) {
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const [mapInstance, setMapInstance] = useState(null);
  
  const [apiKey, setApiKey] = useState(null);
  const [concerts, setConcerts] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [currentWeather, setCurrentWeather] = useState(null);
  const [isWeatherLoading, setIsWeatherLoading] = useState(false);

  const center = { lat: 51.5074, lng: -0.1278 }; 

  useEffect(() => {
    const initialize = async () => {
      try {
        const configRes = await fetch('https://concert-planner.onrender.com/api/config');
        const configData = await configRes.json();
        setApiKey(configData.googleMapsKey);

        // USE DATES FROM PROPS
        let url = 'https://concert-planner.onrender.com/api/concerts?';
        if (dateRange?.start) url += `startDate=${dateRange.start}&`;
        if (dateRange?.end) url += `endDate=${dateRange.end}`;
        
        const concertsRes = await fetch(url);
        const concertsData = await concertsRes.json();
        setConcerts(concertsData);
      } catch (error) {
        console.error("Initialization error:", error);
      }
    };
    initialize();
  }, [dateRange]); // Re-run if dateRange changes

  useEffect(() => {
    if (!apiKey) return;
    if (!window.google) {
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}`;
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
        script.onload = initMap;
      } else {
        initMap();
      }
  
      function initMap() {
        if (!mapRef.current || mapInstance) return; 
        const map = new window.google.maps.Map(mapRef.current, {
          center: center,
          zoom: 5,
          styles: cityFocusStyles,
          disableDefaultUI: true,
          gestureHandling: 'greedy',
          minZoom: 3, 
          maxZoom: 14,
          clickableIcons: false
        });
        setMapInstance(map);
      }
  }, [apiKey, mapInstance]);

  useEffect(() => {
    if (!mapInstance || concerts.length === 0) return;

    markersRef.current.forEach(marker => marker.setMap(null));
    markersRef.current = [];

    const groupedByCity = {};
    concerts.forEach(event => {
        const cityName = event.city;
        if (!groupedByCity[cityName]) {
            groupedByCity[cityName] = {
                lat: event.lat,
                lng: event.lng,
                city: cityName,
                events: []
            };
        }
        groupedByCity[cityName].events.push(event);
    });

    Object.values(groupedByCity).forEach(group => {
        const marker = new window.google.maps.Marker({
            position: { lat: group.lat, lng: group.lng },
            map: mapInstance,
            title: `${group.events.length} Concerts in ${group.city}`,
            icon: {
                path: window.google.maps.SymbolPath.CIRCLE,
                scale: 10 + (group.events.length * 0.5),
                fillColor: "#ff0000",
                fillOpacity: 0.8,
                strokeWeight: 2,
                strokeColor: "#FFFFFF",
            },
        });

        marker.addListener("click", () => {
            setSelectedLocation(group);
            fetchWeather(group.lat, group.lng);
        });

        markersRef.current.push(marker);
    });

  }, [mapInstance, concerts]);

  const fetchWeather = async (lat, lng) => {
    setIsWeatherLoading(true);
    setCurrentWeather(null); 
    try {
      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true`
      );
      const data = await response.json();
      setCurrentWeather(data.current_weather);
    } catch (error) {
      console.error("Failed to fetch weather:", error);
    } finally {
      setIsWeatherLoading(false);
    }
  };

  const getWeatherDescription = (code) => {
    if (code === 0) return "Clear Sky";
    if (code <= 3) return "Partly Cloudy";
    if (code <= 48) return "Foggy";
    if (code <= 67) return "Rainy";
    if (code <= 77) return "Snowy";
    if (code <= 82) return "Rain Showers";
    if (code <= 99) return "Thunderstorm";
    return "Unknown";
  };

  return (
    <div className="h-screen w-full relative bg-gray-100">
      
      {/* Back Button Overlay */}
      <button 
        onClick={onBack}
        className="absolute top-4 right-4 z-20 bg-white/90 backdrop-blur px-4 py-2 rounded-lg shadow-md hover:bg-white font-bold text-gray-700 transition-all"
      >
        ← Back to Home
      </button>

      <div ref={mapRef} className="w-full h-full" />

      {selectedLocation && (
        <div className="absolute top-4 left-4 bg-white/95 backdrop-blur p-5 rounded-xl shadow-2xl z-10 w-80 max-h-[80vh] flex flex-col border border-blue-100 animate-in fade-in slide-in-from-top-4 duration-300">
          
          <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-2">
            <div>
                <h3 className="font-bold text-gray-800 text-lg uppercase tracking-wide">
                {selectedLocation.city}
                </h3>
                <span className="text-xs text-blue-500 font-bold">{selectedLocation.events.length} Event(s) Found</span>
            </div>
            <button 
                onClick={() => setSelectedLocation(null)}
                className="text-gray-400 hover:text-gray-600"
            >
                ✕
            </button>
          </div>
          
          <div className="mb-4 bg-blue-50 p-3 rounded-lg">
            {isWeatherLoading ? (
               <div className="text-xs text-blue-400 animate-pulse">Checking weather...</div>
            ) : currentWeather ? (
               <div className="flex items-center justify-between">
                 <div>
                   <span className="text-xl font-bold text-blue-900">{currentWeather.temperature}°C</span>
                   <p className="text-xs text-blue-700 font-medium">{getWeatherDescription(currentWeather.weathercode)}</p>
                 </div>
                 <div className="text-xs text-blue-400 text-right">
                   Wind<br/>{currentWeather.windspeed} km/h
                 </div>
               </div>
            ) : <div className="text-xs text-gray-400">Weather unavailable</div>}
          </div>

          <div className="overflow-y-auto pr-1 flex-1 space-y-3">
            {selectedLocation.events.map((event) => (
                <div key={event.id} className="p-3 bg-gray-50 hover:bg-white border border-gray-200 hover:border-blue-300 rounded-lg transition-all group cursor-pointer">
                    <h4 className="font-bold text-gray-800 text-sm group-hover:text-blue-600">{event.name}</h4>
                    <div className="flex items-center text-xs text-gray-500 mt-1 space-x-2">
                        <span>Date: {event.date}</span>
                        <span>Location: {event.venueName}</span>
                    </div>
                    
                    <button 
                      onClick={() => onEventSelect(event)}
                      className="mt-2 w-full py-1.5 bg-gray-200 group-hover:bg-blue-600 group-hover:text-white text-gray-700 text-xs font-bold rounded transition-colors"
                    >
                        Select & Proceed
                    </button>

                </div>
            ))}
          </div>
        </div>
      )}

      {!apiKey && (
         <div className="absolute inset-0 bg-gray-100 flex items-center justify-center z-50">
           <div className="text-gray-500 animate-pulse">Connecting to Concert Planner Server...</div>
         </div>
      )}

    </div>
  );
}