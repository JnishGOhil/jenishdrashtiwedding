import { wedding } from './wedding.mjs';

const select = (selector, root = document) => root.querySelector(selector);
const selectAll = (selector, root = document) => [...root.querySelectorAll(selector)];
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;

for (const [selector, value] of Object.entries({
  '[data-bride]': wedding.bride,
  '[data-groom]': wedding.groom,
  '[data-wedding-dates]': wedding.dates,
  '[data-wedding-place]': wedding.place,
})) {
  for (const element of selectAll(selector)) element.textContent = value;
}
select('.wordmark').setAttribute('aria-label', `${wedding.groom} and ${wedding.bride}, back to top`);
for (const link of selectAll('[data-maps]')) link.href = wedding.mapUrl;

const menu = select('.menu-button');
const navigation = select('.site-nav');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  navigation.toggleAttribute('data-open', open);
  select('use', menu).setAttribute('href', open ? '#close' : '#menu');
}
menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true'));
for (const link of selectAll('a', navigation)) link.addEventListener('click', () => toggleMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.hasAttribute('data-open')) {
    toggleMenu(false);
    menu.focus();
  }
});

const firstEvent = Date.parse(wedding.events[0].start);
const lastEvent = Date.parse(wedding.events.at(-1).start);
const countElements = selectAll('[data-unit]');
function tick() {
  const seconds = Math.max(0, Math.ceil((firstEvent - Date.now()) / 1000));
  if (seconds === 0) {
    select('.countdown-values').hidden = true;
    select('.countdown-title .eyebrow').textContent = 'The wedding weekend';
    select('.countdown-title h2').textContent = 'Time to celebrate';
    const announcement = select('.countdown-finished');
    announcement.textContent = Date.now() < lastEvent ? 'The celebrations have begun!' : 'Thank you for celebrating with us.';
    announcement.hidden = false;
    return false;
  }
  const amounts = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
  countElements.forEach((element, index) => { element.textContent = String(amounts[index]).padStart(2, '0'); });
  return true;
}
if (tick()) {
  const interval = setInterval(() => { if (!tick()) clearInterval(interval); }, 1000);
}

const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const motionButton = select('.motion-button');
const shivaHand = select('.hasth-hand-shiva');
const parvatiHand = select('.hasth-hand-parvati');
const melapHalo = select('.hasth-melap-halo');
let melapAnimations = [];

function playHasthMelap() {
  melapAnimations.forEach(animation => animation.cancel());
  if (motionPreference.matches) return;

  const timing = { duration: 2600, easing: 'cubic-bezier(.38, 0, .24, 1)' };
  melapAnimations = [
    shivaHand.animate([
      { transform: 'translate(-16%, 7%) rotate(5deg)' },
      { transform: 'translate(0, -1.5%)', offset: .72 },
      { transform: 'none' },
    ], timing),
    parvatiHand.animate([
      { transform: 'translate(15%, -12%) rotate(5deg)' },
      { transform: 'translate(2%, -4%) rotate(2deg)', offset: .78 },
      { transform: 'none' },
    ], timing),
    melapHalo.animate([
      { opacity: .5, transform: 'scale(.96)' },
      { opacity: .5, transform: 'scale(.96)', offset: .64 },
      { opacity: 1, transform: 'scale(1.06)', offset: .84 },
      { opacity: 1, transform: 'none' },
    ], timing),
  ];
}

motionPreference.addEventListener('change', event => {
  if (event.matches) melapAnimations.forEach(animation => animation.cancel());
});
motionButton.addEventListener('click', playHasthMelap);
Promise.allSettled([shivaHand.decode(), parvatiHand.decode()]).then(results => {
  if (results.some(result => result.status === 'rejected')) return;
  motionButton.hidden = false;
  playHasthMelap();
});

