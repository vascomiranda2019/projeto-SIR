import assert from 'node:assert/strict';
import test from 'node:test';

if (!process.env.JWT_SECRET) process.env.JWT_SECRET = 'test-secret-with-at-least-thirty-two-characters';

const { createServer } = await import('../src/app.js');

test('a aplicação liga as rotas da Parte 2 antes do notFound', async () => {
  const { server, io } = createServer();
  const originalFetch = globalThis.fetch;
  const forecastDate = '2026-12-17';
  globalThis.fetch = async (input, options) => {
    if (new URL(input).hostname !== 'api.open-meteo.com') {
      return originalFetch(input, options);
    }
    return {
      ok: true,
      async json() {
        return {
          latitude: 41.6934,
          longitude: -8.8329,
          timezone: 'Europe/Lisbon',
          daily: {
            time: [forecastDate],
            weather_code: [1],
            temperature_2m_max: [18],
            temperature_2m_min: [12],
            precipitation_probability_max: [10],
            wind_speed_10m_max: [15],
            sunrise: [`${forecastDate}T07:55`],
            sunset: [`${forecastDate}T17:10`]
          }
        };
      }
    };
  };

  try {
    await new Promise((resolve) => server.listen(0, resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const healthResponse = await fetch(`${baseUrl}/api/health`, {
      headers: { Connection: 'close' }
    });
    assert.equal(healthResponse.status, 200);

    const weatherResponse = await fetch(
      `${baseUrl}/api/weather?lat=41.6934&lng=-8.8329&date=${forecastDate}`,
      { headers: { Connection: 'close' } }
    );
    assert.equal(weatherResponse.status, 200);
    const { weather } = await weatherResponse.json();
    assert.equal(weather.date, forecastDate);
    assert.equal(weather.weatherCode, 1);
    assert.equal(weather.temperatureMaxC, 18);

    const activityChatResponse = await fetch(
      `${baseUrl}/api/activities/507f1f77bcf86cd799439021/messages`,
      { headers: { Connection: 'close' } }
    );
    assert.equal(activityChatResponse.status, 401);
  } finally {
    globalThis.fetch = originalFetch;
    server.closeAllConnections();
    await new Promise((resolve) => io.close(resolve));
  }
});
