// Opens an envelope from the part of the address after the #, which browsers do not send to the website.
// The steps mirror Envelope.java. Nothing is stored or sent.
export function unpack(text) {
  const raw = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
  if (bytes.length < 6 || bytes[0] !== 1) throw new Error('Not an envelope');
  let x = (bytes[1] << 24 | bytes[2] << 16 | bytes[3] << 8 | bytes[4]) || 0x5EED1E55;
  const body = bytes.slice(5);
  for (let i = 0; i < body.length; i++) {
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    body[i] ^= x >>> 24;
  }
  const a = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(body));
  if (!Array.isArray(a) || a.length !== 8 || !a.every((v, i) => typeof v === (i === 6 ? 'number' : 'string'))) throw new Error('Not an envelope');
  const [language, group, giver, receiver, wishes, budget, day, note] = a;
  return { language, group, giver, receiver, wishes, budget, day, note };
}

export function start(strings) {
  const $ = id => document.getElementById(id);
  const words = l => strings[l] || strings[l.split('-')[0]] || strings.en;
  let envelope, w;
  const paint = open => {
    $('closed').hidden = open || !envelope;
    $('opened').hidden = !open || !envelope;
    $('broken').hidden = !!envelope;
  };
  const read = () => {
    try { envelope = unpack(location.hash.slice(1)); } catch { envelope = null; }
    const language = envelope ? envelope.language : navigator.language;
    w = words(language);
    document.documentElement.lang = language;
    for (const e of document.querySelectorAll('[data-t]')) e.textContent = w[e.dataset.t];
    if (envelope) {
      $('giver').textContent = envelope.giver;
      $('group').textContent = envelope.group;
    }
    $('receiver').textContent = '';
    paint(false);
  };
  $('open').onclick = () => {
    $('gives').textContent = w.you_give_to.replace('%s', envelope.giver);
    $('receiver').textContent = envelope.receiver;
    $('wishes').textContent = envelope.wishes;
    $('wishbox').hidden = !envelope.wishes;
    const facts = [];
    if (envelope.budget) facts.push(w.budget + ': ' + envelope.budget);
    if (envelope.day) facts.push(new Date(envelope.day * 864e5).toLocaleDateString(envelope.language, { dateStyle: 'long', timeZone: 'UTC' }));
    if (envelope.note) facts.push(envelope.note);
    $('facts').textContent = facts.join('\n');
    paint(true);
    $('receiver').focus();
  };
  $('hide').onclick = read;
  addEventListener('hashchange', read);
  // Leaving the page closes the envelope.
  addEventListener('visibilitychange', () => { if (document.hidden) read(); });
  read();
}
