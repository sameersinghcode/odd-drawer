const Slides = (() => {
  // Empty lines split slides. In a slide with several lines, a short first line is its heading.
  function read(t) { return t.replace(/\r/g, '').split(/\n\s*\n+/).map(b => b.split('\n').map(l => l.trim()).filter(Boolean)).filter(b => b.length).slice(0, 20).map((l, i) => l.length > 1 && l[0].length <= 70 ? { head: l[0], body: l.slice(1) } : i === 0 || l.join(' ').length <= 60 ? { head: l.join(' '), body: [] } : { head: '', body: l }); }
  return { read };
})();
if (typeof module !== 'undefined') module.exports = Slides;
