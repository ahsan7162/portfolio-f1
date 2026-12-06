// The All projects run: every project newest first, by the last year it ran ("to present" runs to
// this year), the flagships ahead of the rest within a year (TEARDOWNS' order; the sort is stable).
// Its place is where it ran, without the status ("Careem, in production" is Careem).
import { TEARDOWNS, type Teardown } from './teardown';

export type Entry = { t: Teardown; year: number; place: string };

const yearOf = (when: string) => (/present/i.test(when) ? new Date().getFullYear() : Math.max(...(when.match(/\d{4}/g) ?? []).map(Number)));

export const RUN: Entry[] = TEARDOWNS.map(t => ({ t, year: yearOf(t.when), place: t.where.split(', in ')[0] }))
  .sort((a, b) => b.year - a.year);

/** Each place once, in run order: its name, where it starts in the run, and how many it holds (one stretch: run.test.ts). */
export const PLACES = [...new Set(RUN.map(e => e.place))].map(name => ({
  name, from: RUN.findIndex(e => e.place === name), n: RUN.filter(e => e.place === name).length,
}));
