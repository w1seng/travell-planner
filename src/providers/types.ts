import type { City, Holiday, Place, TransportMode, TripInput, WeatherResult } from '@/types';
import type { RawStay } from '@/pricing';

/**
 * Every data source is an adapter implementing one of these interfaces. To plug in a paid
 * API (Amadeus, Duffel, Booking Affiliate…) implement the same interface and add it to the
 * provider chain in `providers/index.ts` — the UI and pricing code do not change.
 */
export interface Provider {
  /** Stable id shown in the UI as the data source. */
  readonly id: string;
}

export interface GeocodingProvider extends Provider {
  search(query: string, lang: string, signal?: AbortSignal): Promise<City[]>;
}

/** A real schedule/route found by a provider (one way). Price is still estimated by `pricing/`. */
export interface TransportQuote {
  mode: TransportMode;
  durationMin: number;
  distanceKm?: number;
  transfers: number;
  route?: string;
  departure?: string;
  arrival?: string;
  /** Present when the provider knows the real price (paid APIs). EUR, per person, one way. */
  priceEurPerPerson?: number;
}

export interface TransportProvider extends Provider {
  /** Modes this provider can return. */
  readonly modes: TransportMode[];
  quotes(trip: TripInput, signal?: AbortSignal): Promise<TransportQuote[]>;
}

export interface LodgingProvider extends Provider {
  search(center: { lat: number; lon: number }, signal?: AbortSignal): Promise<Omit<RawStay, 'distanceKm'>[]>;
}

export interface PoiProvider extends Provider {
  nearby(center: { lat: number; lon: number }, lang: string, signal?: AbortSignal): Promise<Place[]>;
}

export interface WeatherProvider extends Provider {
  daily(point: { lat: number; lon: number }, from: string, to: string, signal?: AbortSignal): Promise<WeatherResult>;
}

export interface RatesProvider extends Provider {
  /** Rates relative to EUR: 1 EUR = rates[code]. */
  latest(signal?: AbortSignal): Promise<Record<string, number>>;
}

export interface HolidaysProvider extends Provider {
  holidays(countryCode: string, years: number[], signal?: AbortSignal): Promise<Holiday[]>;
}
