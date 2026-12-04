// Turns a free-text profile location ("Cairo, Egypt", "SF", "London") into coordinates.
// Cities are matched first, then countries (by their centroid on the world map).

/** [lon, lat] */
export type LonLat = [number, number]

// Major cities and startup hubs. Keys are lowercase.
const CITIES: Record<string, LonLat> = {
  'cairo': [31.24, 30.04], 'giza': [31.21, 30.01], 'alexandria': [29.92, 31.2], 'new cairo': [31.47, 30.03], 'sheikh zayed': [30.98, 30.04], '6th of october': [30.93, 29.94], 'mansoura': [31.38, 31.04], 'tanta': [31.0, 30.79],
  'dubai': [55.27, 25.2], 'abu dhabi': [54.37, 24.45], 'sharjah': [55.41, 25.35], 'riyadh': [46.68, 24.71], 'jeddah': [39.19, 21.49], 'dammam': [50.1, 26.43], 'doha': [51.53, 25.29], 'kuwait city': [47.98, 29.37], 'manama': [50.58, 26.23], 'muscat': [58.41, 23.59],
  'amman': [35.93, 31.95], 'beirut': [35.5, 33.89], 'baghdad': [44.37, 33.31], 'damascus': [36.29, 33.51], 'jerusalem': [35.21, 31.77], 'tel aviv': [34.78, 32.09], 'ramallah': [35.2, 31.9], 'gaza': [34.47, 31.5],
  'istanbul': [28.98, 41.01], 'ankara': [32.86, 39.93], 'tehran': [51.39, 35.69], 'karachi': [67.01, 24.86], 'lahore': [74.36, 31.52], 'islamabad': [73.05, 33.68],
  'casablanca': [-7.59, 33.57], 'rabat': [-6.84, 34.02], 'marrakech': [-7.99, 31.63], 'tunis': [10.18, 36.81], 'algiers': [3.06, 36.75], 'tripoli': [13.19, 32.89], 'khartoum': [32.53, 15.5],
  'lagos': [3.38, 6.52], 'abuja': [7.4, 9.08], 'accra': [-0.19, 5.6], 'nairobi': [36.82, -1.29], 'kigali': [30.06, -1.94], 'addis ababa': [38.75, 9.03], 'kampala': [32.58, 0.35], 'dar es salaam': [39.27, -6.79], 'johannesburg': [28.05, -26.2], 'cape town': [18.42, -33.92], 'dakar': [-17.47, 14.72],
  'london': [-0.13, 51.51], 'manchester': [-2.24, 53.48], 'edinburgh': [-3.19, 55.95], 'dublin': [-6.26, 53.35], 'paris': [2.35, 48.86], 'berlin': [13.4, 52.52], 'munich': [11.58, 48.14], 'hamburg': [9.99, 53.55], 'amsterdam': [4.9, 52.37], 'rotterdam': [4.48, 51.92], 'brussels': [4.35, 50.85],
  'zurich': [8.54, 47.38], 'geneva': [6.14, 46.2], 'vienna': [16.37, 48.21], 'prague': [14.44, 50.08], 'warsaw': [21.01, 52.23], 'budapest': [19.04, 47.5], 'bucharest': [26.1, 44.43], 'athens': [23.73, 37.98], 'rome': [12.5, 41.9], 'milan': [9.19, 45.46],
  'madrid': [-3.7, 40.42], 'barcelona': [2.17, 41.39], 'lisbon': [-9.14, 38.72], 'porto': [-8.61, 41.15], 'stockholm': [18.07, 59.33], 'oslo': [10.75, 59.91], 'copenhagen': [12.57, 55.68], 'helsinki': [24.94, 60.17], 'tallinn': [24.75, 59.44], 'kyiv': [30.52, 50.45], 'moscow': [37.62, 55.76],
  'new york': [-74.0, 40.71], 'nyc': [-74.0, 40.71], 'brooklyn': [-73.95, 40.68], 'san francisco': [-122.42, 37.77], 'sf': [-122.42, 37.77], 'bay area': [-122.27, 37.8], 'palo alto': [-122.14, 37.44], 'san jose': [-121.89, 37.34], 'los angeles': [-118.24, 34.05], 'la': [-118.24, 34.05], 'san diego': [-117.16, 32.72],
  'seattle': [-122.33, 47.61], 'portland': [-122.68, 45.52], 'austin': [-97.74, 30.27], 'dallas': [-96.8, 32.78], 'houston': [-95.37, 29.76], 'denver': [-104.99, 39.74], 'chicago': [-87.63, 41.88], 'boston': [-71.06, 42.36], 'miami': [-80.19, 25.76], 'atlanta': [-84.39, 33.75], 'washington': [-77.04, 38.91], 'dc': [-77.04, 38.91], 'philadelphia': [-75.17, 39.95],
  'toronto': [-79.38, 43.65], 'vancouver': [-123.12, 49.28], 'montreal': [-73.57, 45.5], 'mexico city': [-99.13, 19.43], 'guadalajara': [-103.35, 20.66], 'bogota': [-74.07, 4.71], 'medellin': [-75.56, 6.25], 'lima': [-77.04, -12.05], 'santiago': [-70.67, -33.45], 'buenos aires': [-58.38, -34.6], 'sao paulo': [-46.63, -23.55], 'rio de janeiro': [-43.17, -22.91],
  'mumbai': [72.88, 19.08], 'bangalore': [77.59, 12.97], 'bengaluru': [77.59, 12.97], 'delhi': [77.21, 28.61], 'new delhi': [77.21, 28.61], 'hyderabad': [78.49, 17.39], 'chennai': [80.27, 13.08], 'pune': [73.86, 18.52], 'dhaka': [90.41, 23.81], 'colombo': [79.86, 6.93],
  'singapore': [103.82, 1.35], 'kuala lumpur': [101.69, 3.14], 'jakarta': [106.85, -6.21], 'bangkok': [100.5, 13.76], 'ho chi minh city': [106.63, 10.82], 'hanoi': [105.85, 21.03], 'manila': [120.98, 14.6], 'hong kong': [114.17, 22.32], 'shenzhen': [114.06, 22.54], 'shanghai': [121.47, 31.23], 'beijing': [116.41, 39.9],
  'taipei': [121.57, 25.03], 'seoul': [126.98, 37.57], 'tokyo': [139.69, 35.69], 'osaka': [135.5, 34.69], 'sydney': [151.21, -33.87], 'melbourne': [144.96, -37.81], 'brisbane': [153.03, -27.47], 'perth': [115.86, -31.95], 'auckland': [174.76, -36.85],
}

