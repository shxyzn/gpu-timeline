// Seasonal decorations: which season, time of day and occasion a moment in Korea belongs to, and
// what the home page says about it. Pure functions; times are read in Asia/Seoul.
import {calendarDay} from '../calendar.js';

export const SEASONS = Object.freeze({spring: '봄', summer: '여름', autumn: '가을', winter: '겨울'});
export const DAYPARTS = Object.freeze({dawn: '새벽', day: '낮', dusk: '저녁', night: '밤'});
export const OCCASIONS = Object.freeze({christmas: '크리스마스', newyear: '새해', seollal: '설날', chuseok: '추석'});

// Sunrise and sunset in Seoul on the 15th of each month, minutes after midnight (KST). Days in
// between are interpolated; a few minutes off does not matter for a decoration.
const SUN = [[466, 1059], [443, 1092], [406, 1120], [363, 1147], [329, 1173], [311, 1195],
  [322, 1193], [346, 1164], [371, 1120], [397, 1076], [428, 1042], [455, 1036]];
// How long dawn and dusk last on either side of sunrise and sunset, in minutes.
const TWILIGHT = 40;

const parts = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
// The Korean calendar day and minute of a moment.
export function koreanTime(now = Date.now()) {
  const p = Object.fromEntries(parts.formatToParts(now).map(({type, value}) => [type, value]));
  return {date: `${p.year}-${p.month}-${p.day}`, month: Number(p.month), day: Number(p.day), minute: Number(p.hour) * 60 + Number(p.minute)};
}

export function seasonOf(month) {
  return month >= 3 && month <= 5 ? 'spring' : month >= 6 && month <= 8 ? 'summer' : month >= 9 && month <= 11 ? 'autumn' : 'winter';
}

export function sunTimes(month, day) {
  // Between the 15th of this month and the 15th of the next (or the previous one).
  const after = day >= 15, other = (month - 1 + (after ? 1 : 11)) % 12;
  const weight = after ? (day - 15) / 30 : (15 - day) / 30;
  const [rise, set] = SUN[month - 1], [rise2, set2] = SUN[other];
  return {sunrise: Math.round(rise + (rise2 - rise) * weight), sunset: Math.round(set + (set2 - set) * weight)};
}

export function daypartOf(minute, month, day) {
  const {sunrise, sunset} = sunTimes(month, day);
  if (minute >= sunrise - TWILIGHT && minute < sunrise + TWILIGHT) return 'dawn';
  if (minute >= sunrise + TWILIGHT && minute < sunset - TWILIGHT) return 'day';
  if (minute >= sunset - TWILIGHT && minute < sunset + TWILIGHT) return 'dusk';
  return 'night';
}

// Days of the year that get their own decoration. Lunar holidays come from the confirmed
// holiday list (../calendar.js), so they follow the real dates.
export function occasionOf(month, day, holiday = null) {
  if (month === 12 && day <= 26) return 'christmas';
  if ((month === 12 && day === 31) || (month === 1 && day <= 2)) return 'newyear';
  if (holiday && holiday.includes('설날')) return 'seollal';
  if (holiday && holiday.includes('추석')) return 'chuseok';
  return null;
}

const SEASON_LINES = {
  spring: '벚꽃이 피는 계절이에요. 오늘도 좋은 하루 보내세요.',
  summer: '더운 날씨예요. 서버도 사람도 시원하게 지내요.',
  autumn: '단풍이 물드는 계절이에요. 오늘도 좋은 하루 보내세요.',
  winter: '추운 날씨예요. 따뜻하게 입고 다니세요.',
};
export function greetingOf({season, daypart, occasion, month, day}) {
  if (occasion === 'christmas') {
    if (month === 12 && (day === 24 || day === 25)) return '메리 크리스마스! 따뜻한 연말 보내세요.';
    if (day < 24) return `크리스마스까지 ${25 - day}일 남았어요.`;
  }
  if (occasion === 'newyear') return month === 12 ? '올 한 해도 수고 많으셨어요. 새해 복 많이 받으세요.' : '새해 복 많이 받으세요. 올해도 잘 부탁드려요.';
  if (occasion === 'seollal') return '즐거운 설 연휴 보내세요.';
  if (occasion === 'chuseok') return '풍성한 한가위 보내세요.';
  if (daypart === 'dawn') return '이른 시간이에요. 오늘도 힘내세요.';
  if (daypart === 'dusk') return '오늘 하루도 수고 많으셨어요.';
  if (daypart === 'night') return '늦은 시간까지 수고 많으세요. 무리하지 마세요.';
  return SEASON_LINES[season];
}

// What to draw now. `choice` is what this browser picked: a season and a time of day, each
// 'auto' or a fixed value, whether decorations move at all, and whether the page background
// (sky, scenery beside the content, falling particles, lights) is decorated.
export const DEFAULT_CHOICE = Object.freeze({season: 'auto', daypart: 'auto', motion: true, backdrop: true});
export function readChoice(value) {
  const choice = value && typeof value === 'object' ? value : {};
  return {
    season: choice.season === 'auto' || Object.hasOwn(SEASONS, choice.season) ? choice.season : 'auto',
    daypart: choice.daypart === 'auto' || Object.hasOwn(DAYPARTS, choice.daypart) ? choice.daypart : 'auto',
    motion: choice.motion !== false,
    backdrop: choice.backdrop !== false,
  };
}
export function decorState(now = Date.now(), choice = DEFAULT_CHOICE) {
  const picked = readChoice(choice), time = koreanTime(now);
  const realSeason = seasonOf(time.month), realDaypart = daypartOf(time.minute, time.month, time.day);
  const season = picked.season === 'auto' ? realSeason : picked.season;
  const daypart = picked.daypart === 'auto' ? realDaypart : picked.daypart;
  // An occasion belongs to the real calendar: it shows only while the season is left to it.
  const occasion = picked.season === 'auto' ? occasionOf(time.month, time.day, calendarDay(now)?.holiday) : null;
  const state = {season, daypart, occasion, motion: picked.motion, backdrop: picked.backdrop, choice: picked, month: time.month, day: time.day, date: time.date};
  return {...state, label: `${SEASONS[season]} · ${DAYPARTS[daypart]}`, greeting: greetingOf(state)};
}
