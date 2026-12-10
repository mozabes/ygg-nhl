import { createHighlightSync } from '@mozabes/ygg-sports/server';
import { CHANNEL_ID, addDays, easternDay, matchHighlight } from '@ygg-nhl/shared';
import { oldestMissingHighlightDay, saveHighlight, uploads } from './db';
import { env } from './env';
import { quota } from './quota';

/** Matches every stored upload to games. Local only, no API calls, so it is safe to run often. */
export function matchStored(): number {
  let n = 0;
  for (const u of uploads.all()) {
    const m = matchHighlight(u.title);
    if (!m) continue;
    // Titles normally carry the game's date. If not, the game ended the day it was posted
    // (Eastern) or the day before (late games are posted after midnight).
    const days = m.day ? [m.day] : [easternDay(u.published), addDays(easternDay(u.published), -1)];
    if (days.some((day) => saveHighlight({ ...m, day }, u))) n++;
  }
  return n;
}

const sync = createHighlightSync({
  channelId: CHANNEL_ID,
  apiKey: env.YOUTUBE_API_KEY,
  quota,
  uploads,
  matchStored,
  oldestMissingDay: oldestMissingHighlightDay,
});

/** Newest uploads: the uploads playlist with an API key (paging while all are new), else the public feed. */
export const syncRecentHighlights = sync.syncRecent;
/** With an API key: walks the uploads playlist back to the oldest finished game missing highlights. */
export const backfillHighlights = sync.backfill;
