import React, { useEffect, useState } from 'react';
import { Calendar, MapPin, ArrowLeft, Thermometer, CloudRain, Info, Car, Plane, Clock, AlertTriangle } from 'lucide-react';

export default function TripDetailsPage({ event, onBack }) {
  // Weather State
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [isHistorical, setIsHistorical] = useState(false);
  
  // Driving State
  const [userLocation, setUserLocation] = useState(null);
  const [driveStats, setDriveStats] = useState(null); 
  const [calculatingDrive, setCalculatingDrive] = useState(false);
  const [driveError, setDriveError] = useState(null); 
  
  // Script Loading State
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [apiKey, setApiKey] = useState(null);

  // Flight State
  const [flightStats, setFlightStats] = useState(null);
  const [calculatingFlight, setCalculatingFlight] = useState(false);

  useEffect(() => {
    if (event) {
      determineWeatherSource();
      fetchApiKey(); 
      getUserLocation();
    }
  }, [event]);

  // FETCH API KEY
  const fetchApiKey = async () => {
    try {
      // Check if window.google already exists
      if (window.google) {
        setScriptLoaded(true);
        return;
      }
      
      const res = await fetch('https://concert-planner.onrender.com/api/config');
      const data = await res.json();
      setApiKey(data.googleMapsKey);
    } catch (error) {
      console.error("Failed to fetch API key", error);
      setDriveError("Connection error.");
    }
  };

  // LOAD SCRIPT
  useEffect(() => {
    if (!apiKey || scriptLoaded) return;

    if (!window.google) {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}`;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
      
      script.onload = () => {
        setScriptLoaded(true);
      };
    } else {
      setScriptLoaded(true);
    }
  }, [apiKey, scriptLoaded]);

  // TRIGGER DRIVE CALCULATION
  useEffect(() => {
    if (userLocation && scriptLoaded) {
        calculateDriveCosts(userLocation);
    }
  }, [userLocation, scriptLoaded]);


  // GET USER LOCATION
  const getUserLocation = () => {
    if (navigator.geolocation) {
        setCalculatingDrive(true);
        setCalculatingFlight(true);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const userLoc = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                };
                setUserLocation(userLoc);
                calculateFlightCosts(userLoc); 
            },
            (error) => {
                console.error("Error getting Location:", error);
                setDriveError("Location access denied.");
                setCalculatingDrive(false);
                setCalculatingFlight(false);
            }
        );
    } else {
        setDriveError("Geolocation not supported.");
        setCalculatingDrive(false);
        setCalculatingFlight(false);
    }
  };

  // CALCULATE DRIVE COSTS 
  const calculateDriveCosts = (userLoc) => {
    if (!window.google) {
        setDriveError("Map services unavailable.");
        setCalculatingDrive(false);
        return;
    }

    const directionsService = new window.google.maps.DirectionsService();

    directionsService.route(
        {
            origin: userLoc,
            destination: { lat: event.lat, lng: event.lng },
            travelMode: window.google.maps.TravelMode.DRIVING,
        },
        (result, status) => {
            setCalculatingDrive(false);
            
            if (status === window.google.maps.DirectionsStatus.OK) {
                const route = result.routes[0].legs[0];
                const distanceMeters = route.distance.value; 
                const distanceMiles = distanceMeters * 0.000621371;
                const estimatedGasCost = (distanceMiles / 25) * 3.50;

                setDriveStats({
                    distance: Math.round(distanceMiles),
                    duration: route.duration.text,
                    cost: Math.round(estimatedGasCost)
                });
                setDriveError(null);
            } else if (status === 'ZERO_RESULTS') {
                setDriveError("Not reachable by car (Ocean/Gap).");
                setDriveStats(null);
            } else {
                console.error("Directions failed:", status);
                setDriveError("Could not calculate driving route.");
                setDriveStats(null);
            }
        }
    );
  };

  // CALCULATE FLIGHT COSTS
  const calculateFlightCosts = async (userLoc) => {
    try {
        const res = await fetch('https://concert-planner.onrender.com/api/travel-cost', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                originLat: userLoc.lat,
                originLng: userLoc.lng,
                destLat: event.lat,
                destLng: event.lng,
                date: event.date // <--- FIXED: Changed 'Date' to 'date'
            })
        });
        const data = await res.json();
        
        if (data.flyCost) {
            setFlightStats({
                cost: Math.round(parseFloat(data.flyCost)), 
                route: `${data.originIata} ➝ ${data.destIata}`,
                note: data.note
            });
        } else {
            setFlightStats({ error: data.note || "No flights found" });
        }
    } catch (e) {
        console.error(e);
        setFlightStats({ error: "Connection Error" });
    } finally {
        setCalculatingFlight(false);
    }
  };

  // WEATHER LOGIC
  const determineWeatherSource = () => {
    const today = new Date();
    const eventDate = new Date(event.date);
    const diffTime = Math.abs(eventDate - today);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays > 14) {
      setIsHistorical(true);
      fetchHistoricalEstimate(event.lat, event.lng, eventDate);
    } else {
      setIsHistorical(false);
      fetchLiveForecast(event.lat, event.lng);
    }
  };

  const fetchLiveForecast = async (lat, lng) => {
    try {
      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=temperature_2m_max,precipitation_probability_max&timezone=auto`
      );
      const data = await res.json();
      setWeather({
        temp: data.daily.temperature_2m_max[0],
        rainChance: data.daily.precipitation_probability_max[0],
      });
    } catch (err) {
      console.error(err);
    } finally {
        setWeatherLoading(false);
    }
  };

  const fetchHistoricalEstimate = async (lat, lng, eventDate) => {
    try {
      const lastYear = eventDate.getFullYear() - 1;
      const month = String(eventDate.getMonth() + 1).padStart(2, '0');
      const day = String(eventDate.getDate()).padStart(2, '0');
      const formattedDate = `${lastYear}-${month}-${day}`;

      const res = await fetch(
        `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lng}&start_date=${formattedDate}&end_date=${formattedDate}&daily=temperature_2m_max,precipitation_sum&timezone=auto`
      );
      const data = await res.json();
      
      setWeather({
        temp: data.daily.temperature_2m_max[0],
        rainChance: data.daily.precipitation_sum[0] > 0 ? "High" : "Low", 
      });
    } catch (err) {
      console.error(err);
    } finally {
        setWeatherLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      
      {/* Header */}
      <div className={`w-full relative ${event.imageUrl ? 'h-64' : 'h-48 bg-gradient-to-r from-purple-800 to-indigo-900'}`}>
         {event.imageUrl && (
           <>
             <img 
               src={event.imageUrl} 
               alt={event.name} 
               className="w-full h-full object-cover"
             />
             <div className="absolute inset-0 bg-black/60" />
           </>
         )}
         
         <button 
           onClick={onBack}
           className="absolute top-6 left-6 bg-white/20 backdrop-blur hover:bg-white/40 text-white p-2 rounded-full transition-all z-10"
         >
           <ArrowLeft className="h-6 w-6" />
         </button>

         <div className="absolute bottom-6 left-6 text-white z-10">
           <h1 className="text-3xl md:text-4xl font-bold tracking-tight shadow-black drop-shadow-lg">{event.name}</h1>
           <p className="text-lg opacity-90 font-medium drop-shadow-md">{event.venueName}</p>
         </div>
      </div>

      <div className="max-w-4xl mx-auto w-full p-6 -mt-8 relative z-10 space-y-6">
        
        {/* Info Card */}
        <div className="bg-white rounded-xl shadow-lg p-6 flex flex-col md:flex-row justify-between items-center border border-gray-100">
           <div className="flex items-center space-x-4 mb-4 md:mb-0 w-full md:w-auto">
             <div className="bg-purple-100 p-3 rounded-full">
               <Calendar className="h-6 w-6 text-purple-600" />
             </div>
             <div>
               <p className="text-sm text-gray-500 font-bold uppercase">Date & Time</p>
               <p className="text-xl font-bold text-gray-800">{event.date} @ {event.time}</p>
             </div>
           </div>
           
           <div className="flex items-center space-x-4 w-full md:w-auto">
             <div className="bg-blue-100 p-3 rounded-full">
               <MapPin className="h-6 w-6 text-blue-600" />
             </div>
             <div>
               <p className="text-sm text-gray-500 font-bold uppercase">Location</p>
               <p className="text-xl font-bold text-gray-800">{event.city}</p>
             </div>
           </div>
        </div>

        {/* --- TRAVEL ESTIMATOR CARD --- */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <h2 className="text-xl font-bold flex items-center gap-2 text-gray-800 mb-4">
               <Car className="h-5 w-5" /> 
               Travel Estimates
            </h2>
            
            {!userLocation && !calculatingDrive && !driveError ? (
                <div className="text-center py-6 bg-gray-50 rounded-lg">
                    <p className="text-gray-500 mb-2">We need your location to estimate travel costs.</p>
                    <button onClick={getUserLocation} className="text-blue-600 font-bold hover:underline">
                        Enable Location Access
                    </button>
                </div>
            ) : null}

            {/* DRIVING SECTION */}
            {calculatingDrive ? (
                <div className="flex items-center justify-center py-4 text-gray-500 animate-pulse">
                    <Clock className="h-4 w-4 mr-2" /> Calculating driving route...
                </div>
            ) : driveError ? (
                <div className="p-4 rounded-xl bg-red-50 border border-red-100 flex items-center gap-3 text-red-700 mb-4">
                    <AlertTriangle className="h-5 w-5" />
                    <p className="font-medium">{driveError}</p>
                </div>
            ) : driveStats ? (
                <div className="p-4 rounded-xl bg-green-50 border border-green-100 relative overflow-hidden mb-4">
                     <div className="flex flex-col md:flex-row justify-between items-center z-10 relative gap-4">
                         <div className="flex items-center gap-4">
                             <div className="bg-green-200 p-3 rounded-full">
                                <Car className="h-6 w-6 text-green-800" />
                             </div>
                             <div>
                                 <p className="text-sm text-green-700 font-bold uppercase tracking-wider">Drive Estimate</p>
                                 <p className="text-2xl font-bold text-green-900">{driveStats.duration}</p>
                                 <p className="text-sm text-green-800 opacity-80">{driveStats.distance} miles</p>
                             </div>
                         </div>
                         <div className="text-center md:text-right bg-white/60 p-3 rounded-lg border border-green-200 min-w-[120px]">
                             <p className="text-xs text-green-600 font-bold uppercase">Est. Gas</p>
                             <span className="text-3xl font-extrabold text-green-800">${driveStats.cost}</span>
                         </div>
                     </div>
                </div>
            ) : null}

            {/* FLIGHT SECTION */}
            {calculatingFlight ? (
                <div className="flex items-center justify-center py-4 text-gray-500 animate-pulse border-t border-gray-100 pt-4">
                    <Clock className="h-4 w-4 mr-2" /> Searching flights...
                </div>
            ) : flightStats ? (
                <div className="p-4 rounded-xl bg-sky-50 border border-sky-100 relative overflow-hidden">
                     <div className="flex flex-col md:flex-row justify-between items-center z-10 relative gap-4">
                         <div className="flex items-center gap-4">
                             <div className="bg-sky-200 p-3 rounded-full">
                                <Plane className="h-6 w-6 text-sky-800" />
                             </div>
                             <div>
                                 <p className="text-sm text-sky-700 font-bold uppercase tracking-wider">Flight Estimate</p>
                                 {flightStats.error ? (
                                     <p className="text-sm text-sky-900 font-medium">{flightStats.error}</p>
                                 ) : (
                                     <>
                                        <p className="text-lg font-bold text-sky-900">{flightStats.route}</p>
                                        <p className="text-xs text-sky-700 opacity-80">One-way estimate via Amadeus</p>
                                     </>
                                 )}
                             </div>
                         </div>
                         
                         {!flightStats.error && (
                             <div className="text-center md:text-right bg-white/60 p-3 rounded-lg border border-sky-200 min-w-[120px]">
                                 <p className="text-xs text-sky-600 font-bold uppercase">Ticket Price</p>
                                 <span className="text-3xl font-extrabold text-sky-800">${flightStats.cost}</span>
                             </div>
                         )}
                     </div>
                </div>
            ) : null}

        </div>

        {/* Weather Card */}
        <div className={`rounded-xl shadow-lg p-6 border-2 ${isHistorical ? 'bg-amber-50 border-amber-100' : 'bg-blue-50 border-blue-100'}`}>
           <div className="flex items-center justify-between mb-4">
             <h2 className="text-xl font-bold flex items-center gap-2 text-gray-800">
               <Thermometer className="h-5 w-5" /> 
               {isHistorical ? "Climate Estimate" : "Weather Forecast"}
             </h2>
             {isHistorical && (
               <span className="px-3 py-1 bg-amber-200 text-amber-900 text-xs font-bold rounded-full uppercase tracking-wider">
                 Historical Data
               </span>
             )}
           </div>

           {weatherLoading ? (
             <div className="animate-pulse h-20 bg-gray-200 rounded-lg" />
           ) : weather ? (
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div className="flex items-center space-x-4">
                 <div className="text-5xl font-extrabold text-gray-800">{weather.temp}°C</div>
                 <div className="text-sm text-gray-600">
                   {isHistorical 
                     ? "Historical Daily Max"
                     : "Forecasted Max Temp"}
                 </div>
               </div>
               
               <div className="flex items-center space-x-3 p-4 bg-white/60 rounded-lg border border-white">
                 <CloudRain className="h-6 w-6 text-blue-500" />
                 <div>
                   <p className="font-bold text-gray-700">Precipitation Risk</p>
                   <p className="text-blue-600 font-medium">
                     {isHistorical ? `${weather.rainChance} (Based on last year)` : `${weather.rainChance}% Probability`}
                   </p>
                 </div>
               </div>
             </div>
           ) : (
             <p className="text-gray-500 italic">Weather data unavailable.</p>
           )}

           {isHistorical && (
             <div className="mt-4 flex items-start gap-2 text-amber-800 text-sm bg-amber-100 p-3 rounded-lg border border-amber-200">
               <Info className="h-5 w-5 flex-shrink-0 mt-0.5" />
               <p>
                 <strong>Note:</strong> This concert is far in the future. 
                 The data shown above is based on <strong>historical norms</strong> from previous years. 
               </p>
             </div>
           )}
        </div>

        {/* Ticketmaster Link */}
        <a 
          href={event.url} 
          target="_blank" 
          rel="noopener noreferrer"
          className="block w-full text-center py-4 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xl rounded-xl shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-1"
        >
          Buy Tickets on Ticketmaster
        </a>

      </div>
    </div>
  );
}