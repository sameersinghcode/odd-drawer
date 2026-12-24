// Seven tones, two languages. {n} name, {a} amount, {i} what it was for, {d} days late.
const nudge = {
  tones: ['Warm', 'Friendly', 'Clear', 'Direct', 'Firm', 'Serious', 'Final'],
  colours: ['#7fd1a0', '#a8d672', '#e3d552', '#f6b93b', '#f28a35', '#ee6c45', '#e8504f'],
  en: [
    'Hi {n}, hope your week is going well! Whenever you get a minute, the {a} for {i} is still open. No rush at all. Thank you!',
    'Hi {n}, a small reminder that the {a} for {i} is still open. Could you take a look this week? Thank you!',
    'Hi {n}, the {a} for {i} is now {d} late. Could you tell me which day it will be paid?',
    'Hi {n}, the {a} for {i} is {d} late. Please send it by Friday, or tell me today what is holding it up.',
    'Hi {n}, the {a} for {i} is {d} late and I have not had a date from you. I need the payment within 3 days.',
    'Hi {n}, the {a} for {i} is {d} late. I am pausing all work until it is paid. Please pay it within 3 days.',
    'Hi {n}, this is my final reminder. The {a} for {i} is {d} late. If it is not paid within 7 days, I will take formal steps to recover it.',
  ],
  hi: [
    'Hi {n}, umeed hai sab badhiya! Jab time mile, {i} ka {a} dekh lijiyega. Koi jaldi nahi. Thank you!',
    'Hi {n}, chhota sa reminder: {i} ka {a} abhi pending hai. Is hafte ho jaye to accha rahega. Thank you!',
    'Hi {n}, {i} ka {a} ab {d} late hai. Kis din tak payment ho jayegi, bata dijiye?',
    'Hi {n}, {i} ka {a} {d} late hai. Please Friday tak bhej dijiye, ya aaj bata dijiye ki kahan atka hai.',
    'Hi {n}, {i} ka {a} {d} late hai aur abhi tak koi date nahi mili. Mujhe 3 din ke andar payment chahiye.',
    'Hi {n}, {i} ka {a} {d} late hai. Payment aane tak main kaam rok raha hoon. Please 3 din mein clear kar dijiye.',
    'Hi {n}, ye mera aakhri reminder hai. {i} ka {a} {d} late hai. 7 din mein payment nahi aayi to main formal recovery ka process shuru karunga.',
  ],
  suggest: d => (d <= 0 ? 0 : d <= 5 ? 1 : d <= 10 ? 2 : d <= 18 ? 3 : d <= 30 ? 4 : d <= 45 ? 5 : 6),
  write(level, lang, f) {
    const days = Math.max(0, Math.round(+f.days || 0));
    // before the due date the "late" wording would be untrue, so the dial stops at Friendly
    const l = days === 0 ? Math.min(level, 1) : level;
    const d = lang === 'hi' ? days + ' din' : days + (days === 1 ? ' day' : ' days');
    const v = { n: f.name || 'there', a: f.amount || 'payment', i: f.item || 'the last invoice', d };
    return nudge[lang][l].replace(/\{(\w)\}/g, (_, k) => v[k]);
  },
  // words of b, each marked fresh when it is not carried over from a (longest common subsequence)
  diff(a, b) {
    a = a.split(' '); b = b.split(' ');
    const t = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    const out = []; let i = 0;
    for (let j = 0; j < b.length; j++) {
      while (i < a.length && a[i] !== b[j] && t[i + 1][j] >= t[i][j + 1] && t[i + 1][j] === t[i][j]) i++;
      if (i < a.length && a[i] === b[j]) { out.push([b[j], false]); i++; } else out.push([b[j], true]);
    }
    return out;
  },
};
if (typeof module !== 'undefined') module.exports = nudge;
