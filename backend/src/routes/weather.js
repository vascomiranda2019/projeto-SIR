import { Router } from 'express';
import { asyncHandler, HttpError } from '../middleware/errors.js';

const router = Router();
const CACHE_TTL_MS = 30 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 10 * 1000;
const DEFAULT_LOCATION = { lat: 41.6934, lng: -8.8329 };
const cache = new Map();

function coordinate(value, name, min, max, fallback) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !value.trim()) {
    throw new HttpError(400, `Indique uma latitude e longitude válidas.`);
  }
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max) {
    throw new HttpError(400, `${name} inválida.`);
  }
  return number;
}

function requestedDate(value) {
  if (value === undefined) return new Date().toISOString().slice(0, 10);
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new HttpError(400, 'A data deve estar no formato AAAA-MM-DD.');
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new HttpError(400, 'A data indicada não é válida.');
  }
  return value;
}

function parseParameters(query) {
  return {
    lat: coordinate(query.lat, 'A latitude', -90, 90, DEFAULT_LOCATION.lat),
    lng: coordinate(query.lng, 'A longitude', -180, 180, DEFAULT_LOCATION.lng),
    date: requestedDate(query.date)
  };
}

function dailyValue(daily, key, index, allowNull = false) {
  const values = daily[key];
  if (!Array.isArray(values) || index >= values.length) throw new Error(`Open-Meteo response missing ${key}.`);
  const value = values[index];
  if (allowNull && value === null) return null;
  if (typeof value !== 'number' && typeof value !== 'string') {
    throw new Error(`Open-Meteo response has invalid ${key}.`);
  }
  if (typeof value === 'number' && !Number.isFinite(value)) {
    throw new Error(`Open-Meteo response has invalid ${key}.`);
  }
  return value;
}

async function loadWeather({ lat, lng, date }) {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lng));
  url.searchParams.set('daily', [
    'weather_code',
    'temperature_2m_max',
    'temperature_2m_min',
    'precipitation_probability_max',
    'wind_speed_10m_max',
    'sunrise',
    'sunset'
  ].join(','));
  url.searchParams.set('temperature_unit', 'celsius');
  url.searchParams.set('wind_speed_unit', 'kmh');
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('start_date', date);
  url.searchParams.set('end_date', date);

  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  } catch (error) {
    console.error('Open-Meteo request failed:', error);
    throw new HttpError(502, 'Não foi possível obter a previsão meteorológica.');
  }

  if (!response.ok) {
    console.error(`Open-Meteo returned HTTP ${response.status}.`);
    throw new HttpError(502, 'Não foi possível obter a previsão meteorológica.');
  }

  let data;
  try {
    data = await response.json();
  } catch (error) {
    console.error('Open-Meteo returned invalid JSON:', error);
    throw new HttpError(502, 'Resposta inválida do serviço meteorológico.');
  }

  const daily = data?.daily;
  const index = Array.isArray(daily?.time) ? daily.time.indexOf(date) : -1;
  if (index < 0 || typeof data.timezone !== 'string') {
    console.error('Open-Meteo returned an incomplete forecast.');
    throw new HttpError(502, 'Resposta incompleta do serviço meteorológico.');
  }

  try {
    return {
      date,
      latitude: data.latitude,
      longitude: data.longitude,
      timezone: data.timezone,
      weatherCode: dailyValue(daily, 'weather_code', index),
      temperatureMaxC: dailyValue(daily, 'temperature_2m_max', index),
      temperatureMinC: dailyValue(daily, 'temperature_2m_min', index),
      precipitationProbabilityMaxPercent: dailyValue(
        daily,
        'precipitation_probability_max',
        index,
        true
      ),
      windSpeedMaxKmh: dailyValue(daily, 'wind_speed_10m_max', index),
      sunrise: dailyValue(daily, 'sunrise', index),
      sunset: dailyValue(daily, 'sunset', index)
    };
  } catch (error) {
    console.error('Open-Meteo returned an invalid forecast:', error);
    throw new HttpError(502, 'Resposta inválida do serviço meteorológico.');
  }
}

async function getWeather(parameters) {
  const key = `${parameters.lat},${parameters.lng},${parameters.date}`;
  const now = Date.now();
  const cached = cache.get(key);
  if (cached && cached.expiresAt > now) {
    return cached.promise || cached.value;
  }
  if (cached) cache.delete(key);

  const entry = { expiresAt: now + CACHE_TTL_MS };
  entry.promise = loadWeather(parameters);
  cache.set(key, entry);
  try {
    entry.value = await entry.promise;
    entry.promise = null;
    entry.expiresAt = Date.now() + CACHE_TTL_MS;
    return entry.value;
  } catch (error) {
    if (cache.get(key) === entry) cache.delete(key);
    throw error;
  }
}

// GET /api/weather?lat=&lng=&date=
router.get('/', asyncHandler(async (req, res) => {
  const parameters = parseParameters(req.query);
  const weather = await getWeather(parameters);
  res.json({ weather });
}));

export default router;
