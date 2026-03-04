const MECCA_LAT = 21.4225;
const MECCA_LON = 39.8262;

/**
 * Calculate the bearing (Qibla direction) from user's location to Mecca.
 * Returns degrees from North (0–360).
 */
export const calculateQibla = (userLat, userLon) => {
  const lat1 = userLat * (Math.PI / 180);
  const lat2 = MECCA_LAT * (Math.PI / 180);
  const dLon = (MECCA_LON - userLon) * (Math.PI / 180);

  const y = Math.sin(dLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);

  const bearing = Math.atan2(y, x) * (180 / Math.PI);
  return (bearing + 360) % 360;
};

/**
 * Calculate great-circle distance from user's location to Mecca in km.
 */
export const calculateDistance = (userLat, userLon) => {
  const R = 6371;
  const φ1 = userLat * (Math.PI / 180);
  const φ2 = MECCA_LAT * (Math.PI / 180);
  const Δφ = (MECCA_LAT - userLat) * (Math.PI / 180);
  const Δλ = (MECCA_LON - userLon) * (Math.PI / 180);

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
};

/**
 * Convert bearing degrees to a cardinal/intercardinal label.
 */
export const bearingToCardinal = (bearing) => {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(bearing / 45) % 8];
};