for (const button of selectAll('[data-dialog]')) {
  button.addEventListener('click', () => document.getElementById(button.dataset.dialog).showModal());
}
for (const dialog of selectAll('dialog')) {
  for (const button of selectAll('[data-close]', dialog)) button.addEventListener('click', () => dialog.close());
  let startedOutside = false;
  const outside = event => {
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
  };
  dialog.addEventListener('pointerdown', event => { startedOutside = event.target === dialog && outside(event); });
  dialog.addEventListener('click', event => {
    if (startedOutside && event.target === dialog && outside(event)) dialog.close();
    startedOutside = false;
  });
}

const eventSchedule = select('#event-schedule');
const eventOptions = select('#event-options');
const eventDialog = select('#event-dialog');
const eventDay = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: wedding.timeZone });
const eventTime = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: wedding.timeZone });
let selectedEvent;
let currentDay;
let eventsGrid;
for (const item of wedding.events) {
  const start = new Date(item.start);
  const day = eventDay.format(start);
  const time = `${eventTime.format(start)}${item.onwards ? ' onwards' : ''}`;
  if (day !== currentDay) {
    currentDay = day;
    const section = document.createElement('section');
    section.className = 'event-day';
    const heading = document.createElement('h3');
    heading.textContent = day;
    eventsGrid = document.createElement('div');
    eventsGrid.className = 'events-grid';
    section.append(heading, eventsGrid);
    eventSchedule.append(section);
  }
  const card = document.createElement('article');
  card.className = 'event-card';
  card.innerHTML = `${icon(item.icon)}<h4></h4><time class="event-time"></time><p></p><button type="button" class="text-link">Event details ${icon('arrow')}</button>`;
  const cardHeading = select('h4', card);
  cardHeading.textContent = item.title;
  if (item.featuredArtist) {
    cardHeading.append(' ', document.createElement('br'), 'with ', document.createElement('br'), item.featuredArtist);
  }
  const timeElement = select('time', card);
  timeElement.dateTime = item.start;
  timeElement.textContent = time;
  select('p:not([class])', card).textContent = item.introduction;
  const details = select('button', card);
  details.setAttribute('aria-label', `${item.title}: Event details`);
  details.addEventListener('click', () => {
    selectedEvent = item;
    select('[data-event-day]', eventDialog).textContent = day;
    select('#event-title', eventDialog).textContent = item.title;
    select('[data-event-meta]', eventDialog).textContent = `${time} · IST`;
    select('[data-event-description]', eventDialog).textContent = item.description;
    eventDialog.showModal();
  });
  eventsGrid.append(card);

  const option = document.createElement('label');
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.name = 'events';
  checkbox.value = item.id;
  checkbox.defaultChecked = true;
  option.append(checkbox, item.title);
  eventOptions.append(option);
}

function downloadFile(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const calendarDate = value => new Date(value).toISOString().replace(/[-:]|\.\d{3}/g, '');
const calendarText = value => value.replaceAll('\\', '\\\\').replaceAll('\n', '\\n').replaceAll(';', '\\;').replaceAll(',', '\\,');
function foldCalendarLine(line) {
  const encoder = new TextEncoder();
  let result = '';
  let length = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (length + size > 75) { result += '\r\n '; length = 1; }
    result += character;
    length += size;
  }
  return result;
}

select('#add-calendar').addEventListener('click', () => {
  const item = selectedEvent;
  if (!item) return;
  const calendar = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wedding Invitation//EN', 'BEGIN:VEVENT',
    `UID:${item.id}-${calendarDate(item.start)}@${location.hostname}`,
    `DTSTAMP:${calendarDate(Date.now())}`, `DTSTART:${calendarDate(item.start)}`,
    ...(item.end ? [`DTEND:${calendarDate(item.end)}`] : []),
    `SUMMARY:${calendarText(`${wedding.groom} & ${wedding.bride} — ${item.title}`)}`,
    `LOCATION:${calendarText(wedding.place)}`, `URL:${wedding.mapUrl}`,
    `DESCRIPTION:${calendarText(item.description)}`,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].map(foldCalendarLine).join('\r\n');
  downloadFile(new Blob([calendar], { type: 'text/calendar;charset=utf-8' }), `${item.id}.ics`);
});

