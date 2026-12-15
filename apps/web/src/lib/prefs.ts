import { createPrefs } from '@mozabes/ygg-sports/web';
import type { ServiceId } from '@ygg-nhl/shared';

/** Followed teams, TV market and services. Kept in this browser only: no accounts. */
export const prefs = createPrefs<ServiceId>('ygg-nhl:prefs');
export const { usePrefs } = prefs;
