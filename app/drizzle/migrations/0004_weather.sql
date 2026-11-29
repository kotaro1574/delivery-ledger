CREATE TABLE IF NOT EXISTS weather_locations (
  user_id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS daily_weather (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  date TEXT NOT NULL,
  weather_code INTEGER NOT NULL,
  precipitation REAL NOT NULL,
  temperature_max REAL,
  CONSTRAINT daily_weather_user_date_uq UNIQUE (user_id, date)
);
