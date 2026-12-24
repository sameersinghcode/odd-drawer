const day = d => `${d.getFullYear()}-${Cal.pad(d.getMonth() + 1)}-${Cal.pad(d.getDate())}`, now = () => { const f = $('#date').value, t = $('#time').value; return f && t ? new Date(`${f}T${t}`) : null; };
const event = () => ({ title: $('#what').value.trim() || 'Reminder', at: now(), len: +$('#len').value, remind: +$('#rem').value, note: $('#msg').value.trim() });
function leaf() { const d = now(); $('#ics').disabled = !d; if (!d) return; const f = o => d.toLocaleString('en-GB', o); $('#mon').textContent = f({ month: 'long', year: 'numeric' }); $('#wk').textContent = f({ weekday: 'long' }); $('#day').textContent = d.getDate(); $('#when').textContent = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); $('#goog').href = Cal.google(event()); }
function read() {
  const s = $('#msg').value, r = Cal.read(s || 'Kal shaam 5 baje dentist', new Date()); $('#what').value = r.title; $('#date').value = day(r.at); $('#time').value = `${Cal.pad(r.at.getHours())}:${Cal.pad(r.at.getMinutes())}`; $('#len').value = r.end ? [30, 60, 120, 240].reduce((a, b) => Math.abs(b - r.end) < Math.abs(a - r.end) ? b : a) : 60;
  $('#state').textContent = !s ? '' : !r.day && !r.time ? 'No date or time found, so please set them.' : !r.time ? 'No exact time found, so please check it.' : !r.day ? 'No day found, so this is the next time the clock shows it.' : 'Check it once, then add it.'; leaf();
}
$('#msg').oninput = read; for (const i of ['what', 'date', 'time', 'len', 'rem']) $('#' + i).oninput = leaf; $('#eg').onclick = e => { if (e.target.closest('button')) { $('#msg').value = e.target.textContent; read(); } };
$('#ics').onclick = () => { const e = event(); if (!e.at) return; Files.save(new Blob([Cal.ics(e, (crypto.randomUUID?.() || Date.now() + '-' + Math.random()) + '@odd-drawer', new Date())], { type: 'text/calendar' }), 'event.ics'); $('#state').textContent = 'Open the file and tap Add. Your calendar app will remind you.'; };
read();
