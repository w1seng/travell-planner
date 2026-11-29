export type BudgetTier = 'economy' | 'optimum' | 'comfort';
export type Locale = 'uk' | 'en';

export interface City {
  name: string;
  /** Human-readable country name in the API's language. */
  country: string;
  /** ISO 3166-1 alpha-2, upper-case. */
  countryCode: string;
  lat: number;
  lon: number;
  /** Optional region/state, used only for display in autocomplete. */
  region?: string;
}

export interface TripInput {
  from: City;
  to: City;
  /** ISO date YYYY-MM-DD */
  depart: string;
  /** ISO date YYYY-MM-DD */
  ret: string;
  people: number;
  tier: BudgetTier;
}

export type TransportMode = 'flight' | 'train' | 'bus' | 'car';
export type DataSource =
  | 'transitous'
  | 'osrm'
  | 'estimate'
  | 'overpass'
  | 'photon'
  | 'nominatim'
  | 'wikipedia'
  | 'opentripmap'
  | 'paid';

export interface TransportOption {
  id: string;
  mode: TransportMode;
  /** Door-to-door duration in minutes, one way. */
  durationMin: number;
  distanceKm: number;
  transfers: number;
  /** Round trip, whole group, EUR. */
  priceEur: number;
  pricePerPersonEur: number;
  /** Round trip, whole group, kg CO2e. */
  co2Kg: number;
  /** 0..1 subjective comfort from config. */
  comfort: number;
  source: DataSource;
  /** Short human summary of the real schedule if we have one (e.g. "715 → IC"). */
  route?: string;
  departure?: string;
  arrival?: string;
}

export type StayKind = 'hotel' | 'hostel' | 'guest_house' | 'apartment';

export interface Stay {
  id: string;
  name: string;
  kind: StayKind;
  stars?: number;
  lat: number;
  lon: number;
  /** Distance to the centroid of the must-see places (or city centre), km. */
  distanceKm: number;
  pricePerNightEur: number;
  totalEur: number;
  rooms: number;
  website?: string;
  source: DataSource;
}

export interface Place {
  id: string;
  title: string;
  description?: string;
  extract: string;
  image?: string;
  lat: number;
  lon: number;
  url: string;
  source: DataSource;
}

export interface WeatherDay {
  date: string;
  code: number;
  tMax: number;
  tMin: number;
  precipMm: number;
  precipProb?: number;
  sunrise?: string;
  sunset?: string;
  daylightSec?: number;
  /** true when values are a climate normal (average of past years), not a forecast. */
  climate: boolean;
}

export interface WeatherResult {
  days: WeatherDay[];
  timezone: string;
  utcOffsetSec: number;
}

export interface Holiday {
  date: string;
  localName: string;
  name: string;
}
