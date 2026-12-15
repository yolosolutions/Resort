export const GST_RATE = 0.18;

export const SUITES = [
  {
    slug: 'garden-courtyard-suite',
    category: 'suites',
    categoryLabel: 'Suites',
    name: 'Garden Courtyard Suite',
    badge: '52 Sq M · Ground Level',
    sizeSqM: 52,
    maxGuests: 2,
    bedding: 'King Carved Teak Canopy',
    rate: 18500,
    shortDesc:
      'Tall heritage shutters open onto a shaded private veranda framed by frangipani, hand-trowelled lime walls, and cane seating.',
    longDesc:
      'Restored with breathable Tamil lime plaster and French louvered teak doors, the Garden Courtyard Suite opens directly onto a tranquil private veranda. Wake to dappled tropical light, birdsong, and single-origin South Indian filter coffee.',
    highlights: ['Private Veranda', 'Heritage Shutters', 'Breakfast Included'],
    amenities: [
      '52 sq m indoor-outdoor footprint',
      'Private frangipani garden veranda',
      'Hand-trowelled lime plaster & cool sandstone floors',
      'Bespoke cane & Burma teak furnishings',
      'Complimentary breakfast at Le Jardin & Spice',
      'Artisanal Pondicherry bath botanicals',
    ],
    gallery: [
      { src: '/assets/suite-garden.jpg', caption: 'Garden Courtyard Suite — Teak Canopy & Louvered Shutters' },
      { src: '/assets/sanctuary-arch.jpg', caption: 'Private Veranda Opening to the Tropical Colonnade' },
      { src: '/assets/dining-jardin.jpg', caption: 'Complimentary Morning Table at Le Jardin & Spice' },
    ],
  },
  {
    slug: 'luna-plunge-pool-villa',
    category: 'villas',
    categoryLabel: 'Pool Villas',
    name: 'Luna Plunge Pool Villa',
    badge: '84 Sq M · Private Courtyard',
    sizeSqM: 84,
    maxGuests: 3,
    bedding: 'King Four-Poster + Daybed',
    rate: 29000,
    shortDesc:
      'Designed for nocturnal stillness, featuring a private moonlit stone plunge pool, brass outdoor rain shower, and walled tropical garden.',
    longDesc:
      'Our signature nocturnal sanctuary. Enclosed within warm terracotta-lime courtyard walls, the Luna Plunge Pool Villa centres around a heated stone plunge pool illuminated softly after dusk, paired with a hammered-brass outdoor rain shower.',
    highlights: ['Moonlit Plunge Pool', 'Outdoor Rain Shower', 'Private Butler'],
    amenities: [
      '84 sq m private walled courtyard villa',
      'Heated moonlit stone plunge pool',
      'Hammered-brass outdoor rain shower',
      'Dedicated 24-hour courtyard butler',
      'Complimentary evening turndown with vetiver mist',
      'Breakfast in-villa or at Le Jardin & Spice',
    ],
    gallery: [
      { src: '/assets/villa-plunge.jpg', caption: 'Luna Plunge Pool Villa — Private Twilight Courtyard' },
      { src: '/assets/hero-courtyard.jpg', caption: 'Nocturnal Limestone Reflections & Lantern Glow' },
      { src: '/assets/spa-ayurveda.jpg', caption: 'Private In-Villa Vetiver & Sea-Salt Rituals' },
    ],
  },
  {
    slug: 'sea-breeze-heritage-residence',
    category: 'residences',
    categoryLabel: 'Heritage Residences',
    name: 'Sea-Breeze Heritage Residence',
    badge: '128 Sq M · Upper Heritage Wing',
    sizeSqM: 128,
    maxGuests: 4,
    bedding: '2 Bedrooms · Coastal Loggia',
    rate: 42000,
    shortDesc:
      'Our flagship upper-floor residence with a panoramic Bay of Bengal terrace, arched sandstone loggia, and bespoke teak furnishings.',
    longDesc:
      'Occupying the upper corner of our 19th-century French Quarter wing, the Sea-Breeze Heritage Residence commands uninterrupted views across Promenade Beach and the Bay of Bengal through sheer linen-draped sandstone arches.',
    highlights: ['Panoramic Sea Terrace', 'Bespoke Furnishings', 'Sunset Aperitif'],
    amenities: [
      '128 sq m two-bedroom heritage wing residence',
      'Private panoramic Bay of Bengal terrace & loggia',
      'Separate salon & coastal dining alcove',
      'Complimentary sunset aperitif at Nocturne Lounge',
      'Priority late check-out & private concierge',
      'Curated Pondicherry library & vinyl listening corner',
    ],
    gallery: [
      { src: '/assets/residence-seabreeze.jpg', caption: 'Sea-Breeze Heritage Residence — Panoramic Coastal Terrace' },
      { src: '/assets/lounge-nocturne.jpg', caption: 'Evening Sea-Breeze Aperitifs Overlooking the Bay' },
      { src: '/assets/cycling-whitetown.jpg', caption: 'Private Dawn Promenade & White Town Access' },
    ],
  },
];

