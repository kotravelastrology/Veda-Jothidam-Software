import type { Metadata } from 'next';
import TithiPravesaView from './TithiPravesaView';

export const metadata: Metadata = {
  title: 'திதி பிரவேசம் (Tithi Pravesha) — Kotravel Vedic Astrology',
  description: 'The annual soli-lunar return: the moment the Moon is again at its birth angle from the Sun in the birth month, by P.V.R. Narasimha Rao\'s two month definitions, with the year lord (the hora lord) and the chart of that moment.',
};

export default function TithiPravesaPage() {
  return <TithiPravesaView />;
}
