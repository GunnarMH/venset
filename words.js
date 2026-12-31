// The museum's two tongues (CONTENT.md): Norwegian unless the visitor has chosen English. The choice is kept in localStorage['venset:lang'], which every page here reads; ?lang=no or ?lang=en in an address goes before it.
// All that the pages say themselves stands in content/ui.json, { key: { no, en } }. The page waits for it: whoever imports this module has the words.
const KEY = 'venset:lang', tongue = l => l === 'en' ? 'en' : 'no', heard = [];
const kept = () => { try { return localStorage.getItem(KEY); } catch { return null; } };       // a browser may refuse to remember

export let LANG = tongue(new URLSearchParams(location.search).get('lang') ?? kept());
export const other = () => LANG === 'no' ? 'en' : 'no';
export const missing = new Set();                           // what was asked for and is not in ui.json in the tongue it was asked for in: the tests read it

const UI = await (async () => {                             // a small server may be busy for a moment
  for (let n = 0; ; n++) try { const r = await fetch('content/ui.json'); if (!r.ok) throw new Error(`content/ui.json: ${r.status}`); return await r.json(); }
  catch (e) { if (n === 2) { console.warn(e); return {}; } await new Promise(r => setTimeout(r, 400 * (n + 1))); }
})();

// The words of a key, with what stands in braces filled in; a filling may be a function, asked each time. literal: the English, said if the file has not the key at all.
export function T(key, literal = '', fill = {}) {
  const e = UI[key]; if (!e?.[LANG]) missing.add(`${LANG} ${key}`);
  return (e?.[LANG] || e?.en || literal).replace(/\{(\w+)\}/g, (all, k) => k in fill ? typeof fill[k] === 'function' ? fill[k]() : fill[k] : all);
}
// The words of a card, a photograph or a picture, { no, en }. Norwegian is the one that counts: where the English is empty it stands in, but never the other way round.
export const W = pair => pair?.[LANG] || pair?.no || '';

// What stands written in the page itself: data-t is its text, data-t-label its aria-label, data-t-title its title
function wear() {
  document.documentElement.lang = LANG;
  for (const e of document.querySelectorAll('[data-t], [data-t-label], [data-t-title]')) {
    const { t, tLabel, tTitle } = e.dataset;
    if (t) e.textContent = T(t, e.textContent); if (tLabel) e.setAttribute('aria-label', T(tLabel, e.getAttribute('aria-label'))); if (tTitle) e.title = T(tTitle, e.title);
  }
  for (const e of document.querySelectorAll('[data-t="tongue.other"]')) e.lang = other();       // the other tongue's name is said in that tongue
}
// from now on in this tongue, here and on every page. onSpeak: what else has to be said anew
export function speak(l) {
  if (tongue(l) === LANG) return; LANG = tongue(l); try { localStorage.setItem(KEY, LANG); } catch { /* then only as long as the page is open */ }
  const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(history.state, '', u); }       // the choice just made goes before the address it came by
  wear(); for (const f of heard) f(LANG);
}
export const onSpeak = f => { heard.push(f); };
wear();
