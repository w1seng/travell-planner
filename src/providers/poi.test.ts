import { describe, expect, it } from 'vitest';
import { isSight, trimSentences } from './poi';
import { classifyItinerary } from './transport';

describe('Wikipedia sight filter', () => {
  it('keeps landmarks', () => {
    expect(isSight('Wawel Castle', 'Castle in Kraków, Poland', 'Kraków')).toBe(true);
    expect(isSight('Main Square, Kraków', 'Urban square in the Old Town of Kraków, Poland', 'Kraków')).toBe(true);
    expect(isSight('Wawel Cathedral', 'Roman Catholic church in Kraków, Poland', 'Kraków')).toBe(true);
  });

  it('drops the city itself, provinces, stations and events', () => {
    expect(isSight('Kraków', 'City in Poland', 'Kraków')).toBe(false);
    expect(isSight('Lesser Poland Voivodeship', 'Province of Poland', 'Kraków')).toBe(false);
    expect(isSight('Kraków Główny railway station', 'Railway station in Kraków, Poland', 'Kraków')).toBe(false);
    expect(isSight('Siege of Kraków (1655)', 'Battle in the Second Northern War', 'Kraków')).toBe(false);
    expect(isSight('Polish–Lithuanian Commonwealth', 'Aristocratic republic in Europe (1569–1795)', 'Kraków')).toBe(false);
  });

  it('trims intros to n sentences', () => {
    expect(trimSentences('One. Two (twɔ). Three! Four?', 3)).toBe('One. Two. Three!');
    expect(trimSentences("Шаблон:Визначна пам'ятка: невідомі параметри: керівник\nФілармонія — концертна установа. Друге.", 3)).toBe('Філармонія — концертна установа. Друге.');
  });
});

describe('Transitous itinerary classification', () => {
  const leg = (mode: string, lat1: number, lat2: number) => ({
    mode,
    duration: 3600,
    startTime: '',
    endTime: '',
    from: { name: 'a', lat: lat1, lon: 20 },
    to: { name: 'b', lat: lat2, lon: 20 },
  });
  it('rail main leg → train', () => {
    expect(classifyItinerary([leg('BUS', 50, 50.02), leg('LONG_DISTANCE', 50, 53), leg('TRAM', 53, 53.01)])).toBe('train');
  });
  it('coach main leg → bus', () => {
    expect(classifyItinerary([leg('COACH', 50, 53), leg('REGIONAL_RAIL', 53, 53.2)])).toBe('bus');
  });
  it('walk only → undefined', () => {
    expect(classifyItinerary([leg('WALK', 50, 50.01)])).toBeUndefined();
  });
});

describe('event & logo filtering', () => {
  it('drops events and logos', async () => {
    const { isSight: s, isPhoto } = await import('./poi');
    expect(s('2026 Kraków shooting', 'Mass shooting in Kraków, Poland', 'Kraków')).toBe(false);
    expect(isPhoto('https://upload.wikimedia.org/x/Muzeum_Narodowe_logo.png')).toBe(false);
    expect(isPhoto('https://upload.wikimedia.org/x/Wawel_castle.jpg')).toBe(true);
  });
});
