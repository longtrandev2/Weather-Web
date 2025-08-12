let curLat, curLon;
let curDataForeCast;
function roundTo(value, decimals) {
  return Number(value.toFixed(decimals));
}
// toggleBtn
const btnMode = document.querySelector(".toggle-theme-button");
btnMode.addEventListener('click', function (event){
      document.body.classList.toggle("dark-mode");
  document.body.classList.toggle("light-mode");
})
let currentOffset = 0; // offset tính bằng giây, API OpenWeather trả về

function updateClock() {
  const now = new Date();

  // Giờ UTC của máy
  const utc = now.getTime() + (now.getTimezoneOffset() * 60000);

  // Cộng offset location (từ API, đơn vị giây)
  const localTime = new Date(utc + currentOffset * 1000);

  const hours = localTime.getHours().toString().padStart(2, '0');
  const minutes = localTime.getMinutes().toString().padStart(2, '0');

  document.querySelector(".current-weather__time").textContent = `${hours}:${minutes}`;
}

setInterval(updateClock, 1000);

// API
import key, { API_KEY2 as key2 } from "./key.js";
const searchInput = document.querySelector(".search-input");
function updateSuggestions() {
  const value = searchInput.value.trim();
  
  if (value.length >= 2) {
    debounceSearch(value);
  } else {
    clearSuggestions();
  }
}

searchInput.addEventListener("input", updateSuggestions);
searchInput.addEventListener("focus", updateSuggestions);

searchInput.addEventListener("blur", () => {
  setTimeout(clearSuggestions, 200); 
});


async function handleSearch(query){
   
  const locations = await getListLocationByName(query);
  renderSuggestions(locations);
}

const debounceSearch = debounce(handleSearch, 500);
// Debounce
function debounce(cb, delay){
  let timeout;
  return(...args) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
        cb(...args); // chạy hàm khi đã hết delay
    }, delay)
  }
}
const temperatureType = document.querySelector("#temperature-type");
const currentWeatherType = document.querySelector(".temp-type");
const feelsLike = document.querySelector(".feels-like");
const currentWeatherTemperature = document.querySelector(".temp-value");
const summaryCurrentWeather = document.querySelector(".summary-current-weather");


temperatureType.addEventListener("change", () => {
    console.log("change");
    console.log(temperatureType.value);
    currentWeatherType.textContent = `°${temperatureType.value}`;
    currentWeatherTemperature.textContent =`${changeTemp(currentWeatherTemperature.textContent)}`;
    console.log(currentWeatherTemperature.textContent);
    feelsLike.textContent = `Feels Like ${currentWeatherTemperature.textContent}°`;
});

async function getListLocationByName(query) {
  const apiKey = key; 
  const limit = 5; 
  const url = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(query)}&limit=${limit}&appid=${apiKey}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('API Location error');
  const data = await response.json();
  return data; 
}


function renderSuggestions(locations){
    const suggestions = document.querySelector(".suggestions-container");
    const inputSearch = document.querySelector(".search-input");
    // Xóa hết nd 
    suggestions.innerHTML ="";

    // Kiểm tra xem có kq không
   if(!locations || locations.length === 0){
    suggestions.style.display = "none";
    return;
  }
    locations.forEach(location => {
      //Tạo 1 item để chứa location
      const locationItem = document.createElement("div");
      // Gán class để css
      locationItem.classList.add("suggestion-item");
      // Gán nd
      locationItem.textContent = `${location.name} - ${location.country}`;
      //Thêm event click
      locationItem.addEventListener("click", ()=>{
        selectLocation(location.name, location.country, location.lat, location.lon);
      })
      //Thêm vào container
      suggestions.appendChild(locationItem);
    });
    //Hiển thị
    suggestions.style.display = "block";
    // inputSearch.style.borderBottom = "none";
}

function clearSuggestions(){
  const suggestions = document.querySelector(".suggestions-container");
  // clear
  suggestions.innerHTML = "";
  suggestions.style.display = 'none';
}

async function selectLocation(locationName,country, lat, lon){
  document.querySelector('.header__location-selector').textContent =  `${locationName} - ${country}`;
  clearSuggestions();
  curLat =lat;
  curLon =lon;
  const currentWeather = await getCurrentWeatherDataByGCS(lat, lon);
  currentOffset = currentWeather.timezone; // API trả về offset theo giây
  updateClock();
  const airData = await getAQI(lat, lon);
  await rendeCurrentWeatherData(currentWeather, airData);
  const sunMoonData = await getUVIandMoonIllumination(lat, lon);
  await renderSunMoonIndex(sunMoonData);
  const forecastData = await getForecastData(lat, lon);
  await renderForecast(forecastData, 1)
}