const photoTiles = selectAll('[data-photo]');
const photoDialog = select('#photo-dialog');
let photoIndex = 0;
function showPhoto(index) {
  photoIndex = (index + photoTiles.length) % photoTiles.length;
  const tile = photoTiles[photoIndex];
  const thumbnail = select('img', tile);
  const source = new URL(thumbnail.src);
  source.searchParams.set('w', '1200');
  const image = select('img', photoDialog);
  image.src = source.href;
  image.alt = thumbnail.alt;
  select('#photo-caption').textContent = `${photoIndex + 1} / ${photoTiles.length} · ${tile.dataset.caption}`;
}
photoTiles.forEach((tile, index) => tile.addEventListener('click', () => {
  showPhoto(index);
  photoDialog.showModal();
}));
select('.previous', photoDialog).addEventListener('click', () => showPhoto(photoIndex - 1));
select('.next', photoDialog).addEventListener('click', () => showPhoto(photoIndex + 1));
photoDialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    showPhoto(photoIndex + (event.key === 'ArrowLeft' ? -1 : 1));
  }
});

function message(element, text = '', isError = false) {
  element.hidden = !text;
  element.textContent = text;
  element.toggleAttribute('data-error', isError);
}

async function submit(path, options) {
  const response = await fetch(path, { method: 'POST', ...options });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.ok) {
    throw new Error(payload?.error ?? 'We couldn’t save this just now. Please try again.');
  }
}

const rsvp = select('#rsvp-form');
const rsvpMessage = select('#rsvp-message');
const rsvpButton = select('[type="submit"]', rsvp);
const attendingFields = select('#attending-fields');
let rsvpId;
rsvp.addEventListener('change', event => {
  if (event.target.name === 'attendance') attendingFields.hidden = event.target.value !== 'yes';
});
rsvp.addEventListener('submit', async event => {
  event.preventDefault();
  if (rsvpButton.disabled) return;
  const form = new FormData(rsvp);
  const attendance = form.get('attendance');
  const events = attendance === 'yes' ? form.getAll('events') : [];
  if (attendance === 'yes' && !events.length) {
    message(rsvpMessage, 'Choose at least one event you can attend.', true);
    select('input', eventOptions).focus();
    return;
  }
  rsvpButton.disabled = true;
  rsvp.setAttribute('aria-busy', 'true');
  message(rsvpMessage, 'Sending your reply…');
  try {
    rsvpId ??= crypto.randomUUID();
    await submit('/api/rsvp', {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: rsvpId, name: form.get('name'), email: form.get('email'), attendance,
        guests: attendance === 'yes' ? Number(form.get('guests')) : 0, events,
        note: form.get('note'), website: form.get('website'),
      }),
    });
    const success = select('#rsvp-success');
    select('p', success).textContent = attendance === 'yes'
      ? 'Thank you for letting us know. We can’t wait to celebrate with you!'
      : 'Thank you for letting us know. We’ll miss you!';
    message(rsvpMessage);
    rsvp.hidden = true;
    success.hidden = false;
    if (select('#rsvp-dialog').open) success.focus();
  } catch (error) {
    message(rsvpMessage, error instanceof TypeError ? 'We couldn’t connect. Check your connection and try again.' : error.message, true);
  } finally {
    rsvpButton.disabled = false;
    rsvp.removeAttribute('aria-busy');
  }
});

const uploadForm = select('#upload-form');
const photoInput = select('#photo-input');
const dropzone = select('.dropzone');
const uploadQueue = select('.upload-queue');
const uploadButton = select('[type="submit"]', uploadForm);
const uploadMessage = select('#upload-message');
const supportedPhotos = ['image/jpeg', 'image/png', 'image/webp'];
let pendingPhotos = [];
let uploading = false;

