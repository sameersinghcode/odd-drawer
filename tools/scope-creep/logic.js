// Pure maths and wording, shared by the page and the tests.
const scope = {
  sum(job) {
    const free = job.extras.filter(e => !e.paid).reduce((a, e) => a + e.hours, 0);
    const paid = job.extras.filter(e => e.paid).reduce((a, e) => a + e.hours, 0);
    const rate = job.hours > 0 ? job.price / job.hours : 0;
    return {
      free, paid, rate,
      now: job.hours + free > 0 ? job.price / (job.hours + free) : 0,
      lost: free * rate,
      size: job.hours > 0 ? free / job.hours : 0, // 1 = as big as the project itself
    };
  },
  mood(size) {
    return size === 0 ? 'Fast asleep' : size < .1 ? 'Awake and curious' : size < .25 ? 'Getting comfortable'
      : size < .5 ? 'Asking what else you do' : size < .9 ? 'Has moved in' : 'This is its project now';
  },
  hrs: h => (h < 1 ? Math.round(h * 60) + ' min' : (+h.toFixed(2)) + (h === 1 ? ' hour' : ' hours')),
  message(job, money) {
    const list = job.extras.filter(e => !e.paid);
    if (!list.length) return '';
    const s = scope.sum(job);
    return `Hi! Quick check-in on the project.\n\nSince we agreed the original scope, these have come up:\n${list.map(e => `• ${e.name} (${scope.hrs(e.hours)})`).join('\n')}\n\nTogether that's ${scope.hrs(s.free)} on top of the plan. I'm glad to do them. At our agreed rate they come to ${money(s.lost)}.\n\nShall I add that to the invoice, or would you like to swap something out instead?`;
  },
};
if (typeof module !== 'undefined') module.exports = scope;
