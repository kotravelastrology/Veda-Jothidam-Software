import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import IntentView from './IntentView';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { INTENTS } = require('../../../src/navigation/intents');

export function generateStaticParams() {
  return INTENTS.map((i: { key: string }) => ({ key: i.key }));
}

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }): Promise<Metadata> {
  const { key } = await params;
  const it = INTENTS.find((i: { key: string }) => i.key === key);
  return it ? { title: `${it.ta} (${it.en}) — Kotravel Vedic Astrology`, description: it.askEn } : {};
}

export default async function IntentPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!INTENTS.some((i: { key: string }) => i.key === key)) notFound();
  return <IntentView intentKey={key} />;
}
