const Fold = (() => {
  // Pages for each side of each sheet, left then right. 0 is a blank page. Sides go front, back, front, back.
  function sides(n, rtl = false) { const all = Math.ceil(n / 4) * 4, at = p => p <= n ? p : 0, out = []; for (let i = 0; i < all / 4; i++) for (const s of [[all - 2 * i, 2 * i + 1], [2 * i + 2, all - 2 * i - 1]]) out.push((rtl ? s.reverse() : s).map(at)); return out; }
  // Where a w by h page (as seen, after its own turn) sits in one half of the sheet, as large as fits and centred. slot 0 is left.
  function fit(w, h, W, H, slot) { const k = Math.min(W / 2 / w, H / h); return { k, x: slot * W / 2 + (W / 2 - w * k) / 2, y: (H - h * k) / 2 }; }
  // pdf-lib turns a drawing around its own corner: how far to move it so a page with a saved turn lands in place. w h before the turn.
  const shift = (rot, w, h) => rot === 90 ? [0, w] : rot === 180 ? [w, h] : rot === 270 ? [h, 0] : [0, 0];
  // A note or stamp is drawn to fill its own frame on the page: scale and move for its picture (PDF 32000, 12.5.5)
  function place(box, m, rect) { const xs = [], ys = []; for (const x of [box[0], box[2]]) for (const y of [box[1], box[3]]) { xs.push(m[0] * x + m[2] * y + m[4]); ys.push(m[1] * x + m[3] * y + m[5]); } const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, r = [Math.min(rect[0], rect[2]), Math.min(rect[1], rect[3]), Math.abs(rect[2] - rect[0]), Math.abs(rect[3] - rect[1])]; if (!(w > 0 && h > 0)) return null; const a = r[2] / w, d = r[3] / h; return [a, 0, 0, d, r[0] - x0 * a, r[1] - y0 * d]; }
  function flat(g, doc) { // stamps, signatures and filled boxes sit on top of a page: draw them into it, or they would be lost
    const { PDFName: N, PDFDict, PDFArray, PDFNumber, PDFRawStream, PDFStream, pushGraphicsState, popGraphicsState, concatTransformationMatrix, drawObject } = PDFLib, list = g.node.Annots(); let lost = 0; if (!list) return 0; const nums = a => a instanceof PDFArray ? a.asArray().map(x => { const v = doc.context.lookup(x); return v instanceof PDFNumber ? v.asNumber() : 0; }) : null;
    for (let i = 0; i < list.size(); i++) { let kind = ''; try { const a = list.lookup(i, PDFDict); kind = String(a.lookup(N.of('Subtype'))); const flag = a.lookupMaybe(N.of('F'), PDFNumber)?.asNumber() || 0; if (kind === '/Link' || kind === '/Popup' || flag & 2) continue; const ap = a.lookupMaybe(N.of('AP'), PDFDict); let ref = ap?.get(N.of('N')), s = ref && doc.context.lookup(ref); if (s instanceof PDFDict && !(s instanceof PDFStream)) { const as = a.lookup(N.of('AS')); ref = as && s.get(as); s = ref && doc.context.lookup(ref); if (!s) continue; } if (!s?.dict) { if (kind !== '/Widget' || a.has(N.of('V'))) lost++; continue; }
        const box = nums(s.dict.lookup(N.of('BBox'))), m = nums(s.dict.lookup(N.of('Matrix'))) || [1, 0, 0, 1, 0, 0], rect = nums(a.lookup(N.of('Rect'))), t = box && rect && place(box, m, rect); if (!t) continue; s.dict.set(N.of('Subtype'), N.of('Form')); const key = g.node.newXObject('Note', ref); g.pushOperators(pushGraphicsState(), concatTransformationMatrix(...t), drawObject(key), popGraphicsState()); } catch { lost++; } } return lost;
  }
  return { sides, fit, shift, place, flat };
})();
if (typeof module !== 'undefined') module.exports = Fold;
