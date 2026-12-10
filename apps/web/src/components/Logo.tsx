import { Image } from '@mozabes/ygg-ui';
import { team } from '@ygg-nhl/shared';

/**
 * A team's logo at `size` px, with the version drawn for dark backgrounds under a dark theme.
 * Files: public/logos/<ABBR>.webp and <ABBR>-dark.webp (192 px, from ESPN's logo CDN).
 */
export function Logo({ abbr, size = 32 }: { abbr: string; size?: number }) {
  const t = team(abbr);
  return <Image src={`/logos/${abbr}.webp`} darkSrc={`/logos/${abbr}-dark.webp`} alt={t ? `${t.city} ${t.name}` : abbr} fit="contain" ratio={1} width={size} height={size} style={{ width: size, flex: 'none' }} />;
}
