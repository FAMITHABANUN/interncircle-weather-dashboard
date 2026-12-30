# SkyCast — Live Weather Dashboard

Project 04 of the InternCircle Full Stack Web Development Internship.

## Project description (for submission)
SkyCast is a responsive weather dashboard built with HTML, CSS and vanilla JavaScript. It uses the Fetch API with async/await to find a city through Open-Meteo's geocoding service and display its current weather and five-day forecast. It includes loading and error states, input validation, Celsius/Fahrenheit switching and a glassmorphism design for desktop, tablet and mobile.

## Features
- City search by button or Enter key, with validation and clear error messages
- Temperature, feels-like, condition, icon, humidity, wind, pressure and visibility
- Five-day forecast with minimum and maximum temperatures
- °C / °F switch and refresh button
- Default city (Chennai); change `DEFAULT_CITY` in `script.js`

## Run locally
Open `index.html` in a modern browser while online, or run:

```bash
python -m http.server 8000
```

and visit http://localhost:8000. No API key or installation is needed.

## Upload to GitHub
1. Create a public repository named `weather-dashboard`.
2. Click **uploading an existing file**, drag in all four files and commit.

Or with Git, from the project folder:

```bash
git init
git add index.html styles.css script.js README.md
git commit -m "Add weather dashboard"
git branch -M main
git remote add origin https://github.com/FAMITHABANUN/weather-dashboard.git
git push -u origin main
```

## Deploy with GitHub Pages
1. Open **Settings → Pages** in the repository.
2. Choose **Deploy from a branch**.
3. Select `main` and `/ (root)`, then **Save**.
4. After a minute or two, visit `https://famithabanun.github.io/weather-dashboard/`.

## Live test checklist
| Try | Expected |
|---|---|
| Open the page | Chennai loads |
| Search London, Tokyo, New York | Data and forecast change |
| Search `zzzzqqq` | "No city found" message |
| Search nothing, or `123` | Validation message |
| Click °F, then °C | Temperatures convert |
| Click refresh | Loading spinner, then updated time |
| Turn off internet and search | Network error message |

## Notes
- The search shows the best match for a name, so check the country shown.
- Values come from weather models and may differ slightly from other apps.
- Open-Meteo's free service is for non-commercial use.

## Credits
Weather data by [Open-Meteo.com](https://open-meteo.com/). Location data from GeoNames.
