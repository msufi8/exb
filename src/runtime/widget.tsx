/** @jsx jsx */
import { React, jsx, AllWidgetProps } from 'jimu-core';
import './widget.css';

// ── Types ────────────────────────────────────────────────────────────────────
interface ForecastRecord {
  location: { location_id: string; location_name: string };
  date: string;
  morning_forecast: string;
  afternoon_forecast: string;
  night_forecast: string;
  summary_forecast: string;
  summary_when: string;
  min_temp: number;
  max_temp: number;
}

// ── Helpers ──────────────────────────────────────────────────────────────────
const CONDITIONS_EN: Record<string, string> = {
  'Tiada hujan': 'No Rain',
  'Hujan': 'Rain',
  'Hujan di beberapa tempat': 'Rain – Several Areas',
  'Hujan di satu dua tempat': 'Rain – Isolated',
  'Hujan di satu dua tempat di kawasan pantai': 'Rain – Coastal',
  'Hujan di satu dua tempat di kawasan pedalaman': 'Rain – Inland',
  'Ribut petir': 'Thunderstorm',
  'Ribut petir di beberapa tempat': 'Thunderstorm – Several Areas',
  'Ribut petir di beberapa tempat di kawasan pedalaman': 'Thunderstorm – Inland Areas',
  'Ribut petir di satu dua tempat': 'Thunderstorm – Isolated',
  'Ribut petir di satu dua tempat di kawasan pantai': 'Thunderstorm – Coastal',
  'Ribut petir di satu dua tempat di kawasan pedalaman': 'Thunderstorm – Inland',
  'Berjerebu': 'Hazy',
};

const WHEN_EN: Record<string, string> = {
  'Pagi': 'Morning',
  'Petang': 'Afternoon',
  'Malam': 'Night',
  'Pagi dan Petang': 'Morning & Afternoon',
  'Pagi dan Malam': 'Morning & Night',
  'Petang dan Malam': 'Afternoon & Night',
  'Sepanjang Hari': 'All Day',
};

function translateCondition(bm: string): string {
  return CONDITIONS_EN[bm] ?? bm;
}

function getWeatherIcon(forecast: string): string {
  const f = forecast.toLowerCase();
  if (f.includes('ribut')) return '⛈️';
  if (f.includes('hujan')) return '🌧️';
  if (f.includes('berjerebu')) return '🌫️';
  return '☀️';
}

function formatDate(dateStr: string): { day: string; weekday: string } {
  const d = new Date(dateStr + 'T00:00:00');
  return {
    day: d.toLocaleDateString('en-MY', { day: 'numeric', month: 'short' }),
    weekday: d.toLocaleDateString('en-MY', { weekday: 'short' }),
  };
}

function isTodayOrFuture(dateStr: string): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(dateStr + 'T00:00:00');
  return d >= today;
}

// ── Widget ───────────────────────────────────────────────────────────────────
const { useState, useEffect } = React;

const API_URL =
  'https://api.data.gov.my/weather/forecast?contains=Cyberjaya@location__location_name&limit=7&sort=-date';

export default function Widget(props: AllWidgetProps<any>) {
  const [forecasts, setForecasts] = useState<ForecastRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  const fetchData = () => {
    setLoading(true);
    setError(null);
    fetch(API_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: ForecastRecord[]) => {
        // Keep only today + future, sorted ascending
        const filtered = data
          .filter((r) => isTodayOrFuture(r.date))
          .sort((a, b) => a.date.localeCompare(b.date));
        setForecasts(filtered);
        setLastUpdated(new Date().toLocaleTimeString('en-MY'));
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err.message);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchData();
    // Refresh every 3 hours
    const interval = setInterval(fetchData, 3 * 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // ── Today's record (first in filtered list)
  const today = forecasts[0] ?? null;

  return (
    <div className="cw-root">
      {/* ── Header ── */}
      <div className="cw-header">
        <div className="cw-location">
          <span className="cw-pin">📍</span>
          <span className="cw-city">Cyberjaya</span>
          <span className="cw-country">Selangor, Malaysia</span>
        </div>
        <button className="cw-refresh" onClick={fetchData} title="Refresh">
          🔄
        </button>
      </div>

      {loading && (
        <div className="cw-state">
          <div className="cw-spinner" />
          <p>Loading forecast…</p>
        </div>
      )}

      {error && (
        <div className="cw-state cw-error">
          <span>⚠️</span>
          <p>Failed to load: {error}</p>
          <button onClick={fetchData}>Retry</button>
        </div>
      )}

      {!loading && !error && today && (
        <>
          {/* ── Today's Hero ── */}
          <div className="cw-today">
            <div className="cw-today-icon">{getWeatherIcon(today.summary_forecast)}</div>
            <div className="cw-today-info">
              <div className="cw-today-label">Today</div>
              <div className="cw-today-condition">{translateCondition(today.summary_forecast)}</div>
              <div className="cw-today-when">
                {WHEN_EN[today.summary_when] ?? today.summary_when}
              </div>
              <div className="cw-today-temp">
                <span className="cw-temp-min">{today.min_temp}°C</span>
                <span className="cw-temp-sep">–</span>
                <span className="cw-temp-max">{today.max_temp}°C</span>
              </div>
            </div>
          </div>

          {/* ── Today's Time-of-Day Detail ── */}
          <div className="cw-periods">
            {[
              { label: '🌅 Morning', value: today.morning_forecast },
              { label: '☀️ Afternoon', value: today.afternoon_forecast },
              { label: '🌙 Night', value: today.night_forecast },
            ].map((p) => (
              <div className="cw-period" key={p.label}>
                <span className="cw-period-label">{p.label}</span>
                <span className="cw-period-val">{translateCondition(p.value)}</span>
              </div>
            ))}
          </div>

          {/* ── 7-Day Forecast ── */}
          <div className="cw-section-title">7-Day Forecast</div>
          <div className="cw-forecast-list">
            {forecasts.map((f, i) => {
              const { day, weekday } = formatDate(f.date);
              return (
                <div className={`cw-forecast-row ${i === 0 ? 'cw-forecast-today' : ''}`} key={f.date}>
                  <div className="cw-fc-date">
                    <span className="cw-fc-wd">{i === 0 ? 'Today' : weekday}</span>
                    <span className="cw-fc-day">{day}</span>
                  </div>
                  <div className="cw-fc-icon">{getWeatherIcon(f.summary_forecast)}</div>
                  <div className="cw-fc-cond">{translateCondition(f.summary_forecast)}</div>
                  <div className="cw-fc-temp">
                    <span className="cw-fc-min">{f.min_temp}°</span>
                    <span className="cw-fc-divider"> / </span>
                    <span className="cw-fc-max">{f.max_temp}°</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="cw-footer">
            Source: MET Malaysia via data.gov.my · Updated {lastUpdated}
          </div>
        </>
      )}

      {!loading && !error && forecasts.length === 0 && (
        <div className="cw-state">
          <p>No forecast data available.</p>
        </div>
      )}
    </div>
  );
}
