import { describe, expect, it } from 'vitest';
import { matchHighlight } from './highlights';

describe('matchHighlight', () => {
  it('reads a game highlights title', () => {
    expect(matchHighlight('Maple Leafs vs. Stars | NHL Highlights | Dec 9, 2026')).toEqual({
      away: 'TOR', home: 'DAL', day: '2026-12-09', kind: 'full',
    });
  });
  it('handles two-word nicknames and single-digit days', () => {
    expect(matchHighlight('Red Wings vs. Devils | NHL Highlights | Jan 3, 2027')).toEqual({
      away: 'DET', home: 'NJD', day: '2027-01-03', kind: 'full',
    });
  });
  it('forgives small typos in team names', () => {
    expect(matchHighlight('Golden Knigths vs. Kraken | NHL Highlights | Nov 23, 2026')).toMatchObject({ away: 'VGK', home: 'SEA' });
  });
  it('knows the channel’s short names and preseason titles', () => {
    expect(matchHighlight('Knights vs. Oilers | NHL Highlights | Nov 24, 2026')).toMatchObject({ away: 'VGK', home: 'EDM', day: '2026-11-24' });
    expect(matchHighlight('Ducks vs. Kings | NHL Preseason Highlights | Sep 26, 2026')).toMatchObject({ away: 'ANA', home: 'LAK' });
  });
  it('ignores clips and features', () => {
    expect(matchHighlight('Hischier’s hatty CLIPS the wings 🧢')).toBeNull();
    expect(matchHighlight('The Avalanche, Mammoth Rivalry Grows | Road to the NHL Winter Classic | Episode 1')).toBeNull();
    expect(matchHighlight('Let the GOAL do the talking! 👀🚨')).toBeNull();
  });
});
