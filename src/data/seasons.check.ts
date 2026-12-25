// Run: node src/data/seasons.check.ts
import assert from 'node:assert/strict';
import { seasonByMonth } from './seasons.ts';

const months = {
  spring: [3, 4, 5],
  summer: [6, 7, 8],
  autumn: [9, 10, 11],
  winter: [12, 1, 2],
};
assert.equal(seasonByMonth.length, 12);
for (const [season, list] of Object.entries(months))
  for (const m of list) assert.equal(seasonByMonth[new Date(2026, m - 1, 1).getMonth()], season, `month ${m}`);
console.log('seasons ok');
