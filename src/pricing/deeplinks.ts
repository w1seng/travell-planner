import type { TransportMode, TripInput } from '@/types';

/**
 * Deep links to real booking sites ("Перевірити реальну ціну"). Best-effort:
 * Booking, Airbnb, Google Flights and Rome2Rio accept free-text city names with dates and
 * party size. Skyscanner / Omio / FlixBus use internal place IDs, so for them we pass what
 * their public search URLs accept and the user may need to confirm the city.
 */
const enc = encodeURIComponent;

export function googleFlights(t: TripInput): string {
  const q = `Flights from ${t.from.name} to ${t.to.name} on ${t.depart} through ${t.ret} for ${t.people} adults`;
  return `https://www.google.com/travel/flights?q=${enc(q)}`;
}

export function skyscanner(t: TripInput): string {
  const yymmdd = (s: string) => s.slice(2).replace(/-/g, '');
  return `https://www.skyscanner.net/g/referrals/v1/flights/day-view/?origin=${enc(t.from.name)}&destination=${enc(t.to.name)}&outboundDate=${yymmdd(t.depart)}&inboundDate=${yymmdd(t.ret)}&adults=${t.people}`;
}

export function rome2rio(t: TripInput): string {
  return `https://www.rome2rio.com/map/${enc(t.from.name)}/${enc(t.to.name)}`;
}

export function omio(t: TripInput): string {
  return `https://www.omio.com/search?departure=${enc(t.from.name)}&arrival=${enc(t.to.name)}&date=${t.depart}&passengers=${t.people}`;
}

export function flixbus(t: TripInput): string {
  return `https://global.flixbus.com/search?departureCity=${enc(t.from.name)}&arrivalCity=${enc(t.to.name)}&rideDate=${t.depart.split('-').reverse().join('.')}&adult=${t.people}`;
}

export function googleMapsDrive(t: TripInput): string {
  return `https://www.google.com/maps/dir/?api=1&origin=${enc(`${t.from.name}, ${t.from.country}`)}&destination=${enc(`${t.to.name}, ${t.to.country}`)}&travelmode=driving`;
}

export function booking(t: TripInput, hotel?: string): string {
  const ss = hotel ? `${hotel}, ${t.to.name}` : t.to.name;
  return `https://www.booking.com/searchresults.html?ss=${enc(ss)}&checkin=${t.depart}&checkout=${t.ret}&group_adults=${t.people}&no_rooms=1&group_children=0`;
}

export function airbnb(t: TripInput): string {
  return `https://www.airbnb.com/s/${enc(t.to.name)}/homes?checkin=${t.depart}&checkout=${t.ret}&adults=${t.people}`;
}

export function transportLinks(t: TripInput, mode: TransportMode): { label: string; href: string }[] {
  switch (mode) {
    case 'flight':
      return [
        { label: 'Google Flights', href: googleFlights(t) },
        { label: 'Skyscanner', href: skyscanner(t) },
      ];
    case 'train':
      return [
        { label: 'Omio', href: omio(t) },
        { label: 'Rome2Rio', href: rome2rio(t) },
      ];
    case 'bus':
      return [
        { label: 'FlixBus', href: flixbus(t) },
        { label: 'Omio', href: omio(t) },
      ];
    case 'car':
      return [{ label: 'Google Maps', href: googleMapsDrive(t) }];
  }
}
