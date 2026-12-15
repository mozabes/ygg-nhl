import { SportsApp } from '@mozabes/ygg-sports/ui';
import { Masthead } from './components/Masthead';
import { league } from './league';

export function App() {
  return <SportsApp league={league} masthead={<Masthead />} />;
}
