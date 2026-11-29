/**
 * Pricing model configuration.
 *
 * No free API provides live ticket or hotel prices, so every price in the app is an
 * ESTIMATE produced from the coefficients below. They are deliberately kept in one place
 * and commented so the model is transparent and easy to tune.
 *
 * All money values are in EUR. A country's `priceLevel` (data/countries.ts) scales costs
 * relative to the EU average (1.0).
 */
import type { BudgetTier, StayKind, TransportMode } from '@/types';

export const TRANSPORT = {
  /**
   * One-way ticket price per person = base + perKm * distance, then multiplied by
   * the region, season and booking-lead factors.
   */
  fare: {
    flight: { base: 45, perKm: 0.075 }, // budget airline average incl. one cabin bag
    train: { base: 4, perKm: 0.085 }, // mix of regional + long-distance tickets in Europe
    bus: { base: 3, perKm: 0.055 }, // FlixBus-like coach fares
  } satisfies Record<Exclude<TransportMode, 'car'>, { base: number; perKm: number }>,

  /** How strongly the local price level affects each mode (0 = global price, 1 = fully local). */
  regionSensitivity: { flight: 0.3, train: 0.8, bus: 0.7, car: 0.6 } satisfies Record<TransportMode, number>,

  /** Booking lead time → multiplier. First row whose `maxDays` ≥ days until departure wins. */
  lead: [
    { maxDays: 3, flight: 1.8, train: 1.25, bus: 1.2 },
    { maxDays: 7, flight: 1.5, train: 1.15, bus: 1.12 },
    { maxDays: 14, flight: 1.25, train: 1.08, bus: 1.06 },
    { maxDays: 30, flight: 1.1, train: 1.03, bus: 1.02 },
    { maxDays: 60, flight: 1.0, train: 1.0, bus: 1.0 },
    { maxDays: Infinity, flight: 0.95, train: 0.98, bus: 1.0 },
  ],

  car: {
    litresPer100Km: 7, // average petrol car
    fuelPricePerLitre: 1.7, // EU average, scaled by price level
    tollsPerKm: 0.025, // vignettes / tolls averaged over the route
    seatsPerCar: 4,
    /** OSRM returns pure driving time; add breaks: 15 min every 2 h. */
    breakMinPer2h: 15,
  },

  /** Speeds used when we have no real schedule (km/h, door-to-door average). */
  speedKmh: { flight: 750, train: 75, bus: 62, car: 80 } satisfies Record<TransportMode, number>,
  /** Fixed overhead per trip: getting to the airport, security, boarding, baggage, etc. */
  overheadMin: { flight: 180, train: 30, bus: 25, car: 0 } satisfies Record<TransportMode, number>,
  /** Great-circle → road/rail distance factor. */
  detour: { flight: 1.05, train: 1.25, bus: 1.3, car: 1.3 } satisfies Record<TransportMode, number>,

  /** Availability rules (km, great-circle). */
  flightMinKm: 350,
  surfaceMaxKm: 2500,
  carMaxKm: 3000,

  /** kg CO2e per passenger-km (DEFRA 2024, rounded). Car is per vehicle-km. */
  co2PerKm: { flight: 0.246, train: 0.035, bus: 0.027, car: 0.17 } satisfies Record<TransportMode, number>,

  /** Subjective comfort, 0..1. */
  comfort: { flight: 0.75, train: 0.9, bus: 0.5, car: 0.7 } satisfies Record<TransportMode, number>,
};

/** Month (1-12) → seasonal multiplier for tickets and hotels in Europe. */
export const SEASON: Record<number, number> = {
  1: 0.85, 2: 0.85, 3: 0.92, 4: 1.0, 5: 1.05, 6: 1.18,
  7: 1.3, 8: 1.3, 9: 1.08, 10: 0.98, 11: 0.88, 12: 1.12,
};
/** Extra multiplier for the Christmas / New Year window (Dec 20 – Jan 6). */
export const HOLIDAY_PEAK = 1.2;

export const LODGING = {
  /** Price per room-night of a 3★ city-centre hotel at priceLevel 1.0 */
  baseRoomNight: 105,
  /** Hostel beds are priced per person, the others per room. */
  kind: { hotel: 1, hostel: 0.32, guest_house: 0.68, apartment: 0.9 } satisfies Record<StayKind, number>,
  /** Star rating → multiplier. Missing stars default per kind (see defaultStars). */
  stars: { 1: 0.55, 2: 0.72, 3: 1, 4: 1.45, 5: 2.3 } as Record<number, number>,
  defaultStars: { hotel: 3, hostel: 1, guest_house: 2, apartment: 3 } satisfies Record<StayKind, number>,
  /** People per room (hostel = per bed). Apartments sleep 4. */
  roomCapacity: { hotel: 2, hostel: 1, guest_house: 2, apartment: 4 } satisfies Record<StayKind, number>,
  /** Each km from the sights makes it cheaper by this share, capped. */
  distanceDiscountPerKm: 0.04,
  distanceDiscountMax: 0.25,
  /**
   * Deterministic ±spread derived from the property name, so two 3★ hotels don't show
   * identical prices. It is NOT real data — the UI marks every price as an estimate.
   */
  nameSpread: 0.12,
  /** Comfort per kind, used in value scoring. */
  comfort: { hotel: 0.85, hostel: 0.35, guest_house: 0.6, apartment: 0.8 } satisfies Record<StayKind, number>,
};

/** Daily costs per person at priceLevel 1.0 (EUR). */
export const DAILY: Record<BudgetTier, { food: number; local: number; fun: number }> = {
  economy: { food: 28, local: 5, fun: 10 },
  optimum: { food: 48, local: 8, fun: 22 },
  comfort: { food: 85, local: 16, fun: 45 },
};

/** Typical prices at priceLevel 1.0 for the "what can I buy for 10 €" widget. */
export const EVERYDAY = { coffee: 3.2, metro: 2.4, lunch: 14, beer: 4.5, water: 1.2 };

/**
 * Value-for-money weights. Every criterion is min-max normalised to 0..1 among the
 * options (0 = best) and the weighted sum is the score (lower = better).
 */
export const SCORE_WEIGHTS: Record<
  BudgetTier,
  { transport: { price: number; time: number; transfers: number; comfort: number }; stay: { price: number; distance: number; comfort: number } }
> = {
  economy: {
    transport: { price: 0.6, time: 0.2, transfers: 0.1, comfort: 0.1 },
    stay: { price: 0.65, distance: 0.2, comfort: 0.15 },
  },
  optimum: {
    transport: { price: 0.45, time: 0.3, transfers: 0.1, comfort: 0.15 },
    stay: { price: 0.45, distance: 0.3, comfort: 0.25 },
  },
  comfort: {
    transport: { price: 0.25, time: 0.35, transfers: 0.15, comfort: 0.25 },
    stay: { price: 0.25, distance: 0.35, comfort: 0.4 },
  },
};

/** Which lodging kinds/stars to prefer per budget tier. */
export const TIER_STAYS: Record<BudgetTier, { kinds: StayKind[]; minStars: number; maxStars: number }> = {
  economy: { kinds: ['hostel', 'guest_house', 'apartment', 'hotel'], minStars: 1, maxStars: 3 },
  optimum: { kinds: ['hotel', 'apartment', 'guest_house'], minStars: 2, maxStars: 4 },
  comfort: { kinds: ['hotel', 'apartment'], minStars: 4, maxStars: 5 },
};
