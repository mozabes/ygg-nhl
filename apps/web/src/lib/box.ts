/**
 * Player columns to show for each box-score group, by the source's labels, with the heading to
 * print. Everything else the source sends stays in the stored data.
 */
const SKATERS: [string, string][] = [['G', 'G'], ['A', 'A'], ['+/-', '+/-'], ['S', 'SOG'], ['HT', 'HIT'], ['BS', 'BLK'], ['FO%', 'FO%'], ['PIM', 'PIM'], ['TOI', 'TOI']];
const GOALIES: [string, string][] = [['SA', 'SA'], ['GA', 'GA'], ['SV', 'SV'], ['SV%', 'SV%'], ['TOI', 'TOI'], ['PIM', 'PIM']];

export const columnsFor = (group: string): [string, string][] => (/goal/i.test(group) ? GOALIES : SKATERS);

/** Starters are drawn above a rule, the rest below it. Hockey lists everyone together. */
export const SPLIT_STARTERS = false;
