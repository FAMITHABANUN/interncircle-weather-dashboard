"use strict";

// ---------- Settings ----------
const DEFAULT_CITY = "Chennai";
const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";

// Weather codes from the API: [description, day icon, night icon]
const WEATHER_CODES = {
  0: ["Clear sky", "☀️", "🌙"],
  1: ["Mainly clear", "🌤️", "🌙"],
  2: ["Partly cloudy", "⛅", "☁️"],
  3: ["Overcast", "☁️"],
  45: ["Fog", "🌫️"],
  48: ["Rime fog", "🌫️"],
  51: ["Light drizzle", "🌦️", "🌧️"],
  53: ["Drizzle", "🌦️", "🌧️"],
  55: ["Dense drizzle", "🌧️"],
  56: ["Light freezing drizzle", "🌧️"],
  57: ["Freezing drizzle", "🌧️"],
  61: ["Light rain", "🌦️", "🌧️"],
  63: ["Rain", "🌧️"],
  65: ["Heavy rain", "🌧️"],
  66: ["Light freezing rain", "🌧️"],
  67: ["Heavy freezing rain", "🌧️"],
  71: ["Light snow", "🌨️"],
  73: ["Snow", "🌨️"],
  75: ["Heavy snow", "❄️"],
  77: ["Snow grains", "❄️"],
  80: ["Light showers", "🌦️", "🌧️"],
  81: ["Showers", "🌧️"],
  82: ["Violent showers", "⛈️"],
  85: ["Light snow showers", "🌨️"],
  86: ["Heavy snow showers", "❄️"],
  95: ["Thunderstorm", "⛈️"],
  96: ["Thunderstorm with hail", "⛈️"],
  97: ["Heavy thunderstorm", "⛈️"],
  99: ["Heavy thunderstorm with hail", "⛈️"],
};

// ---------- Page elements ----------
const $ = (id) => document.getElementById(id);
const form = $("search-form");
const input = $("city-input");
const searchButton = $("search-btn");
const refreshButton = $("refresh-btn");
const message = $("message");
const loader = $("loader");
const dashboard = $("dashboard");
const unitButtons = document.querySelectorAll("[data-unit]");

// ---------- App state ----------
let unit = "c";           // "c" or "f"
let currentPlace = null;  // the city on screen
let weatherData = null;   // its weather
let lastRequest = DEFAULT_CITY; // city name or place, used by Refresh
let requestNumber = 0;    // lets us ignore slow, out-of-date replies

// ---------- Helpers ----------
function formatTemp(celsius) {
  const value = unit === "c" ? celsius : (celsius * 9) / 5 + 32;
  return `${Math.round(value)}°${unit.toUpperCase()}`;
}

function describe(code, isDay = true) {
  const [text, dayIcon, nightIcon] = WEATHER_CODES[code] || ["Unknown", "🌡️"];
  return { text, icon: isDay ? dayIcon : nightIcon || dayIcon };
}

// "2026-12-30" -> readable date, without time-zone shifts
function formatDate(isoDate, options) {
  const [year, month, day] = isoDate.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-IN", options);
}

function showError(text) {
  message.textContent = text;
  message.hidden = false;
}

function setLoading(isLoading) {
  loader.hidden = !isLoading;
  searchButton.disabled = isLoading;
  refreshButton.disabled = isLoading;
}

// Fetch JSON and turn every kind of failure into an Error
async function getJSON(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (response.status === 429) throw new Error("Too many requests. Please wait a minute and try again.");
  if (!response.ok) throw new Error("The weather service is unavailable. Please try again later.");
  return response.json();
}

// ---------- API calls ----------

// Step 1: turn a city name into latitude and longitude
async function findCity(name) {
  const params = new URLSearchParams({ name, count: 1, language: "en", format: "json" });
  const data = await getJSON(`${GEO_URL}?${params}`);
  if (!data.results || data.results.length === 0) {
    throw new Error(`No city found for "${name}". Check the spelling and try again.`);
  }
  return data.results[0];
}

// Step 2: get the weather for that location
async function fetchWeather(place) {
  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,pressure_msl,wind_speed_10m,visibility",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    timezone: "auto",
    forecast_days: 6, // today plus the next five days
  });
  const data = await getJSON(`${WEATHER_URL}?${params}`);
  if (!data.current || !data.daily) throw new Error("The weather service sent incomplete data.");
  return data;
}

