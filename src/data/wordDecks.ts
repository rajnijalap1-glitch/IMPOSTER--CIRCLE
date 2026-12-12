export interface WordCategory {
  id: string;
  name: string;
  words: string[];
}

export const WORD_CATEGORIES: WordCategory[] = [
  {
    id: 'mix',
    name: 'All Party Mix',
    words: [],
  },
  {
    id: 'food',
    name: 'Street Food & Chai',
    words: [
      'Pani Puri',
      'Vada Pav',
      'Samosa',
      'Masala Chai',
      'Momos',
      'Biryani',
      'Jalebi',
      'Butter Chicken',
      'Masala Dosa',
      'Maggi',
      'Chole Bhature',
      'Kulfi',
      'Pav Bhaji',
      'Pakora',
      'Gulab Jamun',
      'Lassi',
    ],
  },
  {
    id: 'bollywood',
    name: 'Movies & Cinema',
    words: [
      'Shah Rukh Khan',
      '3 Idiots',
      'Popcorn',
      'Red Carpet',
      'Interval',
      'Sholay',
      'Trailer',
      'Clapperboard',
      'Soundtrack',
      'Blockbuster',
      'Stunt Double',
      'Ticket Counter',
      'Front Row',
      'Plot Twist',
    ],
  },
  {
    id: 'hangouts',
    name: 'Hangouts & Places',
    words: [
      'Goa Beach',
      'Metro Station',
      'Hostel Room',
      'Wedding Mandap',
      'Chai Tapri',
      'Cinema Hall',
      'Hill Station',
      'Airport Lounge',
      'Rooftop Terrace',
      'Train Window',
      'Night Market',
      'College Canteen',
      'Bonfire Camp',
      'Amusement Park',
    ],
  },
  {
    id: 'everyday',
    name: 'Daily Objects & Tech',
    words: [
      'Power Bank',
      'Earphones',
      'Ceiling Fan',
      'Pressure Cooker',
      'Alarm Clock',
      'Umbrella',
      'Sunglasses',
      'Passport',
      'Remote Control',
      'Water Bottle',
      'Backpack',
      'Selfie Stick',
      'Bluetooth Speaker',
      'Helmet',
    ],
  },
  {
    id: 'sports',
    name: 'Sports & Games',
    words: [
      'Cricket Bat',
      'Ludo Dice',
      'Penalty Kick',
      'Chess Queen',
      'Badminton',
      'Carrom Board',
      'Super Over',
      'Goalkeeper',
      'Trophy',
      'Stadium',
      'Table Tennis',
      'Hide and Seek',
      'Tug of War',
      'Bulls Eye',
    ],
  },
  {
    id: 'nature',
    name: 'Animals & Nature',
    words: [
      'Peacock',
      'Penguin',
      'Elephant',
      'Chameleon',
      'Firefly',
      'Waterfall',
      'Coconut Tree',
      'Monsoon Rain',
      'Rainbow',
      'Dolphin',
      'Honeybee',
      'Snowfall',
      'Cactus',
      'Full Moon',
    ],
  },
];

export function pickRandomWord(
  categoryId: string,
  usedWords: Set<string>,
): { word: string; categoryName: string } {
  const pool: { word: string; categoryName: string }[] = [];
  if (categoryId === 'mix') {
    for (const cat of WORD_CATEGORIES) {
      if (cat.id === 'mix') continue;
      for (const word of cat.words) {
        pool.push({ word, categoryName: cat.name });
      }
    }
  } else {
    const found = WORD_CATEGORIES.find((c) => c.id === categoryId) ?? WORD_CATEGORIES[1];
    for (const word of found.words) {
      pool.push({ word, categoryName: found.name });
    }
  }

  let available = pool.filter((item) => !usedWords.has(item.word));
  if (available.length === 0) {
    usedWords.clear();
    available = pool;
  }
  const idx = Math.floor(Math.random() * available.length);
  const chosen = available[idx];
  usedWords.add(chosen.word);
  return chosen;
}
