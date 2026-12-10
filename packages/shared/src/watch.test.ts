import { describe, expect, it } from 'vitest';
import { classify } from './broadcasters';
import { addDays, easternDay, seasonFor } from './days';
import { periodName, type Broadcast } from './types';
import { resolveWatch, type WatchPrefs } from './watch';

const ny: WatchPrefs = { market: 'New York', services: ['espn-plus', 'hbo-max'] };
const b = (scope: Broadcast['scope'], name: string, kind: Broadcast['kind'] = 'tv'): Broadcast => ({ scope, name, kind });

describe('classify', () => {
  it.each([
    ['ESPN+', 'espn-plus'],
    ['TNT', 'tv'],
    ['truTV', 'tv'],
    ['NHL Net', 'tv'],
    ['Prime Video (Local)', 'prime'],
    ['Mammoth+', 'team-app'],
    ['Blues App', 'team-app'],
    ['Scripps Sports', 'antenna'],
    ['KONG', 'antenna'],
    ['Utah 16', 'antenna'],
    ['MSGSN', 'tv'],
    ['CARNHL', 'tv'],
    ['NBC Sports BA', 'tv'],
    ['The Spot - MTN', 'tv'],
  ])('%s → %s', (name, svc) => {
    expect(classify(name).services[0]).toBe(svc);
    expect(classify(name).known).toBe(true);
  });

  it('flags names it does not know', () => {
    expect(classify('Some New Network')).toMatchObject({ services: ['tv'], known: false });
  });
});

describe('resolveWatch', () => {
  it('sends out-of-market games to ESPN+, ignoring other markets’ locals', () => {
    const r = resolveWatch({ home: 'VGK', away: 'MTL', broadcasts: [b('national', 'ESPN+', 'streaming'), b('away', 'Scripps Sports')] }, ny);
    expect(r.status).toBe('watch');
    expect(r.options.map((o) => o.service)).toEqual(['espn-plus']);
  });

  it('blacks out ESPN+ in market and says where the local game is', () => {
    const r = resolveWatch({ home: 'NYR', away: 'BOS', broadcasts: [b('national', 'ESPN+', 'streaming'), b('home', 'MSG')] }, ny);
    expect(r.status).toBe('none');
    expect(r.elsewhere).toEqual(['MSG']);
    expect(r.note).toMatch(/blacked out/);
  });

  it('finds a TNT exclusive on HBO Max and keeps ESPN+ out of it', () => {
    const r = resolveWatch({ home: 'NJD', away: 'DET', broadcasts: [b('national', 'TNT'), b('national', 'truTV')] }, { market: null, services: ['espn-plus', 'hbo-max'] });
    expect(r.options.map((o) => o.service)).toEqual(['hbo-max', 'hbo-max']);
    expect(r.note).toBe('National broadcast.');
  });

  it('says so when a national exclusive is not on your services', () => {
    const r = resolveWatch({ home: 'LAK', away: 'SJS', broadcasts: [b('national', 'TNT')] }, { market: null, services: ['espn-plus'] });
    expect(r.status).toBe('none');
    expect(r.note).toMatch(/National exclusive on TNT/);
  });

  it('is tentative when nothing is posted yet', () => {
    expect(resolveWatch({ home: 'PHI', away: 'DET', broadcasts: [] }, ny).status).toBe('maybe');
    expect(resolveWatch({ home: 'NYI', away: 'DET', broadcasts: [] }, ny).status).toBe('none');
  });
});

describe('days and periods', () => {
  it('puts a late West Coast puck drop on the Eastern day', () => {
    expect(easternDay('2026-12-11T03:30:00Z')).toBe('2026-12-10');
  });
  it('adds days across months', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
  it('names seasons by the year they end', () => {
    expect(seasonFor('2026-12-10')).toBe(2027);
    expect(seasonFor('2027-04-10')).toBe(2027);
  });
  it('names overtime and shootout columns', () => {
    expect([0, 1, 2, 3, 4].map((i) => periodName(i, 5, true))).toEqual(['1st', '2nd', '3rd', 'OT', 'SO']);
    expect(periodName(4, 5, false)).toBe('2OT');
  });
});
