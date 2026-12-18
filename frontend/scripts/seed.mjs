// Seeds realistic demo data through the Vite proxy using only public API endpoints.
// Usage: DEMO_PASSWORD=... node frontend/scripts/seed.mjs
const BASE = 'http://127.0.0.1:5173/api';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD;
if (!DEMO_PASSWORD) throw new Error('DEMO_PASSWORD env var is required');

async function req(method, path, body, token) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data = text;
  try { data = text ? JSON.parse(text) : null; } catch { /* keep text */ }
  if (!res.ok) {
    throw new Error(`${method} ${path} -> ${res.status}: ${text.slice(0, 300)}`);
  }
  return data;
}

async function login(email, password) {
  return req('POST', '/auth/login', { email, password });
}

async function registerOrLogin(fullName, email, password) {
  const res = await fetch(BASE + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ fullName, email, password }),
  });
  if (res.status === 409) return login(email, password);
  const text = await res.text();
  if (!res.ok) throw new Error(`register ${email} -> ${res.status}: ${text}`);
  return JSON.parse(text);
}

const log = (...args) => console.log('[seed]', ...args);

// 1. Operator login
const opAuth = await login('operator@example.test', DEMO_PASSWORD);
const op = opAuth.accessToken;
log('operator logged in:', opAuth.user.fullName);
const operatorId = opAuth.user.id;

// 2. Six tours with varied destination/category/price/capacity/status, future 2027 dates
const tourSpecs = [
  {
    Destination: "Cox's Bazar", Title: 'Cox’s Bazar Beach Escape',
    Description: 'Four slow days on the world’s longest natural sea beach — sunrise walks, fresh seafood and a boat ride to Himchari’s waterfalls.',
    Date: '2027-01-15', EndDate: '2027-01-18', Price: 320, Capacity: 16, Category: 'Beach', Status: 'Published',
  },
  {
    Destination: 'Kyoto', Title: 'Kyoto Lanterns & Temples',
    Description: 'A small-group culture crawl through Kyoto’s wooden lanes: shrine hikes, tea houses and a lantern-lit evening in Gion.',
    Date: '2027-02-10', EndDate: '2027-02-16', Price: 1450, Capacity: 12, Category: 'Cultural', Status: 'Published',
  },
  {
    Destination: 'Sylhet', Title: 'Sylhet Tea Hills Weekend',
    Description: 'Wake up above the tea gardens, boat through Ratargul swamp forest and share dinner with a family in Jaflong.',
    Date: '2027-03-05', EndDate: '2027-03-08', Price: 260, Capacity: 14, Category: 'Adventure', Status: 'Published',
  },
  {
    Destination: 'Bali', Title: 'Bali Rice Terraces Retreat',
    Description: 'A family-friendly week of rice terraces, temple mornings and gentle beach afternoons in Ubud and Canggu.',
    Date: '2027-04-12', EndDate: '2027-04-19', Price: 1180, Capacity: 10, Category: 'Family', Status: 'Published',
  },
  {
    Destination: 'Santorini', Title: 'Santorini Sunset Sail',
    Description: 'Whitewashed villages, caldera swims and a catamaran sunset for a relaxed Aegean long weekend.',
    Date: '2027-05-20', EndDate: '2027-05-26', Price: 1690, Capacity: 12, Category: 'Beach', Status: 'Published',
  },
  {
    Destination: 'Bandarban', Title: 'Bandarban Hill Tracts Trek',
    Description: 'A draft trek through the Chittagong Hill Tracts — cloud forests, Boga Lake and Mru village stays.',
    Date: '2027-06-11', EndDate: '2027-06-15', Price: 410, Capacity: 18, Category: 'Adventure', Status: 'Draft',
  },
];

const tours = [];
for (const spec of tourSpecs) {
  tours.push(await req('POST', '/tours', spec, op));
}
log('tours created:', tours.length, tours.map((t) => `${t.title} (${t.status})`).join(' | '));

