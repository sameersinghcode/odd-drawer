const QR = (() => {
  const wifi = s => s.replace(/[\\;,:"]/g, '\\$&'), e = encodeURIComponent;
  // Turns what was typed into the text inside the code. Returns { text } or { error }.
  function make(kind, v) {
    const t = k => (v[k] || '').trim();
    if (kind === 'upi') { if (!/^[\w.\-]{2,}@[a-zA-Z][\w.]*$/.test(t('id'))) return { error: 'Type a UPI ID, like name@bank.' }; const a = t('amt').replace(/[,\s₹]/g, ''); if (a && !(+a > 0)) return { error: 'The amount should be a number.' }; return { text: `upi://pay?pa=${t('id')}${t('name') ? '&pn=' + e(t('name')) : ''}${a ? '&am=' + (+a).toFixed(2) : ''}&cu=INR` }; }
    if (kind === 'wifi') return t('ssid') ? { text: `WIFI:T:${v.pass ? 'WPA' : 'nopass'};S:${wifi(v.ssid)};${v.pass ? 'P:' + wifi(v.pass) + ';' : ''};` } : { error: 'Type the Wi-Fi name exactly as phones show it.' };
    if (kind === 'wa') { const n = t('num').replace(/\D/g, ''); return n.length >= 10 && n.length <= 15 ? { text: `https://wa.me/${n.length === 10 ? '91' + n : n}${t('msg') ? '?text=' + e(t('msg')) : ''}` } : { error: 'Type a phone number with its country code.' }; }
    const u = t('url'); if (!u) return { error: 'Paste a link or type some text.' }; return { text: /^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(u) ? 'https://' + u : u };
  }
  return { make };
})();
if (typeof module !== 'undefined') module.exports = QR;
