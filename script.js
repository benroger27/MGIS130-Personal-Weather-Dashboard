// ============================================
// WEATHER DASHBOARD - THREE-LAYER ARCHITECTURE
// ============================================

// ==========================================
// DATA LAYER: API Configuration and Data Fetching
// ==========================================

// IMPORTANT: Replace 'YOUR_API_KEY_HERE' with your actual OpenWeather API key
// Get your free API key at: https://openweathermap.org/api
const API_KEY = 'e4744379ac9f683b1e50ee5b09a2652a';
const API_BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';

// Store current weather data and temperature unit preference
let currentWeatherData = null;
let currentUnit = 'celsius'; // Default to celsius

// ==========================================
// DATA LAYER: Fetch Weather Data from API
// ==========================================

async function fetchWeatherByCity(cityName) {
    const url = `${API_BASE_URL}?q=${cityName}&appid=${API_KEY}`;
    
    try {
        const response = await fetch(url);
        
        if (!response.ok) {
            if (response.status === 404) {
                throw new Error('City not found. Please check the spelling and try again.');
            } else if (response.status === 401) {
                throw new Error('Invalid API key. Please check your API key configuration.');
            } else {
                throw new Error('Unable to fetch weather data. Please try again later.');
            }
        }
        
        const data = await response.json();
        return data;
    } catch (error) {
        throw error;
    }
}

async function fetchWeatherByCoordinates(lat, lon) {
    const url = `${API_BASE_URL}?lat=${lat}&lon=${lon}&appid=${API_KEY}`;
    
    try {
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error('Unable to fetch weather data for your location.');
        }
        
        const data = await response.json();
        return data;
    } catch (error) {
        throw error;
    }
}

// ==========================================
// PROCESSING LAYER: Data Transformation
// ==========================================

// Convert temperature from Kelvin to Celsius
function kelvinToCelsius(kelvin) {
    return kelvin - 273.15;
}

// Convert temperature from Kelvin to Fahrenheit
function kelvinToFahrenheit(kelvin) {
    return (kelvin - 273.15) * 9/5 + 32;
}

// Format temperature based on current unit preference
function formatTemperature(kelvin, unit = currentUnit) {
    let temp;
    if (unit === 'celsius') {
        temp = kelvinToCelsius(kelvin);
        return `${Math.round(temp)}°C`;
    } else {
        temp = kelvinToFahrenheit(kelvin);
        return `${Math.round(temp)}°F`;
    }
}

// Convert wind speed from m/s to km/h
function formatWindSpeed(speedInMs) {
    const speedInKmh = speedInMs * 3.6;
    return `${Math.round(speedInKmh)} km/h`;
}

// Capitalize first letter of each word in weather description
function capitalizeWords(str) {
    return str.split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

// Get current date and time formatted nicely
function getCurrentDateTime() {
    const now = new Date();
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return now.toLocaleDateString('en-US', options);
}

// Process the raw API data into a format ready for display
function processWeatherData(data) {
    return {
        cityName: `${data.name}, ${data.sys.country}`,
        temperature: data.main.temp,
        feelsLike: data.main.feels_like,
        description: capitalizeWords(data.weather[0].description),
        icon: data.weather[0].icon,
        humidity: data.main.humidity,
        windSpeed: data.wind.speed,
        pressure: data.main.pressure
    };
}

// ==========================================
// USER INTERFACE LAYER: DOM Manipulation
// ==========================================

// Get DOM elements
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const locationBtn = document.getElementById('locationBtn');
const loading = document.getElementById('loading');
const errorMessage = document.getElementById('errorMessage');
const weatherCard = document.getElementById('weatherCard');
const celsiusBtn = document.getElementById('celsiusBtn');
const fahrenheitBtn = document.getElementById('fahrenheitBtn');

// Display weather information on the page
function displayWeather(weatherData) {
    // Update location and date
    document.getElementById('cityName').textContent = weatherData.cityName;
    document.getElementById('currentDate').textContent = getCurrentDateTime();
    
    // Update main temperature and weather icon
    document.getElementById('temperature').textContent = formatTemperature(weatherData.temperature);
    document.getElementById('weatherDescription').textContent = weatherData.description;
    
    // Set weather icon
    const iconUrl = `https://openweathermap.org/img/wn/${weatherData.icon}@2x.png`;
    document.getElementById('weatherIcon').src = iconUrl;
    document.getElementById('weatherIcon').alt = weatherData.description;
    
    // Update additional details
    document.getElementById('feelsLike').textContent = formatTemperature(weatherData.feelsLike);
    document.getElementById('humidity').textContent = `${weatherData.humidity}%`;
    document.getElementById('windSpeed').textContent = formatWindSpeed(weatherData.windSpeed);
    document.getElementById('pressure').textContent = `${weatherData.pressure} hPa`;
    
    // Show weather card, hide error and loading
    weatherCard.classList.remove('hidden');
    errorMessage.classList.add('hidden');
    loading.classList.add('hidden');
}

// Show error message to user
function displayError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.remove('hidden');
    weatherCard.classList.add('hidden');
    loading.classList.add('hidden');
}

