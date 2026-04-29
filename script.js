
/* ── App State ── */
const APP_STATE = {
  user:             null,   // Firebase Auth user object
  userProfile:      null,   // Firestore /users/{uid} document
  selectedRoom:     null,   // Room chosen for booking
  selectedLocation: null,   // 'nearby' | city string
  bookings:         [],     // Cached bookings array

  /* Service message — stored as JS variable */
  serviceMessage: "Facing any issues? We will resolve it within 30 minutes. Test us!",

  /* Offers */
  offers: [
    { id:'o1', emoji:'🎁', title:'Book 1 Get 1 Free',
      desc:'Book any room for 2 nights and get an extra night completely free. Valid on standard & deluxe rooms.',
      tag:'Limited Time', color:'#c9a96e' },
    { id:'o2', emoji:'💸', title:'₹500 OFF — New Users',
      desc:'First-time bookers receive an automatic ₹500 discount. No coupon needed — applied at checkout.',
      tag:'New Members', color:'#5dbb85' },
    { id:'o3', emoji:'🌙', title:'Weekend Special Deal',
      desc:'Check-in Friday, check-out Sunday and enjoy 20% off the total plus complimentary breakfast for two.',
      tag:'Fri – Sun', color:'#6098c9' }
  ],

  /* Rooms master data */
  rooms: [
    { id:'r1', emoji:'🌙', img:'img/room.jpg', name:'Lunar Suite',       rating:4.9, reviews:128, price:8500,
      capacity:2, type:'suite',
      desc:'Serene retreat bathed in moonlit tones. Floor-to-ceiling windows frame a panoramic city skyline with a custom king bed and rainfall shower.',
      tags:['King Bed','City View','Rainfall Shower','Mini Bar','Smart TV'] },
    { id:'r2', emoji:'🌿', img:'img/room2.jpg', name:'Garden Villa',      rating:4.8, reviews:94,  price:6800,
      capacity:2, type:'villa',
      desc:'Private terrace overlooking lush gardens. Handcrafted wooden furniture and botanical accents throughout.',
      tags:['Queen Bed','Private Terrace','Soaking Tub','Yoga Mat','Garden View'] },
    { id:'r3', emoji:'🔥', img:'img/room3.jpg', name:'Ember Penthouse',   rating:5.0, reviews:47,  price:18500,
      capacity:4, type:'penthouse',
      desc:'Our crown jewel. 360° views, a private heated rooftop plunge pool, butler service, and bespoke amenities.',
      tags:['Super King','Rooftop Pool','360° Views','Butler Service','Wine Cellar'] },
    { id:'r4', emoji:'🌊', img:'img/room4.jpg', name:'Ocean Loft',        rating:4.7, reviews:211, price:5200,
      capacity:2, type:'loft',
      desc:'Wake to the sound of waves. Open-plan loft with a sunken living area, driftwood décor and direct ocean views.',
      tags:['King Bed','Balcony','Ocean View','Hammock','Outdoor Shower'] },
    { id:'r5', emoji:'❄️', img:'img/room5.jpg', name:'Frost Studio',      rating:4.6, reviews:163, price:3800,
      capacity:1, type:'studio',
      desc:'Crisp, clean and perfectly proportioned. Ideal for solo travellers seeking minimalist luxury done brilliantly.',
      tags:['Double Bed','Workspace','Nespresso','Walk-in Shower','In-Room Safe'] },
    { id:'r6', emoji:'🌸', img:'img/room6.jpg', name:'Bloom Suite',       rating:4.9, reviews:88,  price:9800,
      capacity:2, type:'suite',
      desc:'Romantic hideaway adorned with seasonal florals. Champagne welcome, rose petal turndown and a double jacuzzi.',
      tags:['King Bed','Jacuzzi','Champagne','Turndown Service','Pillow Menu'] },
    { id:'r7', emoji:'🏔️', img:'img/room7.jpg', name:'Summit Retreat',    rating:4.8, reviews:72,  price:12000,
      capacity:3, type:'suite',
      desc:'Inspired by mountain lodges — exposed timber ceilings, stone fireplace and sweeping panoramic hill views.',
      tags:['King Bed','Fireplace','Hill View','Steam Room','Hiking Gear'] },
    { id:'r8', emoji:'🌅', img:'img/room8.jpg', name:'Horizon Deluxe',    rating:4.7, reviews:195, price:4600,
      capacity:2, type:'deluxe',
      desc:'Effortlessly elegant. Sunrise views from a wraparound balcony with a rain shower en suite.',
      tags:['Queen Bed','Sunrise View','Rain Shower','Balcony','Espresso'] }
  ]
};

/* ══════════════════════════════════════════
   UTILITY FUNCTIONS
══════════════════════════════════════════ */