export const ADDONS = [
  {
    id: 'airport-transfer',
    name: 'Pondicherry Airport / Station Transfer',
    desc: 'Private chauffeur-driven sedan from Pondicherry (PNY) or Chennai (MAA) arrival.',
    price: 3500,
    tag: 'One-Time Transfer',
  },
  {
    id: 'nocturne-dinner',
    name: 'Moonlit Rooftop Dinner at Nocturne',
    desc: 'Four-course coastal Franco-Tamil tasting menu for two under brass lanterns.',
    price: 6500,
    tag: 'For Two Guests',
  },
  {
    id: 'ayurveda-spa',
    name: 'Sea-Salt Ayurveda Spa Ritual',
    desc: '75-minute warm sesame abhyanga and Marakkanam sea-salt scrub in our stone pavilion.',
    price: 4800,
    tag: '75 Min Session',
  },
];

export const EXPERIENCES = [
  {
    index: '01 · Coastal Gastronomy',
    kicker: 'Courtyard Dining · 7:30 AM – 10:30 PM',
    title: '“Le Jardin & Spice” Coastal Franco-Tamil Dining',
    desc: 'Wood-fired Coromandel catch, saffron bouillabaisse, and heirloom Tamil spices served beneath a candlelit bougainvillea pergola.',
    details: 'Menus shift daily with the morning catch from Veerampattinam harbour, paired with organic greens from our Auroville partner farms.',
    image: '/assets/dining-jardin.jpg',
    alt: 'Le Jardin and Spice candlelit limestone courtyard dining table under bougainvillea',
  },
  {
    index: '02 · Evening Ritual',
    kicker: 'Rooftop Bar · 6:00 PM – Midnight',
    title: '“Nocturne” Rooftop Moonlit Lounge',
    desc: 'Botanical infusions of vetiver, kokum, and French aperitifs poured beside brushed-brass lanterns as the Bay of Bengal glows silver.',
    details: 'Zero-proof botanical elixirs, aged French brandies, and low-lit limestone banquettes designed for unhurried conversation.',
    image: '/assets/lounge-nocturne.jpg',
    alt: 'Nocturne Rooftop Moonlit Lounge overlooking the ocean under a crescent moon',
  },
  {
    index: '03 · Wellness Sanctuary',
    kicker: 'Private Pavilions · 9:00 AM – 8:00 PM',
    title: 'Ayurveda & Sea-Salt Spa Rituals',
    desc: 'Warm sesame abhyanga, Marakkanam sea-salt scrubs, and jasmine poultice therapies in quiet limestone-screened treatment rooms.',
    details: 'Each ritual concludes with herbal hibiscus infusion in our shaded frangipani courtyard.',
    image: '/assets/spa-ayurveda.jpg',
    alt: 'Ayurveda and Sea-Salt Spa pavilion with hammered brass bowls and jasmine',
  },
  {
    index: '04 · Local Immersion',
    kicker: 'Guided Morning Departures · 6:00 AM',
    title: 'Guided White Town Cycling & Sunrise Promenade Walks',
    desc: 'Pedal past ochre colonial villas at first light with our resident historian, ending with single-origin South Indian filter coffee by the sea.',
    details: 'Vintage cream bicycles, brass bells, and curated stops at hidden Franco-Tamil heritage courtyards.',
    image: '/assets/cycling-whitetown.jpg',
    alt: 'Vintage cream bicycles on a golden-hour cobblestone street in Pondicherry White Town',
  },
];

export const TESTIMONIALS = [
  {
    quote: '“Waking up behind louvered teak shutters to jasmine and the sound of the Bay of Bengal felt worlds away from Bengaluru—yet effortless to reach.”',
    author: 'Ananya & Vikram Rao',
    meta: 'Bengaluru · Luna Plunge Pool Villa',
  },
  {
    quote: '“The architectural restraint is rare. Candlelight on lime plaster at Le Jardin & Spice, followed by a quiet drink at Nocturne, made our Pondicherry stay unforgettable.”',
    author: 'Claire Delacroix',
    meta: 'Paris · Sea-Breeze Heritage Residence',
  },
  {
    quote: '“Cycling through White Town at 6 AM with their historian and returning to a cool sea-salt Ayurvedic ritual—this is coastal India at its most refined.”',
    author: 'Rohan Mehta',
    meta: 'Mumbai · Garden Courtyard Suite',
  },
];

export function formatINR(amount) {
  return '₹' + Math.round(Number(amount || 0)).toLocaleString('en-IN');
}

export function calcNights(checkIn, checkOut) {
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 3;
  const diff = Math.round((end - start) / 86400000);
  return Math.max(1, Math.min(30, diff));
}

export function defaultDates() {
  const today = new Date();
  const d1 = new Date(today);
  d1.setDate(today.getDate() + 14);
  const d2 = new Date(d1);
  d2.setDate(d1.getDate() + 3);
  const fmt = (d) => d.toISOString().split('T')[0];
  return { checkIn: fmt(d1), checkOut: fmt(d2) };
}