// Show loading indicator
function showLoading() {
    loading.classList.remove('hidden');
    errorMessage.classList.add('hidden');
    weatherCard.classList.add('hidden');
}

// Hide loading indicator
function hideLoading() {
    loading.classList.add('hidden');
}

// Update temperature display when unit is changed
function updateTemperatureDisplay() {
    if (currentWeatherData) {
        document.getElementById('temperature').textContent = 
            formatTemperature(currentWeatherData.temperature);
        document.getElementById('feelsLike').textContent = 
            formatTemperature(currentWeatherData.feelsLike);
    }
}

// ==========================================
// EVENT HANDLERS: User Interactions
// ==========================================

// Handle search button click
async function handleSearch() {
    const cityName = cityInput.value.trim();
    
    if (!cityName) {
        displayError('Please enter a city name.');
        return;
    }
    
    showLoading();
    
    try {
        // DATA LAYER: Fetch data from API
        const data = await fetchWeatherByCity(cityName);
        
        // PROCESSING LAYER: Transform the data
        const processedData = processWeatherData(data);
        currentWeatherData = processedData;
        
        // UI LAYER: Display the data
        displayWeather(processedData);
        
        // Clear input field
        cityInput.value = '';
    } catch (error) {
        displayError(error.message);
    }
}

// Handle location button click
async function handleLocationSearch() {
    if (!navigator.geolocation) {
        displayError('Geolocation is not supported by your browser.');
        return;
    }
    
    showLoading();
    
    navigator.geolocation.getCurrentPosition(
        async (position) => {
            try {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                
                // DATA LAYER: Fetch data using coordinates
                const data = await fetchWeatherByCoordinates(lat, lon);
                
                // PROCESSING LAYER: Transform the data
                const processedData = processWeatherData(data);
                currentWeatherData = processedData;
                
                // UI LAYER: Display the data
                displayWeather(processedData);
            } catch (error) {
                displayError(error.message);
            }
        },
        (error) => {
            hideLoading();
            displayError('Unable to retrieve your location. Please check your browser settings.');
        }
    );
}

// Handle temperature unit toggle
function toggleTemperatureUnit(unit) {
    currentUnit = unit;
    
    // Update button styles
    if (unit === 'celsius') {
        celsiusBtn.classList.add('active');
        fahrenheitBtn.classList.remove('active');
    } else {
        fahrenheitBtn.classList.add('active');
        celsiusBtn.classList.remove('active');
    }
    
    // Update displayed temperatures
    updateTemperatureDisplay();
}

// ==========================================
// EVENT LISTENERS: Connect UI to Functions
// ==========================================

// Search button click
searchBtn.addEventListener('click', handleSearch);

// Enter key in input field
cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        handleSearch();
    }
});

// Location button click
locationBtn.addEventListener('click', handleLocationSearch);

// Temperature unit toggle buttons
celsiusBtn.addEventListener('click', () => toggleTemperatureUnit('celsius'));
fahrenheitBtn.addEventListener('click', () => toggleTemperatureUnit('fahrenheit'));

// ==========================================
// INITIALIZATION: Load default city on page load (optional)
// ==========================================

// Uncomment the lines below if you want to load a default city when the page loads
// window.addEventListener('load', () => {
//     cityInput.value = 'London';
//     handleSearch();
// });