// Search by name (text) or reload a known place (object)
async function loadWeather(request) {
  const thisRequest = ++requestNumber;
  lastRequest = request;
  message.hidden = true;
  setLoading(true);

  try {
    const place = typeof request === "string" ? await findCity(request) : request;
    const data = await fetchWeather(place);
    if (thisRequest !== requestNumber) return; // a newer search has started

    currentPlace = place;
    weatherData = data;
    lastRequest = place;
    render();
  } catch (error) {
    if (thisRequest !== requestNumber) return;

    let text = error.message;
    if (error.name === "TimeoutError") text = "The request took too long. Please try again.";
    else if (error.name === "TypeError") text = "Network error. Check your internet connection and try again.";
    else if (error.name === "SyntaxError") text = "The weather service sent an unreadable reply.";

    if (currentPlace) text += ` Still showing ${currentPlace.name}.`;
    showError(text);
  } finally {
    if (thisRequest === requestNumber) setLoading(false);
  }
}

// ---------- Display ----------
function render() {
  const { current, daily } = weatherData;
  const weather = describe(current.weather_code, current.is_day === 1);

  $("city-name").textContent = [currentPlace.name, currentPlace.country].filter(Boolean).join(", ");
  $("local-date").textContent = formatDate(current.time, { weekday: "long", day: "numeric", month: "long" });
  $("temperature").textContent = formatTemp(current.temperature_2m);
  $("condition").textContent = weather.text;
  $("weather-icon").textContent = weather.icon;
  $("weather-icon").setAttribute("aria-label", weather.text);

  $("feels-like").textContent = formatTemp(current.apparent_temperature);
  $("humidity").textContent = `${current.relative_humidity_2m}%`;
  $("wind").textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  $("pressure").textContent = `${Math.round(current.pressure_msl)} hPa`;
  // Visibility arrives in metres and is not always available
  $("visibility").textContent =
    typeof current.visibility === "number" ? `${(current.visibility / 1000).toFixed(1)} km` : "N/A";

  // Skip index 0 (today) and show the next five days
  const items = daily.time.slice(1, 6).map((date, i) => {
    const index = i + 1;
    const day = describe(daily.weather_code[index]);

    const item = document.createElement("li");
    item.className = "day glass";

    const name = document.createElement("strong");
    name.textContent = formatDate(date, { weekday: "short", day: "numeric", month: "short" });

    const icon = document.createElement("span");
    icon.className = "day-icon";
    icon.textContent = day.icon;
    icon.title = day.text;
    icon.setAttribute("role", "img");
    icon.setAttribute("aria-label", day.text);

    const temps = document.createElement("span");
    temps.className = "day-temps";
    const max = document.createElement("b");
    max.textContent = formatTemp(daily.temperature_2m_max[index]);
    const min = document.createElement("span");
    min.className = "min";
    min.textContent = ` / ${formatTemp(daily.temperature_2m_min[index])}`;
    max.title = "Maximum";
    min.title = "Minimum";
    temps.append(max, min);

    item.append(name, icon, temps);
    return item;
  });
  $("forecast").replaceChildren(...items);

  $("updated").textContent = `Updated at ${new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} (your time) · High / Low`;
  document.body.classList.toggle("night", current.is_day === 0);
  dashboard.hidden = false;
}

// ---------- Events ----------

// Runs for both the Enter key and the Search button
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const city = input.value.trim();

  if (city === "") {
    showError("Please enter a city name.");
    input.focus();
    return;
  }
  // Letters from any language, plus spaces and . , ' ( ) -
  if (city.length < 2 || !/^[\p{L}\p{M} .,'’()-]+$/u.test(city)) {
    showError("Please enter a valid city name (at least 2 letters, no numbers or symbols).");
    input.focus();
    return;
  }
  loadWeather(city);
});

refreshButton.addEventListener("click", () => loadWeather(lastRequest));

unitButtons.forEach((button) => {
  button.addEventListener("click", () => {
    unit = button.dataset.unit;
    unitButtons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    if (weatherData) render(); // no new request needed
  });
});

// ---------- Start the app ----------
$("today").textContent = new Date().toLocaleDateString("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
loadWeather(DEFAULT_CITY);
