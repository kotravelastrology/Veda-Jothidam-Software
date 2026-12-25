import type { Metadata } from 'next';
import PadaSaramView from './PadaSaramView';

export const metadata: Metadata = {
  title: 'கோள்களின் பாத சாரம் — Kotravel Vedic Astrology',
};

export default function PadaSaramPage() {
  return <PadaSaramView />;
}