// 3 itinerary items for the first 3 tours
const itineraries = [
  [
    { DayNumber: 1, Title: 'Arrival & beach walk', Description: 'Settle in, meet the group and take a golden-hour walk along the shore.', Location: 'Kolatoli Beach', StartTime: '09:00:00', EndTime: '11:00:00', SortOrder: 1 },
    { DayNumber: 2, Title: 'Sunrise at Himchari', Description: 'Early transfer to the national park for the sunrise viewpoint and waterfall trail.', Location: 'Himchari National Park', StartTime: '06:30:00', EndTime: '08:30:00', SortOrder: 1 },
    { DayNumber: 3, Title: 'Sunset cruise at Inani', Description: 'A relaxed boat ride along Inani beach with snacks and stories.', Location: 'Inani Beach', StartTime: '16:00:00', EndTime: '18:30:00', SortOrder: 1 },
  ],
  [
    { DayNumber: 1, Title: 'Fushimi Inari shrine walk', Description: 'Walk the vermilion torii gates before the crowds arrive.', Location: 'Fushimi Inari Taisha', StartTime: '08:30:00', EndTime: '10:30:00', SortOrder: 1 },
    { DayNumber: 2, Title: 'Arashiyama bamboo grove & river', Description: 'Bamboo paths, a riverside lunch and a quiet temple garden.', Location: 'Arashiyama', StartTime: '09:00:00', EndTime: '12:00:00', SortOrder: 1 },
    { DayNumber: 3, Title: 'Gion lantern-lit evening walk', Description: 'An evening stroll through the old machiya streets and along the Kamo river.', Location: 'Gion', StartTime: '17:00:00', EndTime: '19:00:00', SortOrder: 1 },
  ],
  [
    { DayNumber: 1, Title: 'Tea garden morning trail', Description: 'A guided walk through the rolling tea estates with a tasting stop.', Location: 'Srimangal', StartTime: '07:00:00', EndTime: '09:00:00', SortOrder: 1 },
    { DayNumber: 2, Title: 'Ratargul swamp forest boat ride', Description: 'Glide through the water forest with a local boatman.', Location: 'Ratargul Swamp Forest', StartTime: '10:00:00', EndTime: '13:00:00', SortOrder: 1 },
    { DayNumber: 3, Title: 'Jaflong river & stone market', Description: 'Afternoon by the river with tea stalls and views of the Meghalaya hills.', Location: 'Jaflong', StartTime: '15:00:00', EndTime: '17:00:00', SortOrder: 1 },
  ],
];
for (let i = 0; i < 3; i++) {
  for (const item of itineraries[i]) {
    await req('POST', `/tours/${tours[i].id}/itinerary`, item, op);
  }
}
log('itinerary items added for first 3 tours');

// 4. Transports, routes, schedules
const bus = await req('POST', '/transports', {
  Name: 'GreenLine Express', Mode: 'Bus', TotalSeats: 40, Code: 'GL-01',
  OperatorName: 'GreenLine Paribahan', IsActive: true,
}, op);
const train = await req('POST', '/transports', {
  Name: 'Bangladesh Express', Mode: 'Train', TotalSeats: 60, Code: 'BE-02',
  OperatorName: 'Bangladesh Railway', IsActive: true,
}, op);
log('transports created:', bus.name, '/', train.name);

const routeCox = await req('POST', '/routes', { Origin: 'Dhaka', Destination: "Cox's Bazar", DistanceKm: 392, EstimatedMinutes: 600 }, op);
const routeSylhet = await req('POST', '/routes', { Origin: 'Dhaka', Destination: 'Sylhet', DistanceKm: 246, EstimatedMinutes: 300 }, op);
const routeCtg = await req('POST', '/routes', { Origin: 'Chattogram', Destination: 'Dhaka', DistanceKm: 264, EstimatedMinutes: 360 }, op);
log('routes created:', [routeCox, routeSylhet, routeCtg].map((r) => `${r.origin}->${r.destination}`).join(', '));

const schedCox = await req('POST', '/schedules', {
  Mode: 'Bus', Date: '2027-01-15', Seats: 40, TransportId: bus.id, RouteId: routeCox.id,
  DepartureTime: '22:30:00', Price: 1800,
}, op);
const schedSylhet = await req('POST', '/schedules', {
  Mode: 'Train', Date: '2027-02-10', Seats: 60, TransportId: train.id, RouteId: routeSylhet.id,
  DepartureTime: '06:45:00', Price: 850,
}, op);
const schedCtg = await req('POST', '/schedules', {
  Mode: 'Bus', Date: '2027-03-05', Seats: 40, TransportId: bus.id, RouteId: routeCtg.id,
  DepartureTime: '15:00:00', Price: 1200,
}, op);
log('schedules created:', [schedCox, schedSylhet, schedCtg].map((s) => `${s.mode} ${s.origin}->${s.destination} ${s.date}`).join(' | '));

// 5. Travelers
const mayaPwd = 'TravelMate!2026';
const mayaAuth = await registerOrLogin('Maya Rahman', 'maya@example.test', mayaPwd);
const maya = mayaAuth.accessToken;
log('maya ready:', mayaAuth.user.fullName, mayaAuth.user.roles.join(','));

