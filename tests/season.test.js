import test from 'node:test';
import assert from 'node:assert/strict';
import {SEASONS, koreanTime, seasonOf, sunTimes, daypartOf, occasionOf, greetingOf, readChoice, decorState} from '../dist/test-server/season-model.js';

const kst = text => Date.parse(text + '+09:00');

test('seasons follow the Korean calendar month', () => {
  assert.deepEqual([1, 2, 3, 5, 6, 8, 9, 11, 12].map(seasonOf), ['winter', 'winter', 'spring', 'spring', 'summer', 'summer', 'autumn', 'autumn', 'winter']);
  assert.deepEqual(Object.keys(SEASONS), ['spring', 'summer', 'autumn', 'winter']);
  // 15:30 UTC on the last day of February is already March in Seoul.
  assert.deepEqual(koreanTime(Date.parse('2027-02-28T15:30:00Z')), {date: '2027-03-01', month: 3, day: 1, minute: 30});
  assert.equal(decorState(Date.parse('2027-02-28T15:30:00Z')).season, 'spring');
});

test('the time of day follows sunrise and sunset in Seoul', () => {
  // The table holds the 15th; days in between move smoothly towards the neighbouring month.
  assert.deepEqual(sunTimes(12, 15), {sunrise: 455, sunset: 1036});
  assert.deepEqual(sunTimes(6, 15), {sunrise: 311, sunset: 1195});
  const early = sunTimes(12, 7), late = sunTimes(12, 31);
  assert.ok(early.sunrise < 455 && late.sunrise > 455 && late.sunrise < 466, 'between November and January');
  assert.equal(sunTimes(1, 1).sunrise, Math.round(466 + (455 - 466) * 14 / 30));
  // A December afternoon, the evening, the night and the morning.
  const at = text => decorState(kst(text)).daypart;
  assert.deepEqual(['2026-12-07T14:48', '2026-12-07T17:00', '2026-12-07T22:00', '2026-12-07T07:30', '2026-12-07T04:00'].map(at), ['day', 'dusk', 'night', 'dawn', 'night']);
  // In June it is still light at 19:00, evening at 19:30, and day again before six.
  assert.deepEqual(['2027-06-15T19:00', '2027-06-15T19:30', '2027-06-15T21:00', '2027-06-15T05:30', '2027-06-15T06:00'].map(at), ['day', 'dusk', 'night', 'dawn', 'day']);
  assert.equal(daypartOf(455 + 40, 12, 15), 'day');
  assert.equal(daypartOf(455 + 39, 12, 15), 'dawn');
});

test('occasions: December is Christmas, the turn of the year, and the lunar holidays', () => {
  assert.deepEqual([[12, 1], [12, 25], [12, 26], [12, 27], [12, 31], [1, 1], [1, 2], [1, 3]].map(([m, d]) => occasionOf(m, d)),
    ['christmas', 'christmas', 'christmas', null, 'newyear', 'newyear', 'newyear', null]);
  assert.equal(occasionOf(2, 7, '설날'), 'seollal');
  assert.equal(occasionOf(9, 24, '추석 연휴'), 'chuseok');
  assert.equal(occasionOf(10, 3, '개천절'), null);
  // The lunar dates come from the confirmed holiday list.
  assert.deepEqual([decorState(kst('2027-02-07T12:00')).occasion, decorState(kst('2026-09-25T12:00')).occasion], ['seollal', 'chuseok']);
});

test('the greeting says what the day is', () => {
  const at = text => decorState(kst(text)).greeting;
  assert.equal(at('2026-12-07T14:00'), '크리스마스까지 18일 남았어요.');
  assert.equal(at('2026-12-23T23:00'), '크리스마스까지 2일 남았어요.');
  assert.equal(at('2026-12-24T09:00'), '메리 크리스마스! 따뜻한 연말 보내세요.');
  assert.match(at('2026-12-31T12:00'), /올 한 해도 수고 많으셨어요/);
  assert.match(at('2027-01-01T12:00'), /^새해 복 많이 받으세요/);
  assert.equal(at('2027-02-07T12:00'), '즐거운 설 연휴 보내세요.');
  assert.equal(at('2027-04-05T13:00'), '벚꽃이 피는 계절이에요. 오늘도 좋은 하루 보내세요.');
  assert.equal(at('2027-04-05T23:00'), '늦은 시간까지 수고 많으세요. 무리하지 마세요.');
  assert.equal(greetingOf({season: 'autumn', daypart: 'dusk', occasion: null}), '오늘 하루도 수고 많으셨어요.');
});

test('a chosen season or time of day wins over the clock; occasions stay with the real calendar', () => {
  const now = kst('2026-12-07T14:48');
  const summerNight = decorState(now, {season: 'summer', daypart: 'night'});
  assert.deepEqual([summerNight.season, summerNight.daypart, summerNight.occasion, summerNight.label], ['summer', 'night', null, '여름 · 밤']);
  const autoSeason = decorState(now, {season: 'auto', daypart: 'night'});
  assert.deepEqual([autoSeason.season, autoSeason.daypart, autoSeason.occasion], ['winter', 'night', 'christmas']);
  // Whatever a browser kept is checked before it is used.
  assert.deepEqual(readChoice({season: 'monsoon', daypart: 42, motion: 'no', backdrop: 0}), {season: 'auto', daypart: 'auto', motion: true, backdrop: true});
  assert.deepEqual(readChoice(null), {season: 'auto', daypart: 'auto', motion: true, backdrop: true});
  assert.deepEqual(readChoice({season: 'spring', daypart: 'dawn', motion: false, backdrop: false}), {season: 'spring', daypart: 'dawn', motion: false, backdrop: false});
  assert.deepEqual([decorState(now, {motion: false}).motion, decorState(now).backdrop, decorState(now, {backdrop: false}).backdrop], [false, true, false]);
});
