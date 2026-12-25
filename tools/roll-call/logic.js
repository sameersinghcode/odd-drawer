const Roll = (() => {
  const names = s => s.split('\n').map(l => l.trim().replace(/^\d{1,3}[.)]\s+/, '').replace(/\s+/g, ' ')).filter(Boolean); // "1. Asha" pasted from a list becomes "Asha"
  const days = (y, m, off = '', hol = []) => Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => { const w = new Date(y, m - 1, i + 1).getDay(); return { d: i + 1, w, off: off.includes(w), hol: hol.includes(i + 1) }; }); // m: 1 to 12
  function dates(s, last) { const ok = [], bad = []; for (const t of s.split(/[\s,;]+/).filter(Boolean)) { const v = +t; Number.isInteger(v) && v >= 1 && v <= last ? ok.push(v) : bad.push(t); } return { ok, bad }; }
  const ROWS = 28; // on each page
  function pages(list) { const n = Math.max(1, Math.ceil((list.length + (list.length ? 1 : 0)) / ROWS)); return Array.from({ length: n }, (_, p) => Array.from({ length: ROWS }, (_, i) => ({ no: p * ROWS + i + 1, name: list[p * ROWS + i] || '' }))); }
  return { names, days, dates, pages, ROWS };
})();
if (typeof module !== 'undefined') module.exports = Roll;
