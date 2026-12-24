// Every tool, the words people use for it, and the files it takes. The home page search and "More tools" links read this.
// takes: image, images (several at once), pdf, pdfs, video, videos, audio, text, texts, sheet, sheets, audios, zip. The first tools listed for a file are the likeliest.
const Tools = (() => {
  const T = (slug, name, group, takes, words) => ({ slug, name, group, takes: takes.split(' ').filter(Boolean), words });
  const ALL = [
    T('under-kb', 'Under KB', 'photo', 'image', 'compress reduce shrink smaller file size kb mb limit form upload exam job application government resize photo jpg jpeg chota kam फोटो छोटा'),
    T('clean-scan', 'Clean Scan', 'paper', 'image images', 'scan scanner document page paper pdf photo to pdf jpg to pdf image to pdf shadow notes homework assignment certificate camscanner aadhaar convert कागज स्कैन'),
    T('hide-it', 'Hide It', 'photo', 'image', 'blur hide censor redact cover pixelate mosaic face number address private screenshot location exif chupana dhundhla छुपाना'),
    T('passport-sheet', 'Passport Sheet', 'photo', 'image', 'passport size photo visa id print 35x45 2x2 stamp size 4x6 a4 sheet studio पासपोर्ट फोटो'),
    T('every-size', 'Every Size', 'photo', 'image', 'resize crop social media instagram youtube thumbnail linkedin facebook whatsapp dp story reel banner cover dimensions ratio post'),
    T('split-bill', 'Split Bill', 'shop', 'image', 'split receipt restaurant hotel dinner lunch friends share divide equally tip tax who owes hisab khana party trip expense बिल हिसाब'),
    T('photo-to-table', 'Photo to Table', 'paper', 'image', 'excel spreadsheet sheet table csv xlsx ocr extract text list photo to excel image to excel price list convert google sheets एक्सेल'),
    T('paper-scrap', 'Paper Scrap', 'video', 'image', 'paper crumple crumpled torn animation transparent clip overlay davinci premiere final cut video editing edit effect mov prores collage'),
    T('sign-lift', 'Sign Lift', 'paper', 'image', 'signature sign transparent png autograph contract document stamp hastakshar दस्तखत हस्ताक्षर'),
    T('long-shot', 'Long Shot', 'photo', 'images image', 'long scrolling screenshot join stitch merge combine chat whole page several screenshots one picture jodna'),
    T('wall-poster', 'Wall Poster', 'paper', 'image', 'big giant large poster print printer a4 pages tile wall decoration banner room blow up enlarge पोस्टर'),
    T('catalogue-maker', 'Catalogue Maker', 'shop', 'images image', 'catalogue catalog product price list pdf whatsapp order shop business brochure menu rate list dukaan कैटलॉग दुकान'),
    T('frame-grab', 'Frame Grab', 'video', 'video', 'video to photo picture frame screenshot still thumbnail capture extract sharp best image from video convert reel'),
    T('tight-cut', 'Tight Cut', 'video', 'audio video', 'silence remove pauses gaps cut trim audio sound voice recording podcast voiceover wav mp3 mp4 video to audio convert shorten'),
    T('any-qr', 'Any QR', 'shop', '', 'qr code qrcode generator upi payment pay wifi wi-fi password link url website whatsapp number sign print scan paytm phonepe gpay क्यूआर'),
    T('quick-bill', 'Quick Bill', 'shop', '', 'invoice bill make create gst receipt upi qr payment customer business freelancer pdf estimate quotation बिल'),
    T('label-sheet', 'Label Sheet', 'shop', 'text', 'label labels sticker price tag tags print names jars plants shelf shop parcel stationery a4 लेबल स्टिकर'),
    T('paper-shuffle', 'Paper Shuffle', 'paper', 'text', 'question paper exam test quiz mcq sets set a b c d shuffle jumble answer key multiple choice teacher school coaching objective shufle questions prashn patra प्रश्न पत्र परीक्षा सेट'),
    T('trace-sheet', 'Trace Sheet', 'paper', 'text', 'handwriting practice tracing worksheet name dotted letters alphabet abc kids child nursery kindergarten write writing cursive hand writing tracng likhna sulekh akshar सुलेख लिखना अक्षर वर्णमाला'),
    T('chat-to-calendar', 'Chat to Calendar', 'text', '', 'calendar reminder remind alarm event meeting appointment date time message whatsapp ics google schedule yaad याद'),
    T('slide-post', 'Slide Post', 'text', 'text', 'carousel instagram linkedin slides post text quote notes design caption content creator slideshow'),
    T('pdf-desk', 'PDF Desk', 'paper', 'pdf pdfs image images', 'pdf join merge combine split separate extract delete remove pages rotate turn reorder arrange organise add jpg to pdf two pdfs one जोड़ना'),
    T('shrink-pdf', 'Shrink PDF', 'paper', 'pdf', 'pdf compress reduce smaller size kb mb limit email upload form small chota'),
    T('sign-pdf', 'Sign PDF', 'paper', 'pdf', 'pdf sign signature fill form name date agreement contract esign add text write hastakshar हस्ताक्षर दस्तखत'),
    T('pdf-to-photos', 'PDF to Photos', 'paper', 'pdf', 'pdf to jpg png image images picture photo convert pages export'),
    T('two-sides', 'Two Sides', 'paper', 'image images', 'id card aadhaar aadhar pan licence license voter front back both sides one page a4 photocopy copy xerox print kyc hotel sim आधार'),
    T('only-for', 'Only For', 'paper', 'image pdf', 'stamp id card proof copy aadhaar aadhar adhar pan passport licence hotel check in sim rent landlord purpose only misuse safe share self attested attest kyc xerox photocopy galat istemal पहचान पत्र मुहर आधार'),
    T('mark-it', 'Mark It', 'photo', 'image images', 'watermark logo name number stamp brand protect photos bulk batch many copyright shop text on photo'),
    T('before-after', 'Before After', 'photo', 'image images', 'before after compare comparison side by side collage two photos transformation salon gym renovation progress'),
    T('album-split', 'Album Split', 'photo', 'image', 'old photos album scan scanned page several prints separate split crop straighten auto crop many photos one picture digitise digitize seperate purani photo family pictures पुरानी फोटो एल्बम अलग'),
    T('fit-to-send', 'Fit to Send', 'video', 'video', 'whatsapp video compress compressor reduce shrink small smaller size mb limit email send big too large status mp4 mov convert chota'),
    T('clip-it', 'Clip It', 'video', 'video', 'trim video cut video part section shorten mute remove sound from video start end crop time kaatna'),
    T('voice-cleaner', 'Voice Cleaner', 'video', 'audio video', 'noise remove removal background noise fan traffic wind hiss clean clear voice audio enhance podcast recording denoise awaaz आवाज'),
    T('sound-out', 'Sound Out', 'video', 'video audio audios', 'video to mp3 mp4 to mp3 extract audio sound song music convert wav m4a ringtone audio converter'),
    T('heic-to-jpg', 'HEIC to JPG', 'photo', 'image images', 'heic heif iphone photo convert converter jpg jpeg png open image format photo to png webp to jpg'),
    T('subtitle-maker', 'Subtitle Maker', 'video', 'video', 'subtitle subtitles caption captions srt text on video words hindi add lines burn lyrics type write reel सबटाइटल'),
    T('reel-shape', 'Reel Shape', 'video', 'video', 'vertical video horizontal landscape portrait 9:16 reel reels shorts story status convert wide tall aspect ratio blur background crop video resize video square 4:5'),
    T('join-clips', 'Join Clips', 'video', 'videos video', 'join merge combine videos clips together one video two videos add attach mix video joiner merger jodna वीडियो जोड़ना'),
    T('photo-cutout', 'Photo Cutout', 'photo', 'image', 'remove background background remover cutout cut out transparent png white background bg eraser erase product photo hatana बैकग्राउंड'),
    T('stock-count', 'Stock Count', 'shop', '', 'stock list inventory count items shop godown warehouse low stock quantity maal track products left स्टॉक'),
    T('name-fill', 'Name Fill', 'paper', 'image', 'certificate certificates names list bulk many invitation invite badge badges name on photo mail merge personalised school event award guest template शादी कार्ड नाम प्रमाणपत्र'),
    T('read-qr', 'Read QR', 'photo', 'image', 'read scan qr code scanner reader decode from photo screenshot gallery what does qr say check link safe fake स्कैन क्यूआर'),
    T('loop-it', 'Loop It', 'video', 'video', 'gif video to gif mp4 to gif animated looping loop sticker meme maker short'),
    T('merge-sheets', 'Merge Sheets', 'paper', 'sheet sheets texts', 'merge combine join excel files csv xlsx sheets spreadsheets several into one duplicates remove duplicate rows consolidate workbook एक्सेल जोड़ना'),
    T('screen-take', 'Screen Take', 'video', '', 'screen recorder record recording screen capture laptop computer desktop tutorial demo webcam camera microphone lecture class video of screen'),
    T('trip-kitty', 'Trip Kitty', 'shop', '', 'trip expenses expense group travel tour goa flat flatmates roommates rent shared settle settle up who owes whom kitty paid friends split trip hisab यात्रा खर्च हिसाब किताब'),
    T('page-numbers', 'Page Numbers', 'paper', 'pdf', 'page numbers number pages pdf numbering add header footer text on pdf watermark pdf draft confidential bates project report thesis पेज नंबर'),
    T('rename-many', 'Rename Many', 'photo', '', 'rename files bulk batch many names photos by date sort organise organize folder numbering find and replace file name zip नाम बदलना'),
    T('list-clean', 'List Clean', 'text', 'text sheet', 'contacts contact list phone numbers mobile emails clean duplicates remove duplicate numbers format country code +91 vcf vcard csv import save whatsapp group broadcast names संपर्क नंबर'),
    T('pace-it', 'Pace It', 'video', 'video', 'speed up video fast faster slow slower slow motion slowmo 2x timelapse time lapse change speed video speed playback fast forward tez dheere'),
    T('statement-to-sheet', 'Statement to Sheet', 'paper', 'pdf', 'bank statement credit card statement pdf to excel csv xlsx convert transactions passbook balance debit credit withdrawal deposit accounts tally password locked खाता बैंक स्टेटमेंट'),
    T('what-changed', 'What Changed', 'text', 'pdfs texts', 'compare difference differences diff two files versions documents contract agreement changes track text compare pdf old new बदलाव फर्क farak antar'),
    T('rent-receipts', 'Rent Receipts', 'paper', '', 'rent receipt kiraya house tenant landlord monthly receipts pdf generator hra pan signature किराया रसीद makaan'),
    T('photo-proof', 'Photo Proof', 'photo', 'image images', 'timestamp time stamp date stamp on photo add date time note place site work delivery meter reading geotag camera many photos bulk तारीख समय फोटो tareekh'),
    T('duty-chart', 'Duty Chart', 'shop', '', 'duty roster rota shift schedule staff employees guards nurses weekly monthly timetable planner night shift days off fair generator ड्यूटी शिफ्ट रोस्टर'),
    T('black-out', 'Black Out', 'paper', 'pdf', 'redact redaction black out blackout hide remove words name number pdf censor private confidential aadhaar account cover permanently safe copy metadata sensitive chupana mitana छुपाना मिटाना काला करना'),
    T('twin-finder', 'Twin Finder', 'photo', 'images', 'duplicate duplicates photos find same similar identical twin double copies cleanup clean gallery best sharpest blurry burst storage full ek jaisi photo डुप्लीकेट एक जैसी फोटो'),
    T('fold-book', 'Fold Book', 'paper', 'pdf', 'booklet print pdf book fold folded imposition two pages per sheet saddle stitch staple zine duplex both sides brochure magazine kitab chapna किताब पुस्तिका छापना'),
    T('message-merge', 'Message Merge', 'text', 'sheet text', 'mail merge personal message bulk names list excel csv whatsapp template customers parents students invite reminder each person personalised sabko message bhejna सबको संदेश नाम सूची'),
    T('chat-to-pdf', 'Chat to PDF', 'text', 'text zip', 'whatsapp chat export exported txt zip convert print pdf history backup save conversation messages record lawyer court read telegram baatcheet chat ka pdf चैट बातचीत'),
    T('join-notes', 'Join Notes', 'video', 'audios audio', 'join merge combine voice notes audio files mp3 m4a ogg opus wav one together whatsapp recordings songs joiner same volume loudness awaaz jodna आवाज जोड़ना ऑडियो'),
    T('measure-it', 'Measure It', 'photo', 'image', 'measure measurement mesure measurment length width height size distance ruler tape scale inch inches cm feet foot photo of table wall floor furniture a4 card dimensions naap naapna lambai chaudai नाप लंबाई चौड़ाई'),
    T('fill-form', 'Fill Form', 'paper', 'pdf image', 'fill form pdf form application write type on pdf text tick cross date blank fillable editor edit pdf fil from feelup form bharna bharo admission bank kyc फॉर्म भरना आवेदन'),
    T('swap-sound', 'Swap Sound', 'video', 'video', 'change replace audio sound music song on video add background music voiceover voice over mute mix bgm backgroud song dubbing soundtrack gaana lagana awaaz badalna गाना लगाना वीडियो में आवाज बदलना'),
    T('cue-cards', 'Cue Cards', 'video', 'text', 'teleprompter telepromter tele prompter autocue script read reading scroll scrolling text speech lines video recording front camera selfie mirror speed anchor news padhna बोलना स्क्रिप्ट भाषण'),
    T('seat-plan', 'Seat Plan', 'shop', 'text sheet', 'seating seat plan chart arrangement seeting wedding table tables guest guests list party event banquet dinner reception family groups shaadi mehmaan baithna शादी मेहमान सूची बैठने'),
    T('nudge-dial', 'Nudge Dial', 'text', '', 'payment reminder polite message late overdue client money due unpaid ask udhaar paisa उधार पैसे'),
    T('word-bill', 'Word Bill', 'text', 'text', 'long message email shorten reading time words meeting cost team cut write'),
    T('table-town', 'Table Town', 'fun', 'text', 'spreadsheet data chart graph city 3d csv excel numbers visual sales'),
    T('scope-creep', 'Scope Creep', 'fun', '', 'freelance freelancer client extra work free changes revision hours scope project'),
    T('overflow', 'Overflow', 'fun', '', 'time week hours busy plan planner management balance commitments yes no'),
    T('gut-coin', 'Gut Coin', 'fun', '', 'decide decision choose choice coin flip toss confused option'),
  ];
  const GROUPS = { photo: 'Photos', video: 'Video and sound', paper: 'Paper and PDF', shop: 'Bills and shop', text: 'Messages and posts', fun: 'Just for fun' };
  const cut = s => s.toLowerCase().normalize('NFC').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean), SKIP = new Set('a an the to of for in on my me i we is it and or with from into need want how do can make please tool app online free some that this get give help ka ki ke ko se hai karna karo chahiye banana mujhe mera meri'.split(' '));
  function near(a, b) { // one slip: a wrong, missing, extra or swapped letter
    if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; let x = a.length, y = b.length; while (x > i && y > i && a[x - 1] === b[y - 1]) x--, y--; return Math.max(x - i, y - i) <= 1 || (x - i === 2 && y - i === 2 && a[i] === b[i + 1] && a[i + 1] === b[i]);
  }
  function hit(q, w) { return w === q ? 3 : q.length > 1 && w.startsWith(q) ? 2 : q.length > 4 && w.length > 3 && q.startsWith(w) ? 1.5 : q.length > 4 && near(q, w) ? 1 : 0; }
  function search(text) { const all = cut(text), q = all.filter(t => !SKIP.has(t)), use = q.length ? q : all; if (!use.length) return []; const r = ALL.map((t, i) => { const n = cut(t.name), w = cut(t.words); let s = 0, got = 0; for (const x of use) { const v = Math.max(1.6 * Math.max(...n.map(y => hit(x, y))), ...w.map(y => hit(x, y))); s += v; if (v) got++; } return { t, i, s: s * got / use.length + (all.length > 1 && ` ${w.join(' ')} `.includes(` ${all.join(' ')} `) ? 2 : 0) }; }).filter(x => x.s), top = Math.max(0, ...r.map(x => x.s)); return r.filter(x => x.s >= top * .34).sort((a, b) => b.s - a.s || a.i - b.i).map(x => x.t); }
  function kind(f) { const e = (f.name.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase() || '', m = f.type || ''; return m === 'application/pdf' || e === 'pdf' ? 'pdf' : m.startsWith('image/') || /^(jpe?g|png|webp|gif|heic|heif|avif|bmp)$/.test(e) ? 'image' : m.startsWith('video/') || /^(mp4|mov|m4v|webm|mkv)$/.test(e) ? 'video' : m.startsWith('audio/') || /^(mp3|wav|m4a|aac|ogg|opus|flac)$/.test(e) ? 'audio' : (/^text\/(plain|csv|markdown|tab)/.test(m) && !/^xls/.test(e)) || /^(txt|csv|tsv|md)$/.test(e) ? 'text' : /^xls[xm]?$/.test(e) || /spreadsheetml|ms-excel/.test(m) ? 'sheet' : e === 'zip' || /^application\/(x-)?zip/.test(m) ? 'zip' : ''; }
  function forFiles(files) { // the file name often says what it is
    const ks = new Set(files.map(kind)); if (ks.size === 2 && ks.has('pdf') && ks.has('image')) return ALL.filter(t => t.slug === 'pdf-desk' || t.slug === 'rename-many'); if (ks.size === 2 && ks.has('video') && ks.has('audio')) return ['swap-sound', 'rename-many'].map(s => ALL.find(t => t.slug === s)); if (ks.size === 2 && ks.has('text') && ks.has('sheet')) return ALL.filter(t => t.slug === 'merge-sheets' || t.slug === 'rename-many'); const extra = files.length > 1 ? ALL.filter(t => t.slug === 'rename-many') : []; /* takes a pile of anything */ if (ks.size !== 1 || ks.has('')) return extra; const k = [...ks][0], many = files.length > 1, n = files.map(f => f.name).join(' ').toLowerCase(), list = ALL.filter(t => t.takes.includes(k) || t.takes.includes(k + 's')), up = s => { const t = list.find(x => x.slug === s); if (t) { list.splice(list.indexOf(t), 1); list.unshift(t); } };
    if (k === 'text') up(/\.(csv|tsv)/.test(n) ? 'table-town' : 'slide-post'); if (k === 'video') up('fit-to-send'); if (many && (k === 'image' || k === 'pdf' || k === 'video' || k === 'audio' || (k === 'text' && files.every(f => /\.[ct]sv$/i.test(f.name))))) { const m = list.filter(t => t.takes.includes(k + 's')); list.splice(0, list.length, ...m); } if (/screen ?shot|screenshot/.test(n)) up(many ? 'long-shot' : 'hide-it'); if (/scan|doc|page|certificate|marksheet/.test(n)) up('clean-scan'); if (/sign/.test(n)) up('sign-lift'); if (/\.hei[cf]/.test(n)) up('heic-to-jpg'); if (/aadha?ar|pan ?card|licen[cs]e|id ?card/.test(n)) up('two-sides'); if (/receipt|bill/.test(n) && !many) up('split-bill'); if (/album/.test(n)) up('album-split'); if (/chat/.test(n)) up('chat-to-pdf'); if (many && k === 'zip') return extra; return [...list, ...extra];
  }
  return { ALL, GROUPS, search, kind, forFiles };
})();
if (typeof module !== 'undefined') module.exports = Tools;
