const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Load Airports Database ---
const airportsData = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'data', 'airports.json'), 'utf8')
);

// HELPER
function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in km
}

function deg2rad(deg) {
  return deg * (Math.PI / 180);
}

function findNearestAirport(lat, lng) {
  let nearest = null;
  let minDist = Infinity;

  airportsData.forEach(airport => {
    const dist = getDistance(lat, lng, airport.lat, airport.lng);
    if (dist < minDist) {
      minDist = dist;
      nearest = airport;
    }
  });
  return nearest; // Returns whole object
}

//AMADEUS AUTH 
async function getAmadeusToken() {
    const params = new URLSearchParams();
    params.append('grant_type', 'client_credentials');
    params.append('client_id', process.env.AMADEUS_CLIENT_ID);
    params.append('client_secret', process.env.AMADEUS_CLIENT_SECRET);

    try {
        const response = await fetch('https://test.api.amadeus.com/v1/security/oauth2/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: params
        });
        const data = await response.json();
        return data.access_token;
    } catch (e) {
        console.error("Amadeus Auth Failed", e);
        return null;
    }
}

app.get('/api/config', (req, res) => {
  res.json({ googleMapsKey: process.env.GOOGLE_MAPS_KEY });
});

app.get('/api/concerts', async (req, res) => {
  try {
    const apiKey = process.env.TICKETMASTER_API_KEY;
    const { keyword, startDate, endDate } = req.query;

    let start = new Date().toISOString().split('.')[0] + "Z";
    if (startDate) start = new Date(startDate).toISOString().split('.')[0] + "Z";

    let end = new Date();
    end.setDate(end.getDate() + 50);
    let endStr = end.toISOString().split('.')[0] + "Z";
    if (endDate) {
        const e = new Date(endDate);
        e.setHours(23, 59, 59);
        endStr = e.toISOString().split('.')[0] + "Z";
    }

    let url = `https://app.ticketmaster.com/discovery/v2/events.json?apikey=${apiKey}&classificationName=music&size=50&sort=date,asc&startDateTime=${start}&endDateTime=${endStr}`;
    if (keyword) url += `&keyword=${encodeURIComponent(keyword)}`;

    const response = await fetch(url);
    const data = await response.json();

    if (!data._embedded || !data._embedded.events) return res.json([]);

    const cleanedEvents = data._embedded.events.map(event => {
        const venue = event._embedded.venues ? event._embedded.venues[0] : null;
        const image = event.images ? event.images.find(img => img.width > 600) || event.images[0] : null;
        return {
            id: event.id,
            name: event.name,
            url: event.url,
            date: event.dates.start.localDate,
            time: event.dates.start.localTime,
            imageUrl: image ? image.url : null,
            venueName: venue ? venue.name : 'Unknown Venue',
            city: venue && venue.city ? venue.city.name : 'Unknown City',
            lat: venue && venue.location ? parseFloat(venue.location.latitude) : null,
            lng: venue && venue.location ? parseFloat(venue.location.longitude) : null,
        };
    }).filter(event => event.lat && event.lng); 

    res.json(cleanedEvents);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch concerts" });
  }
});

// TRAVEL COST STUFF
app.post('/api/travel-cost', async (req, res) => {
  const { originLat, originLng, destLat, destLng, date } = req.body;

  try {
    // Find Nearest Airports
    const originAirport = findNearestAirport(originLat, originLng);
    const destAirport = findNearestAirport(destLat, destLng);

    if (!originAirport || !destAirport) {
        return res.json({ flyCost: null, note: "No airports in database nearby" });
    }

    // Authenticate
    const token = await getAmadeusToken();
    if (!token) return res.json({ flyCost: null, note: "Auth Error" });

    // Search Flights
    const flightUrl = `https://test.api.amadeus.com/v2/shopping/flight-offers?originLocationCode=${originAirport.iata}&destinationLocationCode=${destAirport.iata}&departureDate=${date}&adults=1&max=1&currencyCode=USD`;
    
    const flightRes = await fetch(flightUrl, {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    const flightData = await flightRes.json();

    let price = null;
    if (flightData.data && flightData.data.length > 0) {
        price = flightData.data[0].price.total;
    }

    res.json({ 
        flyCost: price, 
        originIata: originAirport.iata, 
        destIata: destAirport.iata,
        note: price ? "Live Price" : "No flights found on this date"
    });

  } catch (error) {
    console.error("Travel calculation error:", error);
    res.json({ flyCost: null, error: "Calculation failed" });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});