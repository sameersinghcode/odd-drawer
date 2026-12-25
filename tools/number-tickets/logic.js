const Tickets = (() => {
  const KIND = { stub: [1, 7], ticket: [2, 5], token: [4, 10] }; // across, down
  function pages(n, per, stack) { // which ticket goes in each place on each page. stack: each place runs on through the pages, so cut piles are already in order
    const p = Math.ceil(n / per); return Array.from({ length: p }, (_, i) => Array.from({ length: per }, (_, k) => stack ? k * p + i : i * per + k).map(v => v < n ? v : -1)); }
  const label = (v, last, pre = '') => pre + String(v).padStart(Math.max(3, String(last).length), '0');
  return { KIND, pages, label };
})();
if (typeof module !== 'undefined') module.exports = Tickets;