/** Show toast notification */
function showToast(msg, type = 'default', duration = 3500) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast'; t.className = 'toast';
    document.body.appendChild(t);
  }
  const icons = { success:'✓', error:'✕', info:'ℹ', default:'✦' };
  const icon  = icons[type] || icons.default;
  t.innerHTML = `<span class="toast-icon">${icon}</span><span>${msg}</span>`;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), duration);
}

/** Format amount as Indian Rupees */
function formatINR(amount) {
  return '₹' + Number(amount).toLocaleString('en-IN');
}

/** Format YYYY-MM-DD → "15 Jun 2026" */
function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-IN', {
    day:'numeric', month:'short', year:'numeric'
  });
}

/** Count nights between two date strings */
function calcNights(checkIn, checkOut) {
  const diff = new Date(checkOut) - new Date(checkIn);
  return Math.max(0, Math.round(diff / 86400000));
}

/** Today as YYYY-MM-DD */
function todayStr() {
  return new Date().toISOString().split('T')[0];
}

/** Tomorrow as YYYY-MM-DD */
function tomorrowStr() {
  return new Date(Date.now() + 86400000).toISOString().split('T')[0];
}

/** Render star string for a rating */
function renderStars(rating) {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5 ? '½' : '';
  return '★'.repeat(full) + half;
}

/** Truncate text to max length */
function truncate(str, max = 100) {
  return str.length <= max ? str : str.slice(0, max).trimEnd() + '…';
}

/** Map a Firebase error code to a readable message */
function firebaseErr(code) {
  const map = {
    'auth/invalid-email':        'Invalid email address.',
    'auth/user-not-found':       'No account found with this email.',
    'auth/wrong-password':       'Incorrect password.',
    'auth/invalid-credential':   'Invalid email or password.',
    'auth/too-many-requests':    'Too many attempts. Please wait a moment.',
    'auth/email-already-in-use': 'This email is already registered.',
    'auth/weak-password':        'Password must be at least 6 characters.',
    'permission-denied':         'Access denied. Please sign in again.',
    'unavailable':               'Service unavailable. Check your connection.',
  };
  return map[code] || 'Something went wrong. Please try again.';
}

/* ══════════════════════════════════════════
   NAVIGATION HELPERS
══════════════════════════════════════════ */

/** Open Google Maps using device geolocation */
function openNearby() {
  if (!navigator.geolocation) {
    showToast('Geolocation not supported by this browser.', 'error'); return;
  }
  showToast('Detecting your location…', 'info');
  navigator.geolocation.getCurrentPosition(
    pos => {
      APP_STATE.selectedLocation = 'nearby';
      const { latitude: lat, longitude: lng } = pos.coords;
      window.open(`https://www.google.com/maps/search/luxury+hotels/@${lat},${lng},14z`, '_blank');
    },
    () => showToast('Location access denied. Please enable GPS.', 'error')
  );
}

/** Open Google Maps for a named city */
function openCity(city) {
  APP_STATE.selectedLocation = city;
  const q = encodeURIComponent('luxury hotels in ' + city);
  window.open(`https://www.google.com/maps/search/${q}`, '_blank');
}

/* ══════════════════════════════════════════
   MOBILE HAMBURGER MENU
══════════════════════════════════════════ */
function initHamburger() {
  const ham  = document.getElementById('hamburger');
  const menu = document.getElementById('mobile-menu');
  if (!ham || !menu) return;
  ham.addEventListener('click', () => {
    ham.classList.toggle('open');
    menu.classList.toggle('open');
  });
  // Close on outside click
  document.addEventListener('click', e => {
    if (!ham.contains(e.target) && !menu.contains(e.target)) {
      ham.classList.remove('open');
      menu.classList.remove('open');
    }
  });
}

/* ══════════════════════════════════════════
   BOOKING PRICE CALCULATOR
   Call this from any page with the booking form
══════════════════════════════════════════ */
function updateBookingTotal(roomPrice, ciId = 'checkin', coId = 'checkout', totalId = 'modal-total') {
  const ci = document.getElementById(ciId)?.value;
  const co = document.getElementById(coId)?.value;
  const el = document.getElementById(totalId);
  if (!el) return;
  if (!ci || !co) { el.textContent = '—'; return; }
  const nights = calcNights(ci, co);
  if (nights <= 0) { el.textContent = 'Invalid dates'; return; }
  el.textContent = `${formatINR(nights * roomPrice)}  (${nights} night${nights > 1 ? 's' : ''})`;
}

/* ══════════════════════════════════════════
   EXPOSE GLOBALS
══════════════════════════════════════════ */
window.APP_STATE          = APP_STATE;
window.showToast          = showToast;
window.formatINR          = formatINR;
window.formatDate         = formatDate;
window.calcNights         = calcNights;
window.todayStr           = todayStr;
window.tomorrowStr        = tomorrowStr;
window.renderStars        = renderStars;
window.truncate           = truncate;
window.firebaseErr        = firebaseErr;
window.openNearby         = openNearby;
window.openCity           = openCity;
window.initHamburger      = initHamburger;
window.updateBookingTotal = updateBookingTotal;
