export const seasons = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof seasons)[number];

/** Japan's seasons, indexed by Date#getMonth(). The only month-to-season mapping. */
export const seasonByMonth: Season[] = [
  'winter', // Jan
  'winter',
  'spring', // Mar
  'spring',
  'spring',
  'summer', // Jun
  'summer',
  'summer',
  'autumn', // Sep
  'autumn',
  'autumn',
  'winter', // Dec
];
