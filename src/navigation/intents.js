/**
 * The six things a person comes to the program to do (docs/REDESIGN-2027.md, 3.1). Each is a question in the visitor's own words, a few
 * pages to start with (`featured`), and the home-page sections (homeSections.js) that belong under it. The sections stay the full list of
 * pages; this layer only answers "where do I start". Every section belongs to exactly one intent or to `LEARNING` (the books), so no
 * page is lost; test-intents.js checks it.
 */

/** @typedef {{ key: string, icon: string, ta: string, en: string, ask: string, askEn: string, tone: 'saffron'|'indigo'|'teal'|'rose', featured: string[], sections: string[] }} Intent */

/** @type {Intent[]} */
const INTENTS = [
  {
    key: 'today', icon: '🌅', ta: 'இன்று', en: 'Today', tone: 'saffron',
    ask: 'இன்று என்ன நாள்? இப்போது கிரகங்கள் எங்கே?', askEn: 'What is today, and where are the planets now?',
    featured: ['/nallaneram', '/tamil-calendar', '/animated-transits', '/saturn-transit'],
    sections: ['transit'],
  },
  {
    key: 'chart', icon: '🪔', ta: 'ஜாதகம்', en: 'Chart', tone: 'indigo',
    ask: 'ஒருவரின் ஜாதகம் என்ன சொல்கிறது? தசை எது?', askEn: "What does a person's chart show, and which dasha runs?",
    featured: ['/worksheet', '/report', '/dasha-timeline', '/divisional-charts'],
    sections: ['birth', 'dasha', 'annual'],
  },
  {
    key: 'match', icon: '💞', ta: 'பொருத்தம்', en: 'Matching', tone: 'rose',
    ask: 'இருவர் பொருந்துகிறார்களா?', askEn: 'Are two people well matched?',
    featured: ['/porutham', '/mangala-dosha'],
    sections: ['match'],
  },
  {
    key: 'muhurta', icon: '🕉️', ta: 'முகூர்த்தம்', en: 'Muhurta', tone: 'teal',
    ask: 'ஒரு காரியத்தை எப்போது செய்யலாம்?', askEn: 'When can an undertaking be started?',
    featured: ['/muhurta', '/muhurta-stars', '/nallaneram', '/kp-lucky-time'],
    sections: ['muhurta'],
  },
  {
    key: 'question', icon: '❓', ta: 'கேள்வி', en: 'Question', tone: 'saffron',
    ask: 'ஒரு கேள்விக்கு நூல்கள் என்ன கூறுகின்றன?', askEn: 'What do the books say to a question asked now?',
    featured: ['/kelvi', '/kp-horary', '/jamakkol', '/gemstones'],
    sections: ['kp', 'prashna'],
  },
  {
    key: 'office', icon: '🗂️', ta: 'அலுவலகம்', en: 'Practice', tone: 'indigo',
    ask: 'வாடிக்கையாளர், அறிக்கை, அச்சு', askEn: 'Clients, reports and printing',
    featured: ['/client-management', '/book', '/print', '/settings'],
    sections: ['office'],
  },
];

/** The sections that are not an intent of their own: the books and the learning pages, offered under every page's source panel. */
const LEARNING = ['books'];

/** The intent a home-page section belongs to, or null (the learning sections). */
function intentOfSection(sectionKey, intents = INTENTS) {
  return intents.find((i) => i.sections.includes(sectionKey)) ?? null;
}

module.exports = { INTENTS, LEARNING, intentOfSection };