// Common names and abbreviations → the country name used by the world map data.
const COUNTRY_ALIASES: Record<string, string> = {
  'usa': 'United States of America', 'us': 'United States of America', 'u.s.': 'United States of America', 'u.s.a.': 'United States of America', 'united states': 'United States of America', 'america': 'United States of America',
  'uk': 'United Kingdom', 'u.k.': 'United Kingdom', 'england': 'United Kingdom', 'scotland': 'United Kingdom', 'wales': 'United Kingdom', 'great britain': 'United Kingdom', 'britain': 'United Kingdom',
  'uae': 'United Arab Emirates', 'emirates': 'United Arab Emirates', 'ksa': 'Saudi Arabia', 'saudi': 'Saudi Arabia', 'korea': 'South Korea', 'republic of korea': 'South Korea',
  'czech republic': 'Czechia', 'holland': 'Netherlands', 'the netherlands': 'Netherlands', 'russia': 'Russia', 'palestine': 'Palestine', 'ivory coast': "Côte d'Ivoire", 'congo': 'Dem. Rep. Congo', 'drc': 'Dem. Rep. Congo',
  'bosnia': 'Bosnia and Herz.', 'dominican republic': 'Dominican Rep.', 'turkiye': 'Turkey', 'türkiye': 'Turkey', 'misr': 'Egypt',
}

// US states and Canadian provinces that people often write instead of a country.
const US_HINTS = new Set(['ca', 'california', 'ny', 'new york', 'tx', 'texas', 'wa', 'fl', 'florida', 'ma', 'il', 'co', 'ga', 'or', 'nj', 'pa', 'va', 'nc', 'az', 'ut', 'mi', 'mn'])

export type Place = { lonlat: LonLat; label: string; country: string | null }

let countryCenters: Map<string, LonLat> | null = null
/** Provide country centroids once the map data has loaded (lowercased name → [lon, lat]). */
export function setCountryCenters(m: Map<string, LonLat>) { countryCenters = m }

const clean = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s.'-]/gu, ' ').replace(/\s+/g, ' ').trim()

function countryFrom(part: string): string | null {
  const p = clean(part)
  if (!p) return null
  const alias = COUNTRY_ALIASES[p]
  if (alias) return alias
  if (US_HINTS.has(p)) return 'United States of America'
  if (countryCenters?.has(p)) return titleOf(p)
  return null
}
const titleOf = (lower: string) => names.get(lower) || lower
const names = new Map<string, string>()
/** Register the display names of map countries (keeps original casing). */
export function setCountryNames(list: string[]) { list.forEach((n) => names.set(n.toLowerCase(), n)) }

/** Best-effort coordinates for a free-text location. Returns null when nothing matches. */
export function locate(location: string | null | undefined): Place | null {
  if (!location) return null
  const parts = location.split(/[,/|·-]/).map((s) => s.trim()).filter(Boolean)
  if (!parts.length) return null
  // Country: try the last part, then any part.
  let country: string | null = null
  for (const p of [...parts].reverse()) { country = countryFrom(p); if (country) break }
  // City: try each part, then the whole string.
  for (const p of [...parts, location]) {
    const c = CITIES[clean(p)]
    if (c) return { lonlat: c, label: location.trim(), country }
  }
  if (country && countryCenters) {
    const c = countryCenters.get(country.toLowerCase())
    if (c) return { lonlat: c, label: location.trim(), country }
  }
  return null
}

/** Stable small offset per user so people in the same city don't sit on one pixel. */
export function jitter(id: string, [lon, lat]: LonLat, spread = 0.9): LonLat {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619) }
  const a = ((h >>> 0) % 3600) / 3600 * Math.PI * 2
  const r = (((h >>> 12) % 1000) / 1000) * spread
  return [lon + Math.cos(a) * r, lat + Math.sin(a) * r * 0.7]
}