document.querySelector(".container-icon-crosshair").addEventListener("click", function () {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(showPosition, showError);
    } else {
        alert("Trình duyệt của bạn không hỗ trợ Geolocation.");
    }
});
const btnCurLo = document.querySelector(".container-icon-crosshair");
btnCurLo.click();
async function getLocationByGCS(lat, lon){
  const apiKey = key; 
  const limit = 1;  
  const url = `http://api.openweathermap.org/geo/1.0/reverse?lat=${lat}&lon=${lon}&limit=${limit}&appid=${apiKey}&units=${'imperial'}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('API error');
  const data = await response.json();
  return data; 
  
}
async function showPosition(position) {
    const lat = position.coords.latitude;
    const lon = position.coords.longitude;
    const locations = await getLocationByGCS(lat, lon);
    if(!locations || locations.length == 0){
    alert("Not found location");
    return;
  } else
    selectLocation(locations[0].name, locations[0].country, lat, lon);
    console.log(locations);
}

async function getCurrentWeatherDataByGCS(lat, lon) {
  const apiKey = key; 
  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('API WeatherData error');
  const data = await response.json();
  return data; 
}


async function rendeCurrentWeatherData(data, airData) {
    const imgCurrentWeather = document.querySelector(".img-current-weather");
    const currentWeatherTemperature = document.querySelector(".temp-value");
    const currentWeatherType = document.querySelector(".temp-type");
    const weatherMain = document.querySelector(".main-weather");
    const feelsLike = document.querySelector(".feels-like");
    const summaryCurrentWeather = document.querySelector(".summary-current-weather");

    const idImgCurrentWeather = data.weather[0].icon;
    const valueTemperature = data.main.temp;  
    const urlImage = `http://openweathermap.org/img/wn/${idImgCurrentWeather}@2x.png`;
      // Gán URL ảnh cho thẻ img
    imgCurrentWeather.src = urlImage;
    currentWeatherTemperature.textContent = Math.round(valueTemperature - 273.15);
    currentWeatherType.textContent = `°${document.querySelector("#temperature-type").value}`;
    weatherMain.textContent = `${data.weather[0].main}`;
    feelsLike.textContent = `Feels Like ${Math.round(data.main.feels_like -273.15)}°`;
    summaryCurrentWeather.textContent = `There will be mostly ${data.weather[0].description}. The high will be ${Math.round(data.main.temp_max -273.15)}°`;
    // Details render
    const airQValue = document.querySelector(".weather-detail--air-quality .value");
    const windSpeed = document.querySelector(".weather-detail--wind .value");
    const humidityValue = document.querySelector(".weather-detail--humidity .value");
    const visibilityValue = document.querySelector(".weather-detail--visibility .value");
    const pressureValue = document.querySelector(".weather-detail--pressure .value");
    const windDeg = document.querySelector(".weather-detail--wind-deg .value");
    
    airQValue.textContent = `${airData}`;
    windSpeed.textContent = `${data.wind.speed} mph`;
    humidityValue.textContent = `${data.main.humidity}%`;
    visibilityValue.textContent = `${roundTo(data.visibility/ 1609.344 ,2)} mi`;
    pressureValue.textContent = `${roundTo(data.main.pressure* 0.0295299830714 ,2)} in`;
    windDeg.textContent = `${roundTo(data.wind.deg ,2)}°`;
  }

function changeTemp(temp){
  const type = document.querySelector("#temperature-type").value;
  console.log(temp);
  console.log(Math.round(Number(temp)+ 273.15));
  if(type == "K") return Math.round(Number(temp) + 273.15);
  else return Math.round((temp) - 273.15);
}

function showError(error) {
    switch (error.code) {
        case error.PERMISSION_DENIED:
            alert("Bạn đã từ chối chia sẻ vị trí.");
            break;
        case error.POSITION_UNAVAILABLE:
            alert("Không thể xác định vị trí.");
            break;
        case error.TIMEOUT:
            alert("Yêu cầu lấy vị trí quá thời gian.");
            break;
        default:
            alert("Lỗi không xác định.");
    }
}


// Hàm tính AQI từ PM2.5 dựa theo chuẩn US EPA
function calculateAQI_PM25(pm25) {
    // Bảng tiêu chuẩn US EPA cho PM2.5
    const ranges = [
        { Clow: 0.0,   Chigh: 12.0,   Ilow: 0,   Ihigh: 50 },
        { Clow: 12.1,  Chigh: 35.4,   Ilow: 51,  Ihigh: 100 },
        { Clow: 35.5,  Chigh: 55.4,   Ilow: 101, Ihigh: 150 },
        { Clow: 55.5,  Chigh: 150.4,  Ilow: 151, Ihigh: 200 },
        { Clow: 150.5, Chigh: 250.4,  Ilow: 201, Ihigh: 300 },
        { Clow: 250.5, Chigh: 350.4,  Ilow: 301, Ihigh: 400 },
        { Clow: 350.5, Chigh: 500.4,  Ilow: 401, Ihigh: 500 },
    ];

    // Tìm khoảng phù hợp
    const range = ranges.find(r => pm25 >= r.Clow && pm25 <= r.Chigh);
    console.log(range);
    if (!range) return null; // Ngoài giới hạn bảng

    // Công thức nội suy tuyến tính của EPA
    const AQI = ((range.Ihigh - range.Ilow) / (range.Chigh - range.Clow)) * (pm25 - range.Clow) + range.Ilow;
    
    return Math.round(AQI);
}

