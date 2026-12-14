/* Scrumptious_Hairdo - shared JavaScript */
document.addEventListener('DOMContentLoaded', () => {
  const yr = document.getElementById('year');
  if (yr) yr.textContent = new Date().getFullYear();
  if (document.getElementById('bookingForm')) initBookings();
  if (document.getElementById('reviewForm')) initReviews();
});

/* ---------- safe localStorage helpers ---------- */
const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
  }
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ================= BOOKINGS ================= */
const TIME_SLOTS = ['08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00'];

function initBookings() {
  const form = document.getElementById('bookingForm');
  const dateInput = document.getElementById('date');
  const slotsBox = document.getElementById('slots');
  const homeFields = document.getElementById('homeFields');
  const address = document.getElementById('address');

  // No past dates
  const today = new Date().toISOString().split('T')[0];
  dateInput.min = today;

  // Show address only for home calls
  document.querySelectorAll('input[name="location"]').forEach(r =>
    r.addEventListener('change', () => {
      const home = document.getElementById('locHome').checked;
      homeFields.style.display = home ? 'block' : 'none';
      address.required = home;
    })
  );

  dateInput.addEventListener('change', renderSlots);
  renderSlots();
  renderMyBookings();

  form.addEventListener('submit', e => {
    e.preventDefault();
    form.classList.add('was-validated');

    const slot = form.querySelector('input[name="time"]:checked');
    document.getElementById('timeError').classList.toggle('d-none', !!slot);
    if (!form.checkValidity() || !slot) return;

    const booking = {
      id: Date.now(),
      name: form.name.value.trim(),
      phone: form.phone.value.trim(),
      style: form.style.value,
      service: form.service.value,
      date: dateInput.value,
      time: slot.value,
      location: form.location.value,
      address: address.value.trim(),
      notes: form.notes.value.trim()
    };
    const all = store.get('bookings', []);
    all.push(booking);
    store.set('bookings', all);

    const alertBox = document.getElementById('bookingAlert');
    alertBox.textContent = `Thank you, ${booking.name}. Your request for ${booking.date} at ${booking.time} is received. I'll confirm by phone soon.`;
    alertBox.classList.remove('d-none');
    alertBox.scrollIntoView({ behavior: 'smooth', block: 'center' });

    form.reset();
    form.classList.remove('was-validated');
    homeFields.style.display = 'none';
    renderSlots();
    renderMyBookings();
  });

  document.getElementById('clearBookings').addEventListener('click', () => {
    store.set('bookings', []);
    renderMyBookings();
    renderSlots();
  });

  function renderSlots() {
    const date = dateInput.value;
    const taken = store.get('bookings', []).filter(b => b.date === date).map(b => b.time);
    const now = new Date();
    slotsBox.innerHTML = TIME_SLOTS.map(t => {
      const past = date === today && parseInt(t) <= now.getHours();
      const disabled = taken.includes(t) || past || !date;
      return `<div><input type="radio" name="time" id="t${t.replace(':','')}" value="${t}" ${disabled ? 'disabled' : ''}>
              <label for="t${t.replace(':','')}">${t}</label></div>`;
    }).join('');
  }

  function renderMyBookings() {
    const list = document.getElementById('bookingList');
    const all = store.get('bookings', []);
    document.getElementById('myBookings').classList.toggle('d-none', all.length === 0);
    list.innerHTML = all.map(b => `
      <li class="list-group-item">
        <strong>${esc(b.style)}</strong> (${esc(b.service)})<br>
        ${esc(b.date)} at ${esc(b.time)}, ${esc(b.location)}${b.address ? ': ' + esc(b.address) : ''}
      </li>`).join('');
  }
}

/* ================= REVIEWS ================= */
const SEED_REVIEWS = [
  { name: 'Naledi M.', rating: 5, text: 'My knotless braids were neat, light and lasted over two months. Amara is gentle and very patient.', date: '2026-10-04' },
  { name: 'Tebogo K.', rating: 5, text: 'The home call saved me so much time. She arrived early and the weave looks natural.', date: '2026-09-18' },
  { name: 'Lesego P.', rating: 4, text: 'Beautiful bridal updo. It stayed perfect all day. Booking was easy too.', date: '2026-08-30' }
];

function initReviews() {
  const form = document.getElementById('reviewForm');
  render();

  form.addEventListener('submit', e => {
    e.preventDefault();
    form.classList.add('was-validated');
    const rating = form.querySelector('input[name="rating"]:checked');
    document.getElementById('ratingError').classList.toggle('d-none', !!rating);
    if (!form.checkValidity() || !rating) return;

    const mine = store.get('reviews', []);
    mine.unshift({
      name: form.rName.value.trim(),
      rating: Number(rating.value),
      text: form.rText.value.trim(),
      date: new Date().toISOString().split('T')[0]
    });
    store.set('reviews', mine);
    form.reset();
    form.classList.remove('was-validated');
    render();
  });

  function render() {
    const all = [...store.get('reviews', []), ...SEED_REVIEWS];
    const avg = all.reduce((s, r) => s + r.rating, 0) / all.length;
    document.getElementById('avgScore').textContent = avg.toFixed(1);
    document.getElementById('avgStars').textContent = stars(Math.round(avg));
    document.getElementById('avgCount').textContent = `Based on ${all.length} review${all.length === 1 ? '' : 's'}`;
    document.getElementById('reviewList').innerHTML = all.map(r => `
      <div class="col-md-6 col-lg-4">
        <article class="review">
          <div class="stars" role="img" aria-label="${r.rating} out of 5 stars">${stars(r.rating)}</div>
          <p class="my-2">${esc(r.text)}</p>
          <div class="who">${esc(r.name)}</div>
          <div class="small text-muted">${esc(r.date)}</div>
        </article>
      </div>`).join('');
  }
  function stars(n) { return '★'.repeat(n) + '☆'.repeat(5 - n); }
}
