export interface DestinationImage {
  url: string;
  alt: string;
  accent: string;
}

interface ImageEntry {
  photo: string;
  alt: string;
  accent: string;
}

const ACCENT = {
  terracotta: '#DF5F3A',
  marigold: '#F2B84B',
  sage: '#9AB6A0',
  sky: '#B7D4E2',
} as const;

const imageUrl = (photo: string) =>
  `https://images.unsplash.com/${photo}?auto=format&fit=crop&w=1200&q=80`;

const DESTINATION_IMAGES: Record<string, ImageEntry> = {
  paris: {
    photo: 'photo-1502602898657-3e91760cbb34',
    alt: 'Eiffel Tower rising above the rooftops of Paris',
    accent: ACCENT.terracotta,
  },
  tokyo: {
    photo: 'photo-1540959733332-eab4deabeeaf',
    alt: 'Neon-lit Tokyo street glowing after dark',
    accent: ACCENT.marigold,
  },
  kyoto: {
    photo: 'photo-1493976040374-85c8e12f0c0e',
    alt: 'Traditional wooden street in Kyoto lined with lanterns',
    accent: ACCENT.sage,
  },
  bali: {
    photo: 'photo-1537996194471-e657df975ab4',
    alt: 'Infinity pool overlooking the jungle in Bali',
    accent: ACCENT.sage,
  },
  dubai: {
    photo: 'photo-1512453979798-5ea266f8880c',
    alt: 'Dubai skyline rising above the desert haze',
    accent: ACCENT.marigold,
  },
  "cox's bazar": {
    photo: 'photo-1476673160081-cf065607f449',
    alt: "Long sandy beach and rolling surf at Cox's Bazar",
    accent: ACCENT.sky,
  },
  sylhet: {
    photo: 'photo-1441974231531-c6227db76b6e',
    alt: 'Green tea hills and forest around Sylhet',
    accent: ACCENT.sage,
  },
  santorini: {
    photo: 'photo-1570077188670-e3a8d69ac5ff',
    alt: 'Whitewashed cliffside village above the Aegean in Santorini',
    accent: ACCENT.sky,
  },
  rome: {
    photo: 'photo-1552832230-c0197dd311b5',
    alt: 'The Colosseum in warm afternoon light, Rome',
    accent: ACCENT.terracotta,
  },
  bangkok: {
    photo: 'photo-1508009603885-50cf7c579365',
    alt: 'Golden temple spires in Bangkok',
    accent: ACCENT.marigold,
  },
  maldives: {
    photo: 'photo-1514282401047-d79a71a590e8',
    alt: 'Overwater villas on turquoise water in the Maldives',
    accent: ACCENT.sky,
  },
  switzerland: {
    photo: 'photo-1530122037265-a5f1f91d3b99',
    alt: 'Alpine peaks and a still lake in Switzerland',
    accent: ACCENT.sky,
  },
  dhaka: {
    photo: 'photo-1583422409516-2895a77efded',
    alt: 'Bustling street life in Dhaka',
    accent: ACCENT.terracotta,
  },
  chattogram: {
    photo: 'photo-1596422846543-75c6fc197f07',
    alt: 'Hills and coastline around Chattogram',
    accent: ACCENT.sage,
  },
  london: {
    photo: 'photo-1513635269975-59663e0ac1ad',
    alt: 'Big Ben and Westminster Bridge in London',
    accent: ACCENT.sky,
  },
  'new york': {
    photo: 'photo-1496442226666-8d4d0e62e6e9',
    alt: 'Manhattan skyline glowing at dusk, New York',
    accent: ACCENT.marigold,
  },
  istanbul: {
    photo: 'photo-1524231757912-21f4fe3a7200',
    alt: 'Hagia Sophia and minarets at sunset in Istanbul',
    accent: ACCENT.terracotta,
  },
};

const DESTINATION_ALIASES: Record<string, string> = {
  coxsbazar: "cox's bazar",
  'cox bazar': "cox's bazar",
  cox: "cox's bazar",
  chittagong: 'chattogram',
  ctg: 'chattogram',
  nyc: 'new york',
  'new york city': 'new york',
  roma: 'rome',
};

