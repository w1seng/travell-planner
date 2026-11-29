import type { TripInput } from '@/types';
import type { TransportProvider, TransportQuote } from './types';

/**
 * Example stub for a paid flight-search API (Amadeus Self-Service, Duffel, Kiwi Tequila…).
 *
 * How to enable:
 *   1. Put the key in `.env.local` as VITE_FLIGHTS_API_KEY (or better — proxy the call
 *      through your own backend so the key never ships to the browser).
 *   2. Implement `quotes()` below: map the provider's offers to `TransportQuote`, setting
 *      `priceEurPerPerson` to the real fare. The pricing layer then uses it instead of the estimate.
 *   3. Add `paidFlights` to `TRANSPORT_PROVIDERS` in `providers/index.ts`.
 */
export const paidFlights: TransportProvider = {
  id: 'paid',
  modes: ['flight'],
  async quotes(_trip: TripInput): Promise<TransportQuote[]> {
    const key = import.meta.env.VITE_FLIGHTS_API_KEY as string | undefined;
    if (!key) return [];
    // TODO: call the real API, e.g.
    //   GET https://test.api.amadeus.com/v2/shopping/flight-offers
    //       ?originLocationCode=KRK&destinationLocationCode=LIS&departureDate=…&adults=…
    //   then map offers → { mode: 'flight', durationMin, transfers, priceEurPerPerson, route }.
    return [];
  },
};