function renderQueue() {
  uploadQueue.replaceChildren();
  for (const entry of pendingPhotos) {
    const row = document.createElement('li');
    const image = document.createElement('img');
    image.src = entry.preview;
    image.alt = '';
    const name = document.createElement('span');
    name.textContent = entry.file.name;
    name.title = entry.file.name;
    const remove = document.createElement('button');
    remove.className = 'upload-remove';
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.disabled = uploading;
    remove.setAttribute('aria-label', `Remove ${entry.file.name}`);
    remove.addEventListener('click', () => {
      discardPhoto(entry);
      renderQueue();
      photoInput.focus();
      message(uploadMessage);
    });
    row.append(image, name, remove);
    uploadQueue.append(row);
  }
  uploadButton.disabled = uploading || pendingPhotos.length === 0;
}

function discardPhoto(entry) {
  URL.revokeObjectURL(entry.preview);
  pendingPhotos = pendingPhotos.filter(photo => photo !== entry);
}

function addPhotos(files) {
  if (uploading) return;
  const issues = new Set();
  for (const file of files) {
    if (!supportedPhotos.includes(file.type)) { issues.add('Choose JPG, PNG or WebP photos.'); continue; }
    if (!file.size || file.size > 12_000_000) { issues.add('Each photo must be nonempty and no larger than 12 MB.'); continue; }
    if (pendingPhotos.some(entry => entry.file.name === file.name && entry.file.size === file.size && entry.file.lastModified === file.lastModified)) continue;
    if (pendingPhotos.length >= 5) { issues.add('You can send up to five photos at a time.'); break; }
    pendingPhotos.push({ file, preview: URL.createObjectURL(file), id: crypto.randomUUID() });
  }
  renderQueue();
  message(uploadMessage, [...issues].join(' '), issues.size > 0);
}

photoInput.addEventListener('change', () => {
  addPhotos(photoInput.files);
  photoInput.value = '';
});
dropzone.addEventListener('dragover', event => {
  event.preventDefault();
  event.dataTransfer.dropEffect = uploading ? 'none' : 'copy';
  dropzone.toggleAttribute('data-dragging', !uploading);
});
dropzone.addEventListener('dragleave', () => dropzone.removeAttribute('data-dragging'));
dropzone.addEventListener('drop', event => {
  event.preventDefault();
  dropzone.removeAttribute('data-dragging');
  addPhotos(event.dataTransfer.files);
});

async function preparePhoto(entry) {
  const image = new Image();
  image.src = entry.preview;
  try { await image.decode(); }
  catch { throw new Error('One of the photos couldn’t be opened. Remove it and try another.'); }
  const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('This browser couldn’t prepare the photo. Please try a different browser.');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const jpeg = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .86));
  if (!jpeg || jpeg.type !== 'image/jpeg' || jpeg.size > 3_000_000) {
    throw new Error('One of the photos couldn’t be resized. Remove it and try a smaller photo.');
  }
  return jpeg;
}

uploadForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (uploading || !pendingPhotos.length) return;
  uploading = true;
  photoInput.disabled = true;
  renderQueue();
  const batch = [...pendingPhotos];
  let sent = 0;
  const failures = new Set();
  try {
    for (const [index, entry] of batch.entries()) {
      message(uploadMessage, `Sending photo ${index + 1} of ${batch.length}…`);
      try {
        const jpeg = await preparePhoto(entry);
        await submit('/api/photos', { headers: { 'Content-Type': 'image/jpeg', 'X-Photo-Id': entry.id }, body: jpeg });
        discardPhoto(entry);
        renderQueue();
        sent++;
      } catch (error) {
        failures.add(error instanceof TypeError ? 'Check your connection and try again.' : error.message);
      }
    }
    if (!failures.size) {
      message(uploadMessage, `Thank you! ${sent === 1 ? 'Your photo was' : `All ${sent} photos were`} shared privately.`);
    } else {
      const progress = sent ? `${sent} of ${batch.length} sent. ` : 'No photos were sent. ';
      message(uploadMessage, progress + [...failures].join(' '), true);
    }
  } finally {
    uploading = false;
    photoInput.disabled = false;
    renderQueue();
  }
});
