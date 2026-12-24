const gut = {
  // crypto, not Math.random: a coin people rely on should be fair
  flip: () => crypto.getRandomValues(new Uint8Array(1))[0] & 1,
  read(pick, other, ms) {
    const s = (ms / 1000).toFixed(1) + ' seconds';
    if (pick === null) return { torn: true, head: 'You really are torn.', body: 'No hope either way means both are fine. Let the coin have this one.' };
    if (ms < 1500) return { head: pick + '.', body: `It took you ${s}. You knew before you opened this page.` };
    if (ms < 4000) return { head: 'Probably ' + pick + '.', body: `It took you ${s}. That is a lean, not a doubt.` };
    return { torn: true, head: `A soft yes to ${pick}.`, body: `It took you ${s}. You could live with ${other}, so the coin is allowed a vote.` };
  },
};
if (typeof module !== 'undefined') module.exports = gut;
