// Drawn example pictures, so a tool can show how it works before any photo is chosen.
function scene(n, w = 900, h = 900) {
  const e = Files.canvas(w, h), c = e.getContext('2d'), S = [['#8fd3f4', '#f7e7a9', '#3f8f5a', '#ff7a59'], ['#ffb88c', '#ffe9c9', '#5a4b8a', '#ffd23d'], ['#bfe3d0', '#eaf7ee', '#2f6f73', '#e2456b'], ['#c9c3f5', '#f6e9ff', '#7a4f9a', '#ff9f43']][n % 4], g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, S[0]); g.addColorStop(1, S[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = S[3]; c.beginPath(); c.arc(w * (.25 + .16 * (n % 4)), h * .28, w * .09, 0, 7); c.fill(); c.fillStyle = S[2]; c.globalAlpha = .55; c.beginPath(); c.ellipse(w * .8, h, w * .7, h * .42, 0, 0, 7); c.fill(); c.globalAlpha = 1; c.beginPath(); c.ellipse(w * .2, h * 1.06, w * .8, h * .4, 0, 0, 7); c.fill();
  c.fillStyle = '#fffaf0'; c.fillRect(w * .4, h * .5, w * .26, h * .24); c.fillStyle = S[3]; c.beginPath(); c.moveTo(w * .36, h * .5); c.lineTo(w * .53, h * .35); c.lineTo(w * .7, h * .5); c.fill(); c.fillStyle = S[2]; c.fillRect(w * .5, h * .6, w * .07, h * .14); return e;
}
