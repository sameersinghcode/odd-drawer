const Care = (() => {
  const LINK = /^(?:https?:\/\/\S+|(?:www\.)?[\w-]+(?:\.[\w-]+)*\.(?:com|in|org|net|be|co|me|dev|app|io|shop|store)(?:\/\S*)?)$/i;
  function cards(text) { return text.replace(/\r\n?/g, '\n').split(/\n\s*\n/).map(b => b.split('\n').map(l => l.trim()).filter(Boolean)).filter(b => b.length).map(([name, ...rest]) => { const link = rest.find(l => LINK.test(l)) || ''; return { name, link, steps: rest.filter(l => !LINK.test(l)).map(l => l.replace(/^(?:[•·▪*–-]|\d{1,2}[.)])\s+/, '')) }; }); }
  const pages = (n, copies, per = 8) => { const all = []; for (let i = 0; i < n; i++) for (let k = 0; k < copies; k++) all.push(i); return Array.from({ length: Math.ceil(all.length / per) }, (_, p) => all.slice(p * per, p * per + per)); };
  function wrap(s, wide, max) { const out = []; let l = ''; for (const w of s.split(/\s+/)) { const n = l ? l + ' ' + w : w; if (wide(n) <= max || !l) l = n; else { out.push(l); l = w; } } out.push(l); return out; }
  return { cards, pages, wrap, LINK };
})();
if (typeof module !== 'undefined') module.exports = Care;
