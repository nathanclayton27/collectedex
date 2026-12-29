// The first script of every page with scripts ({{{again}}}): what happens when they don't come. Written so that old browsers can read it too.
// One that isn't there: the line lost it. The page loads again by itself, once. Just after an update one can still be the old one from the browser's cache, and then they don't fit together: all of them are fetched again, once.
// If that didn't help, the page says so, with a button: an app on a home screen has no other way to load a page again. Pages whose data doesn't come show the same button (lost() in web/pages.js).
// The scripts set window.fits when they run, and take the note out again. The bar's own (places.js) can be missing: its links work without it.
export const AGAIN = `<script>
(function () {
  var KEY = 'binder-again', going = false;
  function once() { try { if (sessionStorage.getItem(KEY)) return false; sessionStorage.setItem(KEY, 1); return true; } catch (x) { return false; } }
  window.loadAgain = function (text) {
    if (document.getElementById('again')) return;
    var d = document.createElement('div'), p = document.createElement('span'), b = document.createElement('button'), app = document.getElementById('app'), empty = app && !app.getAttribute('data-view'); d.id = 'again'; b.type = 'button'; b.textContent = 'Reload the page'; b.onclick = function () { location.reload(); };
    d.style.cssText = 'position:fixed;z-index:200;left:0;right:0;' + (empty ? 'top:calc(40vh + 74px)' : 'bottom:calc(var(--places,20px) + 10px)') + ';margin:auto;box-sizing:border-box;width:fit-content;max-width:calc(100vw - 24px);display:flex;align-items:center;gap:14px;font:500 16px/1.35 system-ui,sans-serif;color:#0a0c11;' + (text ? 'padding:8px 8px 8px 20px;border-radius:30px;background:#fff;border:1px solid transparent' : '');
    b.style.cssText = 'flex:none;min-height:44px;padding:0 20px;border:1px solid transparent;border-radius:22px;font:600 16px/1.2 system-ui,sans-serif;cursor:pointer;' + (text ? 'background:#0a0c11;color:#fff' : 'background:#fff;color:#0a0c11');
    if (text) { p.textContent = text; p.setAttribute('role', 'alert'); d.appendChild(p); } d.appendChild(b); document.body.appendChild(d);
  };
  function sorry() {
    var app = document.getElementById('app'), l = document.getElementById('load'), p = document.createElement('p');
    if (app) { if (l) l.remove(); p.className = 'failed'; p.textContent = 'The site didn’t load completely. Please reload the page.'; app.replaceChildren(p); }
    loadAgain(app ? '' : 'This page didn’t load completely.');
    ['online', 'pageshow'].forEach(function (on) { addEventListener(on, function (e) { if (on === 'online' || e.persisted) location.reload(); }); });
  }
  addEventListener('error', function (e) {
    var t = e.target; if (window.fits || going) return;
    if (t && t.tagName === 'SCRIPT') {
      if (t.type !== 'module' || /places\\.js$/.test(t.src)) return;
      going = true; if (navigator.onLine === false || !once()) sorry(); else setTimeout(function () { location.reload(); }, 1000);
    } else if (e.error instanceof SyntaxError && /import|export|module/i.test(e.message)) {
      going = true; if (!once()) return sorry();
      Promise.all([].map.call(document.querySelectorAll('link[rel=modulepreload],script[src]'), function (l) { return fetch(l.href || l.src, { cache: 'reload' }); })).then(function () { location.reload(); }, sorry);
    }
  }, true);
  // A style file the line lost: asked for again, twice at most. The browser runs this script when all of them have come or failed.
  function dress(l, n) {
    setTimeout(function () {
      var c = l.cloneNode(false); c.addEventListener('load', function () { l.dispatchEvent(new Event('load')); }); c.addEventListener('error', function () { if (n) dress(c, n - 1); }); l.parentNode.replaceChild(c, l);
    }, n ? 700 : 2500);
  }
  [].forEach.call(document.querySelectorAll('link[rel=stylesheet]'), function (l) { if (!l.sheet) dress(l, 1); });
  addEventListener('load', function () { if (window.fits) try { sessionStorage.removeItem(KEY); } catch (x) {} });
})();
</script>`;
