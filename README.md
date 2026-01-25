# Concert Planner

**Concert Planner** is a full-stack web application designed to solve the logistics of attending live music events. Buying a ticket is easy, but planning the actual trip, checking the weather, estimating gas costs, and finding flights can be complicated and annoying.

This application collects all necessary travel data into a single, intuitive interface. Users can search for concerts by artist or date range, visualize events on an interactive map, and access a detailed "Trip Details" page that provides real-time weather forecasts (or historical climate data for future events) and travel cost estimates for both driving and flying.

## Deployed Application Link

[Click here to view the live application](https://concert-planner-client.onrender.com)

## Demo

[Click here to watch the demo video](https://youtu.be/gc6HhWvibAs)

## Setup Instructions

This project is organized into a dual-folder structure: `client` (React Frontend) and `server` (Express Backend). Both need to run at the same time.

### Prerequisites
* Node.js (v14 or higher)
* npm (Node Package Manager)
* API Keys for Ticketmaster, Google Maps, and Amadeus.

### 1. Clone the Repository
```bash
git clone [https://github.com/your-username/concert-planner.git](https://github.com/your-username/concert-planner.git)
cd concert-planner
```

### 2. Backend Setup
The backend handles API security, flight pricing logic, and data normalization.

1.  Navigate to the server folder:
    ```bash
    cd server
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Create a `.env` file in the `server` directory and add your keys:
    ```env
    PORT=5000
    TICKETMASTER_API_KEY="your_ticketmaster_key"
    GOOGLE_MAPS_KEY="your_google_maps_key"
    AMADEUS_CLIENT_ID="your_amadeus_id"
    AMADEUS_CLIENT_SECRET="your_amadeus_secret"
    ```
4.  Start the server:
    ```bash
    npm run dev
    ```
    *The server should now be running on http://localhost:5000*

### 3. Frontend Setup
The frontend handles the UI, map interactions, and client-side calculations. Note: for the purposes of deployment, every .jsx file in the client directory makes a reference to the deployed backend at https://concert-planner.onrender.com. In order to run it on your local machine, you will have to change all these instances of this link to http://localhost:5000.

1.  Open a new terminal window and navigate to the client folder:
    ```bash
    cd ../client
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the React application:
    ```bash
    npm run dev
    ```
4.  Open the link provided in the terminal to use the app locally.

---

# Learning Journey

## Inspiration
The inspiration for **Concert Planner** came from past personal frustration. Every time I have wanted to go to a concert in a city other than mine it was always the same thing: five or so different open browser tabs. You need one for buying tickets, one to see where the venue actually is, one for a weather forecast, and others for flights or gas calculations. It is undoubtly a mess. I realized that while many ticket apps exist, *event logistics* apps were not nearly as prominent. I wanted to build something that would streamline the process of planning your concert trip, hence, Concert Planner.

## Potential Impact
For music fans, this tool reduces the anxiety of travel planning. By providing travel cost estimations for your trip it helps users make financially sound decisions by showing clearly whether driving or flying is cheaper for a specific event. Moreover, the integrated weather warnings (specifically when it comes to outdoor venues) help users prepare appropriately, and may even allow for users to judge whether the concert may be cancelled due to wheather conditions. Overall, this app has the potential to improve users' overall safety and experience.

## New Technology
This project was my introduction to a using a plethora of APIs and integrating them together into one intuitive app.
* **Express.js:** I chose this to build a secure backend proxy. I knew that storing API keys in the frontend is a security risk, so I implemented an Express server to handle all third-party communication.
* **Amadeus API (OAuth2):** I learned how to handle token-based authentication, where the server must "login" to the API to get a bearer token before making a data request.
* **Google Maps JavaScript API:** Beyond simple embedding, I learned how to use the `DirectionsService` class to perform mathematical calculations (driving distance) directly in the client without needing a backend call.
* **Haversine Formula:** I implemented this algorithm to calculate the great-circle distance between coordinates, allowing the backend to mathematically determine the nearest airport to a user from a local JSON dataset instead of relying on expensive external Geocoding APIs.
* **Ticketmaster Discovery, Google Maps Geocoding API, Open-Meteo Forecast API, Climate Normals API:** I had never worked with any of these APIs before so getting experience using them and manipulating their outputs to a format suitable for my project was an excellent learning opportunity for me.

---

# Technical Rationale

## Backend Structure
The backend uses a standard **MVC-lite** pattern within `server.js`. It has three endpoints:
1.  `/api/config`: securely delivers public keys to the client.
2.  `/api/concerts`: acts as a facade for Ticketmaster, stripping away megabytes of unnecessary JSON data and sending only clean event objects to the frontend.
3.  `/api/travel-cost`: handles the complex logic of flight pricing.

I implemented a **Static Lookup Table** (`airports.json`) for airport data. Instead of wasting API calls for figuring out what airports are near the users coordinates, the server uses the Haversine formula to mathematically find the nearest airport from the local JSON file. This significantly reduces latency and keeps the app within the free tier limits of the Amadeus API.

## Frontend Structure
The frontend is built with **React** and **Tailwind CSS**.
* **State Management:** I used `useState` and `useEffect` to manage the dependencies: *User Location -> Nearest Airport -> Flight Price*.
* **Routing:** I implemented a custom state-based router (`currentView` in `App.jsx`) instead of React Router to keep the transition between the Map and Details page instantaneous and to ensure that the states were preserved.

## Technical Trade-offs and Choices
* **Flight Logic:** I initially considered using a scraping API (SerpApi) for flights, but the data was not very structure. Because of that, I decided that I would switch to **Amadeus**. This required implementing OAuth flow, but resulted in structured, reliable pricing data.
* **Weather Accuracy:** Concerts are often months away, but forecasts only go out to about 2 weeks into the future. Thus, I had to choose between showing nothing or showing historical data. I chose to implement logic where if the event was more than 14 days away, the app queries the **Open-Meteo Archive API** for last year's weather on that date, effectively giving the user a historical climate estimate.

## Most Difficult Bug
**The "Infinite Loading" Car Estimation.**
* **The Issue:** On the Trip Details page, the loading spinner for "Driving Estimate" would sometimes spin forever. This case was different from the situation where the spinner would fail to find a car route because there was an ocean or another gap that prevented a car from going from one place to another. This happened specifically when navigating directly to the Trip Details Page. Specifically, when the user would look up a concert from the Home Page instead of first navigating to the Map Page.
* **The Cause:** The calculation function relied on `window.google` being available. However, the Google Maps script is loaded asynchronously. When the function ran before the script finished downloading, the function would fail silently without toggling the `setLoading(false)` state.
* **The Fix:** I reimplemented the logic to include a `scriptLoaded` state. Then, I added a check to ensure `window.google` exists. If that weren't the case, the component would dynamically inject the script tag and waits for the `onload` event callback before attempting the car drive calculations. Also, I added error handling for the `ZERO_RESULTS` status to handle edge cases where a user tries to drive across an ocean (e.g., USA to Europe).

---

# AI Usage

## AI Tool Usage
I used **Gemini** to learn how to use the new APIs I was trying to make work since I had very little experience with using APIs in the past. I also used it to generate some data.

## Example
**Context:** I wanted to implement flight cost calculations for the app. However, the Amadeus API I was using required IATA airport codes instead of GPS coordinates which were very easily accessible to me. I did not obviously have a way to determine airport codes that easily so I resulted to generating a mini database with Gemini.

**Prompt:**
*"Generate a mini database in the form of an airports.json file. Each entry in this json file should have the following parameters: city (the name of the city that the airport is located in), country (the country in which the airport is located), iata (reflecting the IATA code of the associated airport as the Amadeus API would expect it as input), name (the full name of the airport), lat (reflecting the latitude in which the airport is located), lng (reflecting the longitude in which the airport is located). The json file should include as many airports as you can possibly find information for. Double check what you are writing in it to be absolutely certain that the info you are inserting in this json file is correct."*

**Outcome:**
The AI confirmed this architectural pattern (Static Lookup Table) was a valid industry practice to save API costs. Gemini generated a curated `airports.json` file containing a lot of major international airports with their coordinates, IATA codes, and names. In order to ensure that this data was as correct as possible, I looked over the file and found some of the smallest and least frequented airports. Then, I double checked the information about those more niche airports to ensure that it was valid. I used more niche airports under the assumption that the highly frequented airports would have enough information on them for the AI to not fail at reflecting that data correctly. I did not find any mistakes for the samples that I took. Later, I employed a distance function in Node.js to find the "nearest neighbor" airport from the user's location. This allowed me to eliminate the issue that I had for turning user coordinates into data that would suit the Amadeus Flight API seamlessly.