// Hàm lấy dữ liệu từ OpenWeather và tính AQI
async function getAQI(lat, lon) {
    const apiKey = key;
    const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${apiKey}`;
    const res = await fetch(url);
    const data = await res.json();

    const pm25 = data.list[0].components.pm2_5; // µg/m³
    const aqiUS = calculateAQI_PM25(pm25);
    return aqiUS;
}

// Ví dụ gọi hàm

// Summary sun - moon

async function getUVIandMoonIllumination(lat, lon) {
    try {
        const apiKey = key2; 
        const url = `https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=${lat},${lon}&days=1&aqi=no&alerts=no`;
        const res = await fetch(url);
        const data = await res.json();
        const uvIndex = data?.current?.uv ?? null;
        const moonIllumination = data?.forecast?.forecastday?.[0]?.astro?.moon_illumination ?? null;

      return [uvIndex, moonIllumination];
    } catch (error) {
        console.error("Lỗi lấy dữ liệu:", error);
    }
}

function renderSunMoonIndex(index){
    if(index.length == 0) return;
    const uvIndexValue = document.querySelector(".uv-index-value");
    const moonIlluminationValue = document.querySelector(".moon-illumination-value");
    uvIndexValue.textContent = index[0];
    moonIlluminationValue.textContent = index[1] +`%`;
}

// forecast
const forecastTabs = document.querySelectorAll(".forecast-tab");

forecastTabs.forEach(forecastTab => {
  forecastTab.addEventListener("click", async () => {
    forecastTabs.forEach(tab => tab.classList.remove("forecast-tab--active"));
    const type = forecastTab.getAttribute("data-type");
    let typeValue = 1;
    console.log(typeValue);
   if(type == "tomorrow") typeValue = 2;
   else if(type == "daily") typeValue = 3;

    renderForecast(curDataForeCast, typeValue);
    forecastTab.classList.add("forecast-tab--active");
  });
});

async function getForecastData(lat, lon) {
  const apiKey = key;
  const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`;
  
  const res = await fetch(url);
  if (!res.ok) throw new Error("API request failed");
  const data = await res.json();

  const now = new Date();
const todayStr = now.toISOString().split("T")[0];
const tomorrowStr = new Date(now.getTime() + 86400000).toISOString().split("T")[0];


  // Today hourly
  const today = data.list.filter(item => item.dt_txt.startsWith(todayStr))
    .map(item => ({
      time: item.dt_txt.split(" ")[1],
      temp: item.main.temp,
      humidity: item.main.humidity,
      wind: item.wind.speed,
      description: item.weather[0].description,
      icon: `https://openweathermap.org/img/wn/${item.weather[0].icon}@2x.png`
    }));

  // Tomorrow hourly
  const tomorrow = data.list.filter(item => item.dt_txt.startsWith(tomorrowStr))
    .map(item => ({
      time: item.dt_txt.split(" ")[1],
      temp: item.main.temp,
      humidity: item.main.humidity,
      wind: item.wind.speed,
      description: item.weather[0].description,
      icon: `https://openweathermap.org/img/wn/${item.weather[0].icon}@2x.png`
    }));

  // 5 days daily (lấy mốc 12:00, hoặc fallback mốc gần đó)
  const fiveDays = [];
  for (let i = 0; i < data.list.length; i += 8) {
    const item = data.list[i + 4] || data.list[i]; // gần 12:00 trưa
    fiveDays.push({
      date: item.dt_txt.split(" ")[0],
      temp: item.main.temp,
      humidity: item.main.humidity,
      wind: item.wind.speed,
      description: item.weather[0].description,
      icon: `https://openweathermap.org/img/wn/${item.weather[0].icon}@2x.png`
    });
  }
  curDataForeCast = {today, tomorrow, fiveDays};
  return curDataForeCast;
}


function renderForecast(forecastData, type) {
  const container = document.querySelector(".forecast-list");
  container.innerHTML = '';
  let imgUrl, time, summary, tempValue, tempType, windSpeed, humidity; 
  let data;
  if(type == 1)  data = forecastData.today;
  else if(type == 2)  data = forecastData.tomorrow;
  else data = forecastData.fiveDays
    data.forEach(item => {
    imgUrl = item.icon;
    time = item.time;
    console.log(time);
    summary = item.description;
    tempValue = item.temp;
    tempType = `C`;
    windSpeed = item.wind;
    humidity = item.humidity;

     container.innerHTML += `
    <div class="forecast-item">
      <img src="${imgUrl}" alt="current-time-img-weather-">
      <div class="time-sumarry">
        <div class="current-time">${time}</div>
        <div class="current-time-summary">${summary}</div>
      </div>
      <div class="current-time-index">
        <div class="current-time-weather__temperature">
          <div class="temp-value temp-current-time-value">
            ${tempValue}
            <span class="temp-type">°${tempType}</span>
          </div>
        </div>
        <div class="current-time-weather-detail">
          <div class="label wind-current-time">Wind: ${windSpeed}</div>
          <div class="label humidity-current-time">Humidity: ${humidity}</div>
        </div>
      </div>
    </div>
  `;
})
}