const CATEGORY_IMAGES: Record<string, ImageEntry[]> = {
  adventure: [
    {
      photo: 'photo-1551632811-561732d1e306',
      alt: 'Hikers walking along a mountain ridge at sunrise',
      accent: ACCENT.sage,
    },
    {
      photo: 'photo-1533130061792-64b345e4a833',
      alt: 'Climber scaling a sunlit rock face',
      accent: ACCENT.terracotta,
    },
  ],
  cultural: [
    {
      photo: 'photo-1523906834658-6e24ef2386f9',
      alt: 'Canal-side architecture in a historic old town',
      accent: ACCENT.terracotta,
    },
    {
      photo: 'photo-1503220317375-aaad61436b1b',
      alt: 'Traveller taking in the view from a historic quarter',
      accent: ACCENT.marigold,
    },
  ],
  beach: [
    {
      photo: 'photo-1507525428034-b723cf961d3e',
      alt: 'Palm-fringed beach meeting turquoise water',
      accent: ACCENT.sky,
    },
    {
      photo: 'photo-1505118380757-91f5f5632de0',
      alt: 'Quiet shoreline glowing at sunset',
      accent: ACCENT.sky,
    },
  ],
  family: [
    {
      photo: 'photo-1488646953014-85cb44e25828',
      alt: 'Traveller planning a family route with a map',
      accent: ACCENT.marigold,
    },
    {
      photo: 'photo-1476514525535-07fb3b4ae5f1',
      alt: 'Still alpine lake reflecting forested peaks on a family road trip',
      accent: ACCENT.sage,
    },
  ],
  general: [
    {
      photo: 'photo-1469474968028-56623f02e42e',
      alt: 'Sunlit mountain valley opening onto green hills',
      accent: ACCENT.sage,
    },
    {
      photo: 'photo-1476514525535-07fb3b4ae5f1',
      alt: 'Still alpine lake reflecting forested peaks',
      accent: ACCENT.sky,
    },
  ],
  custom: [
    {
      photo: 'photo-1488646953014-85cb44e25828',
      alt: 'Traveller mapping out a custom itinerary',
      accent: ACCENT.terracotta,
    },
    {
      photo: 'photo-1469474968028-56623f02e42e',
      alt: 'Mountain road winding through open country',
      accent: ACCENT.marigold,
    },
  ],
};

const DESTINATION_KEYS = Object.keys(DESTINATION_IMAGES).sort((a, b) => b.length - a.length);

const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

const picture = (entry: ImageEntry): DestinationImage => ({
  url: imageUrl(entry.photo),
  alt: entry.alt,
  accent: entry.accent,
});

function findDestination(destination: string): ImageEntry | null {
  const key = normalize(destination);
  if (!key) return null;

  if (DESTINATION_IMAGES[key]) return DESTINATION_IMAGES[key];

  const aliased = DESTINATION_ALIASES[key];
  if (aliased && DESTINATION_IMAGES[aliased]) return DESTINATION_IMAGES[aliased];

  for (const candidate of DESTINATION_KEYS) {
    if (key.includes(candidate)) return DESTINATION_IMAGES[candidate];
  }
  for (const [alias, target] of Object.entries(DESTINATION_ALIASES)) {
    if (target in DESTINATION_IMAGES && key.includes(alias)) return DESTINATION_IMAGES[target];
  }
  return null;
}

/**
 * Deterministic destination/category image lookup. Matches known destinations by name or alias,
 * then falls back to the category (Adventure, Cultural, Beach, Family, General, Custom), rotating
 * variants via `index` so lists look varied but stay stable across renders.
 */
export function getDestinationImage(
  destination?: string | null,
  category?: string | null,
  index = 0,
): DestinationImage {
  if (destination) {
    const match = findDestination(destination);
    if (match) return picture(match);
  }

  const categoryKey = category ? normalize(category) : '';
  const pool = CATEGORY_IMAGES[categoryKey] ?? CATEGORY_IMAGES.general;
  const slot = Math.abs(Math.trunc(index)) % pool.length;
  return picture(pool[slot]);
}
