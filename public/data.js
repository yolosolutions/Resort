export const GST_RATE = 0.18;

export const PROPERTY = {
  name: 'Luna Park & Resort',
  tagline1: 'Relax. Refresh. Reconnect.',
  tagline2: 'Where Peace Meets Comfort. Stay. Relax. Reconnect.',
  location: 'Near Auroville, Pondicherry · Minutes from Auro Beach',
  totalRooms: 11,
  phones: ['9790718207', '7358281898', '7338967338'],
  primaryPhone: '9790718207',
  website: 'www.thelunapark.com',
};

export const SUITES = [
  {
    slug: 'vintage-room',
    category: 'all',
    categoryLabel: '11 Rooms Available',
    name: 'Luna Park Vintage Room',
    badge: '11 Rooms Available · Uniform Category',
    sizeSqM: 36,
    maxGuests: 3,
    bedding: 'Queen / King Vintage Teak Bed',
    rate: 3800,
    shortDesc:
      'Neat, spacious vintage-charm room near Auroville and Auro Beach, with complimentary bottled water, breakfast, and clean swimming pool access.',
    longDesc:
      'All 11 rooms at Luna Park & Resort share the same thoughtful vintage-charm design—neat, spacious, and spotless, with a comfortable bed, complimentary bottled drinking water, morning breakfast, and direct access to our clean swimming pool.',
    highlights: ['Complimentary Breakfast', 'Bottled Water', 'Clean Pool Access'],
    amenities: [
      'Spacious, spotless vintage-styled interior',
      'Complimentary morning breakfast included',
      'Complimentary bottled drinking water',
      'Comfortable bed & crisp linens',
      'Direct access to the clean swimming pool',
      'Peaceful, child-friendly environment',
    ],
    gallery: [
      { src: '/assets/real-room-1.jpg', caption: 'Luna Park Vintage Room — Neat, Spacious & Calm' },
      { src: '/assets/real-room-2.jpg', caption: 'Teak Louvered Door & Crisp Vintage Interiors' },
      { src: '/assets/real-pool.jpg', caption: 'Clean, Well-Maintained Swimming Pool' },
    ],
  },
];

export const ADDONS = [
  {
    id: 'rental-bike',
    name: 'Rental Bike (Full Day)',
    desc: 'Convenient on-site / nearby rental bike for exploring Auroville, Auro Beach, and Pondicherry.',
    price: 500,
    tag: 'Per Day',
  },
  {
    id: 'outdoor-dinner',
    name: 'Outdoor Courtyard Dinner',
    desc: 'Relaxed evening meal for two at our single open-air outdoor dining space.',
    price: 1200,
    tag: 'For Two Guests',
  },
  {
    id: 'early-checkin',
    name: 'Early Check-In & Pool Access',
    desc: 'Priority 11:00 AM room check-in with immediate access to the clean swimming pool.',
    price: 800,
    tag: 'Subject to Availability',
  },
];

export const EXPERIENCES = [
  {
    index: '01 · Outdoor Dining',
    kicker: '1 Outdoor Dining Space · Open-Air',
    title: 'Peaceful Outdoor Courtyard Dining',
    desc: 'Enjoy complimentary breakfast and relaxed meals in our single open-air outdoor dining space surrounded by greenery.',
    details: 'Note: Remaining and other property areas are given up, keeping the resort focused on our 11 rooms, 1 outdoor dining space, and swimming pool.',
    image: '/assets/real-dining-1.jpg',
    alt: 'Outdoor dining space at Luna Park and Resort near Auroville',
  },
  {
    index: '02 · Swimming Pool',
    kicker: 'Clean & Neat Pool · Family-Friendly',
    title: 'Crystal-Clear Swimming Pool',
    desc: 'Unwind in our clean, well-maintained swimming pool—consistently praised by families for its neatness and clear water.',
    details: 'Open daily for in-house guests, steps from all 11 vintage-charm rooms.',
    image: '/assets/real-pool.jpg',
    alt: 'Clean swimming pool at Luna Park and Resort',
  },
  {
    index: '03 · Rental Bikes',
    kicker: 'On-Site & Nearby Mobility',
    title: 'Rental Bikes for Auroville & Auro Beach',
    desc: 'Convenient rental bikes available on-site or nearby so you can ride effortlessly to Auro Beach, Auroville, and Pondicherry.',
    details: 'Add a full-day rental bike directly during online room checkout.',
    image: '/assets/real-dining-2.jpg',
    alt: 'Courtyard and pool view at Luna Park and Resort',
  },
  {
    index: '04 · Coastal Escape',
    kicker: 'Minutes from Auro Beach',
    title: 'Auroville & Auro Beach Proximity',
    desc: 'Located near Auroville, Pondicherry and just minutes from Auro Beach—ideal for families, couples, and solo travelers.',
    details: 'Calm, child-friendly grounds with smooth check-in and warm hospitality.',
    image: '/assets/real-colonnade.jpg',
    alt: 'Evening courtyard calm at Luna Park and Resort',
  },
];

export const TESTIMONIALS = [
  {
    quote:
      '“I recently stayed at this resort and had an absolutely wonderful experience. From the moment I arrived, the staff made me feel genuinely welcomed. The check-in process was smooth and quick. The swimming pool was clean and neat. The room itself was spacious, spotless, and beautifully decorated. The bed was incredibly comfortable, and I appreciated the little touches like complimentary bottled water and breakfast too.... And loving the vintage style resort.”',
    author: 'Deeshitha SJ · 5/5 on Google (9 months ago)',
    meta: 'Holiday | Family · Rooms 5.0 · Service 5.0 · Location 4.0 · Child-friendly · Great value',
  },
  {
    quote:
      '“We booked the hotel for a day, very neat and clean room especially the pool water is very clean.. We really had a pleasant time staying there with family.. Thank you so much for the esteemed services!!”',
    author: 'Hema Priya · 5/5',
    meta: 'Family Stay · Clean Rooms & Pool',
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
  d1.setDate(today.getDate() + 1);
  const d2 = new Date(d1);
  d2.setDate(d1.getDate() + 1);
  const fmt = (d) => d.toISOString().split('T')[0];
  return { checkIn: fmt(d1), checkOut: fmt(d2) };
}