const arifPwd = 'TravelMate!2026';
const arifAuth = await registerOrLogin('Arif Hossain', 'arif@example.test', arifPwd);
const arif = arifAuth.accessToken;
const nusratPwd = 'TravelMate!2026';
const nusratAuth = await registerOrLogin('Nusrat Jahan', 'nusrat@example.test', nusratPwd);
const nusrat = nusratAuth.accessToken;
log('arif & nusrat ready');

// Maya preferences (so Matches has a Bali signal)
await req('PUT', '/users/me/travel-preferences', {
  PreferredSeatType: 'Window', PreferredBusType: 'AC Sleeper', BudgetRange: '1000-2500',
  TravelStyle: 'Slow travel & food', PreferredDepartureTime: 'Morning',
  ReceivePromotions: true, Destination: 'Bali',
}, maya);

// 6. Maya custom tours: one Draft, one Submitted
const draftCustom = await req('POST', '/custom-tours', {
  Title: 'Private Sundarbans Wildlife Escape', Destination: 'Sundarbans',
  StartDate: '2027-02-20', EndDate: '2027-02-23', Participants: 4, Budget: 2200,
  Category: 'Adventure',
  ItineraryNotes: 'Two nights on a private launch, mangrove creeks at dawn and a local naturalist guide.',
}, maya);
const submittedCustom = await req('POST', '/custom-tours', {
  Title: 'Anniversary Trip to the Maldives', Destination: 'Maldives',
  StartDate: '2027-03-10', EndDate: '2027-03-15', Participants: 2, Budget: 4000,
  Category: 'Beach',
  ItineraryNotes: 'Overwater villa, snorkelling mornings and a private sandbank dinner.',
}, maya);
const submitted = await req('POST', `/custom-tours/${submittedCustom.id}/submit`, undefined, maya);
log('custom tours:', draftCustom.status, '/', submitted.status);

// 7. Maya books one tour and one transport schedule (2 seats)
const tourBooking = await req('POST', '/tour-bookings', { TourId: tours[0].id, Participants: 1 }, maya);
log('tour booking:', tourBooking.id, 'tour:', tours[0].title, 'participants:', tourBooking.participants);
const transportBooking = await req('POST', '/bookings', { ScheduleId: schedCox.id, Seats: [5, 6], HoldOnly: false }, maya);
log('transport booking:', transportBooking.bookingReference, 'seats:', transportBooking.seats, 'status:', transportBooking.status);

// 8. Travel companion requests + proposal
const arifBali = await req('POST', '/travel-requests', {
  Destination: 'Bali', Date: '2027-04-12', EndDate: '2027-04-19', MaxMembers: 6, Budget: 1200,
  Description: 'Chasing rice terraces, waterfalls and slow sunsets in Ubud — looking for easygoing travel buddies to share the villa and scooter rides.',
}, arif);
const nusratKyoto = await req('POST', '/travel-requests', {
  Destination: 'Kyoto', Date: '2027-02-12', EndDate: '2027-02-18', MaxMembers: 5, Budget: 1500,
  Description: 'Temple mornings, matcha stops and a day trip to Nara. First time in Japan and would love company for dinners and day walks.',
}, nusrat);
const mayaParis = await req('POST', '/travel-requests', {
  Destination: 'Paris', Date: '2027-05-05', EndDate: '2027-05-11', MaxMembers: 6, Budget: 2000,
  Description: 'Spring in Paris: museums, patisserie crawls and a day trip to Versailles. Looking for companions who like to walk a lot.',
}, maya);
log('travel requests:', arifBali.destination, '/', nusratKyoto.destination, '/', mayaParis.destination);

const proposal = await req('POST', `/travel-requests/${arifBali.id}/proposals`, {
  Message: 'Hi Arif! I have been dreaming of Bali’s rice terraces for years — happy to split a villa and plan the Ubud days together.',
}, maya);
log('proposal sent to Bali:', proposal.status);

log('SEED_OK', JSON.stringify({
  operatorId,
  tours: tours.map((t) => ({ id: t.id, title: t.title, date: t.date, status: t.status })),
  schedules: [schedCox, schedSylhet, schedCtg].map((s) => ({ id: s.id, mode: s.mode, origin: s.origin, destination: s.destination, date: s.date })),
  mayaId: mayaAuth.user.id,
  mayaTourBooking: tourBooking.id,
  mayaTransportBooking: transportBooking.bookingReference,
  arifBaliId: arifBali.id,
  nusratKyotoId: nusratKyoto.id,
  mayaParisId: mayaParis.id,
}));
