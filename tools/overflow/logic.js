const week = {
  free: sleep => Math.max(1, 168 - 7 * sleep),
  used: list => list.reduce((a, c) => a + c.hours, 0),
  // first come, first kept: everything after the week is full has to fall out
  fits(list, free) { let t = 0; return list.map(c => (t += c.hours) <= free); },
  verdict(free, used) {
    const left = +(free - used).toFixed(1), h = n => n + (n === 1 ? ' hour' : ' hours');
    if (left < 0) return { over: true, big: h(-left) + ' over', small: 'There is no more week. Something falls out whether you pick it or not.' };
    if (left < 7) return { big: h(left) + ' left', small: 'That is under an hour a day for being ill, being late, or being human.' };
    return { big: h(left) + ' left', small: `About ${+(left / 7).toFixed(1)} a day that still belong to you.` };
  },
  no: name => `Thanks for thinking of me for “${name}”. I looked at my week honestly and I can't give it the time it needs, so I'm going to say no rather than do it badly. If it can wait, ask me again next month.`,
};
if (typeof module !== 'undefined') module.exports = week;
