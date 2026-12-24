const bill = {
  WPM: 238, // average silent reading speed for English non-fiction, Brysbaert 2019 meta-analysis
  filler: [/^(hi|hey|hello|dear)\b[^.!?]{0,30}$/i, /hope (this|you|all|everyone)\b.*(well|great|good|finds)/i, /just (wanted|checking|circling|following|a quick)/i, /circl(e|ing) back|touch(ing)? base|per my last|as you (all )?(may|might) (already )?know/i, /please (feel free|do not hesitate|don'?t hesitate)/i, /thank(s| you) (so much |all |everyone )?(in advance|for your (time|patience|understanding))/i, /needless to say|at the end of the day|going forward|without further ado|it goes without saying/i, /^(best|kind|warm) regards|^cheers/i],
  words: s => (s.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’.-]*/gu) || []).length,
  split: t => (t.match(/[^\n.!?।]+(?:[.!?।]+(?=\s|$)|[.!?।](?=\S)[^\n.!?।]*)*[.!?।]*/g) || []).map(s => s.trim()).filter(s => bill.words(s)),
  lines: t => bill.split(t).map(s => ({ text: s, words: bill.words(s), filler: bill.filler.some(r => r.test(s)) })),
  secs: (words, people) => words / bill.WPM * 60 * people,
  time(s) {
    s = Math.round(s); if (s < 60) return s + 's';
    const m = Math.floor(s / 60); if (m < 60) return m + 'm ' + String(s % 60).padStart(2, '0') + 's';
    return Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm';
  },
};
if (typeof module !== 'undefined') module.exports = bill;
