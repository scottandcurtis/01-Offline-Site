/* TUNED 01 OFFLINE — site script
   1. Config            2. Router (landing / legal views)
   3. Product stage     4. Cart
   5. Consent manager   6. Forms, FAQ, misc */
(function () {
  'use strict';

  /* ───────── 1. CONFIG ───────── */
  var CONFIG = {
    PRICE: '$99',             // shown until Shopify answers; then the live Shopify price is used
    // Shopify headless checkout (Storefront API). Fill all three to switch checkout on. See README.
    SHOPIFY: {
      domain: '',             // e.g. 'tuned-nutrition.myshopify.com'
      storefrontToken: '',    // public Storefront API access token (Headless sales channel)
      variantId: '',          // e.g. 'gid://shopify/ProductVariant/1234567890' or just 1234567890
      apiVersion: '2026-04',
      country: 'AU'
    },
    FORMS: 'netlify',         // contact + newsletter go to Netlify Forms when the site is hosted on Netlify
    CONSENT_VERSION: '2026-11-draft'
  };
  // Settings live in js/config.js so nobody has to touch this file.
  (function (o) {
    if (!o) return;
    if (o.price) CONFIG.PRICE = o.price;
    if (o.forms !== undefined) CONFIG.FORMS = o.forms;
    if (o.shopify) for (var k in o.shopify) if (o.shopify[k] !== undefined && o.shopify[k] !== null) CONFIG.SHOPIFY[k] = String(o.shopify[k]).trim();
  })(window.TUNED_CONFIG);
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ───────── 2. ROUTER ───────── */
  var VIEWS = ['privacy', 'terms', 'cookies', 'refunds', 'shipping'];
  var landing = $('#landing');
  function route(initial) {
    var h = (location.hash || '').replace('#', '');
    var isView = VIEWS.indexOf(h) > -1;
    $('#cart').hidden = true; document.body.classList.remove('no-scroll');
    document.documentElement.classList.toggle('in-view', isView);
    landing.hidden = isView;
    $$('.view').forEach(function (v) { v.hidden = v.id !== h; });
    if (isView) {
      window.scrollTo(0, 0);
      var t = $('#' + h + ' h1'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
    } else {
      Stage.measure();
      var el = h && document.getElementById(h);
      if (el) el.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
      else if (!initial) window.scrollTo(0, 0);
    }
    Stage.kick(true);
  }

  /* ───────── 3. PRODUCT STAGE ─────────
     One persistent fixed canvas. Pose is a pure function of scroll position: every section
     contributes keyframes, the product blends between them and never resets. Nothing moves
     unless the page scrolls. The chocolate pour works the same way, so it scrubs both ways. */
  var TAU = Math.PI * 2, PI = Math.PI, HP = Math.PI / 2, TIP = 2.05, MOB_ING = 1.87;
  // x: viewport fraction · oy: vertical offset (screen heights) · s: tub height (screen heights)
  // ry/rx/rz radians · lum: environment brightness · lid: 0 on, 1 off
  // at: position inside the section (0 = entry, 1 = exit) · arc: bow the path into this keyframe up (-) or down (+)
  // dock (mobile): park at a screen edge, part off-screen, behind the copy
  var POSES = {
    desktop: {
      hero:    [{ x: .75, oy: .03, s: .74, ry: 0, rx: .16, rz: 0 }, { x: .73, oy: 0, s: .72, ry: -.35, rx: .12, rz: -.06 }],
      // half-turn spin while it lifts and swings out to the right
      intro:   [{ x: .78, oy: .02, s: .82, ry: PI + .15, rx: .04, rz: .07, arc: -.12 }, { x: .80, oy: -.02, s: .86, ry: PI + .55, rx: -.06, rz: .10 }],
      // dives across to the left and tips its top toward you
      actives: [{ x: .22, oy: .02, s: .80, ry: 1.71, rx: .42, rz: -.06, arc: .12, lum: 1.4 }, { x: .24, oy: -.02, s: .78, ry: 2.03, rx: .30, rz: -.10, lum: 1.4 }],
      // lies on its side like a technical drawing and turns on its own axis
      specs:   [{ x: .14, oy: .20, s: .58, ry: TAU, rx: .06, rz: HP, lum: 1.4 }, { x: .30, oy: .16, s: .58, ry: TAU - 2.2, rx: .06, rz: HP, lum: 1.4 }],
      // stands back up, close-up on the back label, panning from the base to the lid
      formula: [{ x: .80, oy: .30, s: 1.0, ry: TAU + 1.75, rx: 0, rz: -.02, arc: -.14 }, { x: .80, oy: -.28, s: 1.0, ry: TAU + 2.05, rx: 0, rz: .02 }],
      // hero shot beside the buy box, slow turn
      buy:     [{ x: .26, oy: .06, s: .70, ry: 2 * TAU - .7, rx: .14, rz: -.03, lum: 1.1, arc: .12 }, { x: .27, oy: .04, s: .70, ry: 2 * TAU + .1, rx: .14, rz: 0, lum: 1.1 }],
      // swings through a curve, banking into it
      faq:     [{ at: 0, x: .86, oy: .26, s: .48, ry: 2 * TAU + .6, rx: .12, rz: .28 }, { at: .5, x: .76, oy: 0, s: .60, ry: 2 * TAU + 1.3, rx: .04, rz: .02 }, { at: 1, x: .86, oy: -.26, s: .48, ry: 2 * TAU + 2.0, rx: .12, rz: -.28 }],
      // drops in with a spin and lands centre stage
      final:   [{ x: .50, oy: .04, s: .50, ry: 3 * TAU, rx: .06, rz: 0, lum: 1.15, arc: -.16 }, { x: .50, oy: .04, s: .50, ry: 3 * TAU, rx: .06, rz: 0, lum: 1.15 }]
    },
    mobile: {
      hero:    [{ x: .50, oy: .06, s: .48, ry: 0, rx: .14, rz: 0, lum: 1.1 }, { x: .50, oy: .02, s: .46, ry: -.30, rx: .10, rz: -.05 }],
      intro:   [{ dock: 'r', oy: .04, s: .80, ry: PI + .2, rx: .05, rz: .06, arc: -.12 }, { dock: 'r', oy: -.04, s: .80, ry: PI + .6, rx: 0, rz: .04 }],
      // mobile: the tub stands front and centre showing the ingredients panel, then slides behind the copy
      actives: [{ at: 0, x: .50, oy: .08, s: .62, ry: MOB_ING - .12, rx: .10, rz: 0, arc: .14, lum: 1.4 }, { at: .32, dock: 'l', oy: .04, s: .80, ry: MOB_ING + .1, rx: .30, rz: -.06, lum: 1.4 }, { at: 1, dock: 'l', oy: -.04, s: .80, ry: MOB_ING + .3, rx: .28, rz: -.04, lum: 1.4 }],
      specs:   [{ x: .30, oy: .30, s: .40, ry: TAU, rx: .06, rz: HP, lum: 1.4 }, { x: .66, oy: .28, s: .40, ry: TAU - 2.6, rx: .06, rz: HP, lum: 1.4 }],
      formula: [{ dock: 'r', oy: .26, s: 1.0, ry: TAU + 1.75, rx: 0, rz: 0, arc: -.14 }, { dock: 'r', oy: -.26, s: 1.0, ry: TAU + 2.05, rx: 0, rz: 0 }],
      buy:     [{ dock: 'l', oy: .06, s: .70, ry: 2 * TAU - .7, rx: .14, rz: -.04, lum: 1.1, arc: .12 }, { dock: 'l', oy: .02, s: .70, ry: 2 * TAU + .1, rx: .14, rz: 0, lum: 1.1 }],
      faq:     [{ at: 0, dock: 'r', oy: .28, s: .56, ry: 2 * TAU + .6, rx: .1, rz: .25 }, { at: .5, dock: 'r', oy: 0, s: .70, ry: 2 * TAU + 1.3, rx: .04, rz: .02 }, { at: 1, dock: 'r', oy: -.28, s: .56, ry: 2 * TAU + 2.0, rx: .1, rz: -.25 }],
      final:   [{ x: .50, oy: .04, s: .42, ry: 3 * TAU, rx: .06, rz: 0, lum: 1.15, arc: -.16 }, { x: .50, oy: .04, s: .42, ry: 3 * TAU, rx: .06, rz: 0, lum: 1.15 }]
    }
  };
  // The chocolate pour. `a` = where the screen centre sits relative to the brown section's top (pourOut)
  // or bottom (drainIn), in screen heights. lin: move 1:1 with the scroll (the tub rides the page).
  function pourSet(s1, s2, dx) {
    return {
      pourOut: [
        { a: -.45, x: .30, oy: -.20, s: s1, ry: 1.80, rx: .04, rz: -TIP, lid: 1, lum: 1.4 },
        { a: .05,  x: .30, oy: -.20, s: s1, ry: 1.95, rx: .04, rz: -TIP, lid: 1, lum: 1.4, pour: 1, lin: 1 },
        { a: .85,  x: .30, oy: -1.0, s: s1, ry: 1.95, rx: .04, rz: -TIP, lid: 1, lum: 1.4, pour: 1, lin: 1 }],
      drainIn: [
        { a: -.42, x: dx, oy: 1.05, s: s2, ry: TAU - .5, rx: .34, rz: 0, lid: 1, lum: 1.3, pour: 1 },
        { a: -.10, x: dx, oy: .38,  s: s2, ry: TAU - .4, rx: .34, rz: 0, lid: 1, lum: 1.3, pour: 1, lin: 1 },
        { a: .26,  x: dx, oy: .12,  s: s2, ry: TAU - .2, rx: .30, rz: 0, lid: 1, lum: 1.3, pour: 1, drain: 1, lin: 1 }]
    };
  }
  var POUR = { desktop: pourSet(.50, .52, .42), mobile: pourSet(.34, .46, .50) };
  var KEYS = ['x', 'oy', 's', 'ry', 'rx', 'rz', 'lum', 'pour', 'drain', 'lid'];
  var DEF = { x: .5, oy: 0, s: .5, ry: 0, rx: 0, rz: 0, lum: 1, pour: 0, drain: 0, lid: 0 };

  var Stage = (function () {
    var canvas = $('#stage'), fallback = $('#stage2d'), pourSec = $('#flavour'), glow = $('#glow'), shot = $('#heroShot'), scanEl = $('#scan');
    var pourSvg = pourSec ? $('.pourfill', pourSec) : null, pourPath = pourSvg ? $('path', pourSvg) : null;
    var frames = [], endDocY = Infinity, vw = 1, vh = 1, mobile = false, FT = 0, FH = 0, PW = 1;
    var cur = null, target = null, raf = 0, gl = null, landX = null;
    var TUB_W = 105 / 142.4;   // true width / height of the model
    var TUB_ASPECT = 0.76;   // with a little tilt allowance
    var PEEK = .44;          // share of the screen width a docked tub keeps on screen (mobile)
    var SHOT_W = 105 / 142.4 * 1.07, SHOT_AR = 1154 / 745, SHOT_CY = .495, SCAN = .22; // hero photo: width vs tub height, aspect, vertical anchor; scan length (screens)

    function measure() {
      var hd = $('.head'); if (hd) document.documentElement.style.setProperty('--head-h', hd.offsetHeight + 'px');
      vw = document.documentElement.clientWidth; vh = window.innerHeight;
      mobile = vw < 900;
      var set = mobile ? POSES.mobile : POSES.desktop, PP = mobile ? POUR.mobile : POUR.desktop;
      var maxW = mobile ? .70 : .44, cap = (maxW * vw) / (TUB_ASPECT * vh), past = false;
      frames = [];
      function make(p, y) {
        var f = { y: y, lin: !!p.lin, arc: p.arc || 0 };
        // after the pour section the tub is "poured and refilled" for good, so the brown never comes back
        KEYS.forEach(function (k) { f[k] = p[k] != null ? p[k] : (past && (k === 'pour' || k === 'drain') ? 1 : DEF[k]); });
        if (p.dock) {
          var w = f.s * vh * TUB_W;
          f.x = p.dock === 'r' ? 1 + w / 2 / vw - PEEK : PEEK - w / 2 / vw;
        } else f.s = Math.min(f.s, cap);
        return f;
      }
      if (pourSec) {
        FT = pourSec.offsetTop; FH = pourSec.offsetHeight; PW = pourSec.clientWidth;
        if (pourSvg) pourSvg.setAttribute('viewBox', '0 0 ' + PW + ' ' + FH);
      }
      var secs = $$('[data-pose]');
      secs.forEach(function (sec, idx) {
        var name = sec.getAttribute('data-pose'), top = sec.offsetTop, bottom = top + sec.offsetHeight;
        if (name === 'flavour') {
          PP.pourOut.forEach(function (p) { frames.push(make(p, top + p.a * vh)); });
          // off-screen hand-over: the emptied tub has left with the page, the next one waits below the fold
          frames.push(make(PP.pourOut[PP.pourOut.length - 1], bottom + PP.drainIn[0].a * vh - 2));
          PP.drainIn.forEach(function (p) { frames.push(make(p, bottom + p.a * vh)); });
          past = true; return;
        }
        var P = set[name]; if (!P) return;
        var beforePour = secs[idx + 1] && secs[idx + 1].getAttribute('data-pose') === 'flavour';
        var afterPour = idx && secs[idx - 1].getAttribute('data-pose') === 'flavour';
        var inset = Math.min(vh * (mobile ? .24 : .28), sec.offsetHeight / 2);
        var y0 = top + (afterPour ? vh * .56 : inset), y1 = bottom - (beforePour ? vh * .78 : inset);
        if (y1 < y0) y1 = y0;
        P.forEach(function (p, i) {
          var at = p.at == null ? (i ? 1 : 0) : p.at;
          frames.push(make(p, y0 + (y1 - y0) * at));
        });
      });
      frames.sort(function (a, b) { return a.y - b.y; });
      if (frames.length) frames[0].y = Math.max(frames[0].y, vh / 2); // exact hero pose at the very top of the page
      // hold the front-on hero pose while the scan line runs, so photo and model stay locked together,
      // and let the tub travel with the page so the hero layout (copy, tub, buttons) stays intact
      // Mobile hero: seat the product in the gap the layout reserves for it.
      var gap = $('#hero .hero__gap');
      if (mobile && gap && gap.offsetHeight && frames.length > 1) {
        var gr = gap.getBoundingClientRect(), gc = gr.top + window.pageYOffset + gr.height / 2;
        frames[0].oy = (gc - vh / 2) / vh; frames[0].y = vh / 2;
        frames[0].s = Math.min(.56, gr.height * 1.02 / vh, cap);
        frames[1].s = frames[0].s;
      }
      var hero = $('#hero');
      if (frames.length > 1) {
        var hold = {}; for (var k in frames[0]) hold[k] = frames[0][k];
        hold.y = frames[0].y + vh * SCAN; hold.arc = 0; hold.lin = true; hold.oy = frames[0].oy - SCAN; // rides up with the hero copy
        if (frames[1].y < hold.y + vh * .1) frames[1].y = hold.y + vh * .1; // make room for the hold
        frames.splice(1, 0, hold);
        // after the scan the tub keeps travelling with the hero (turning as it goes) until the next section takes it
        var he = frames[2] && frames[1] === hold ? frames[2] : null;
        if (he && he.y < (hero ? hero.offsetTop + hero.offsetHeight : 0)) { he.oy = frames[0].oy - (he.y - frames[0].y) / vh; he.lin = true; }
      }
      var fin = $('#final-stage');
      endDocY = fin ? fin.getBoundingClientRect().top + window.pageYOffset + fin.offsetHeight / 2 : Infinity;
      if (gl) gl.resize(vw, vh);
    }

    function ease(t) { return t * t * t * (t * (6 * t - 15) + 10); }

    function poseAt(scrollY) {
      if (!frames.length) return null;
      var vc = scrollY + vh / 2, a = frames[0], b = frames[0], t = 0;
      if (vc >= frames[frames.length - 1].y) a = b = frames[frames.length - 1];
      else for (var i = 0; i < frames.length - 1; i++) {
        if (vc >= frames[i].y && vc < frames[i + 1].y) {
          a = frames[i]; b = frames[i + 1];
          t = (vc - a.y) / Math.max(1, b.y - a.y); break;
        }
      }
      if (reduceMotion.matches) t = t < .5 ? 0 : 1; // no in-between motion: settle on the nearest keyframe
      var e = ease(t), p = {}, lin = b.lin;
      KEYS.forEach(function (k) { p[k] = a[k] + (b[k] - a[k]) * (lin || k === 'pour' || k === 'drain' ? t : e); });
      if (b.arc && a !== b) p.oy += b.arc * Math.sin(PI * t);
      // Vertical: viewport-centred during the journey, then pinned to the final stage so it leaves with the page.
      var docY = Math.min(vc + p.oy * vh, endDocY);
      p.sy = (docY - scrollY) / vh;
      return p;
    }

    /* The brown: a solid shape in the section below the tub. Its surface waves as it rises (filling) and
       as it retreats (draining), with a splash where the stream lands and a funnel where it is drawn off. */
    function brown(p) {
      p._fill = p._drainTip = null;
      if (!pourSec || !pourPath) return false;
      var cl = function (v) { return Math.max(0, Math.min(1, v)); };
      var fill = cl((p.pour - .10) / .80), dr = cl((p.drain - .02) / .90);
      if (fill <= 0 || dr >= .999) { pourPath.setAttribute('d', ''); return false; }
      var sy0 = window.pageYOffset, W = PW, H = FH, N = 64;
      var fillDoc = (sy0 + vh) + (FT - (sy0 + vh)) * fill;
      var drainDoc = (FT + FH) + (Math.min(sy0, FT + FH) - 20 - (FT + FH)) * dr;
      var yT = Math.min(H, fillDoc - FT), yB = Math.min(H, drainDoc - FT);
      var A1 = Math.min(70, W * .07) * Math.pow(Math.sin(PI * fill), .6);
      var A2 = Math.min(46, W * .05) * Math.pow(Math.sin(PI * dr), .6);
      var sx = landX == null ? (p.x + .14) * vw : landX, mx = p.x * vw;
      var F = dr > 0 ? Math.min(180, H * .15) * Math.min(1, dr * 6) * (1 - dr * .35) : 0;
      var sig = 1.2 * .13 * p.s * vh, top = [], bot = [];
      for (var i = 0; i <= N; i++) {
        var x = i / N * W, u = x / W;
        var t = yT - A1 * (.55 * Math.sin(u * TAU * 1.15 + fill * 11) + .45 * Math.sin(u * TAU * 2.6 - fill * 17))
                   - A1 * 1.7 * Math.exp(-Math.pow((x - sx) / (W * .075), 2));
        var b = dr > 0 ? yB + A2 * (.6 * Math.sin(u * TAU * 1.3 - dr * 12) + .4 * Math.sin(u * TAU * 3.1 + dr * 8))
                       + F * Math.exp(-Math.pow((x - mx) / sig, 2)) : H + 2;
        top.push(x.toFixed(1) + ',' + t.toFixed(1)); bot.push(x.toFixed(1) + ',' + Math.max(t, b).toFixed(1));
      }
      pourPath.setAttribute('d', 'M' + top.join('L') + 'L' + bot.reverse().join('L') + 'Z');
      p._fill = (fillDoc - sy0) / vh;
      p._drainTip = dr > 0 ? (Math.min(drainDoc + F * .84, FT + FH) - 4 - sy0) / vh : null;
      return true;
    }

    function apply(p) {
      // Hero: the real product photo sits exactly over the 3D tub. As you start to scroll a scan line sweeps
      // down it: above the line the tub is already 3D, below it is still the photo. No cross-fade.
      var scan = Math.max(0, Math.min(1, window.pageYOffset / (vh * SCAN)));
      p._photo = 1 - scan;
      if (shot) {
        var w = p.s * vh * SHOT_W, hgt = w * SHOT_AR, sx0 = p.x * vw - w / 2, sy0 = p.sy * vh - hgt * SHOT_CY;
        shot.style.width = w + 'px';
        shot.style.transform = 'translate(' + sx0 + 'px,' + sy0 + 'px)';
        shot.style.clipPath = shot.style.webkitClipPath = 'inset(' + (scan * 100).toFixed(2) + '% -10% -10% -10%)';
        shot.style.visibility = scan < 1 ? 'visible' : 'hidden';
        if (scanEl) {
          var lw = w * 1.12, ly = sy0 + hgt * scan;
          scanEl.style.width = lw + 'px';
          scanEl.style.transform = 'translate(' + (p.x * vw - lw / 2) + 'px,' + ly + 'px)';
          scanEl.style.opacity = scan > 0 && scan < 1 ? Math.pow(Math.sin(PI * scan), .35).toFixed(3) : 0;
        }
      }
      var calm = brown(p) || p.lid > .6;   // no glow, haze or bloom while the lid is off or the brown is on screen
      document.documentElement.classList.toggle('calm', calm); p.calm = calm;
      if (glow) { var gs = p.s * vh * 1.9; glow.style.width = glow.style.height = gs + 'px'; glow.style.transform = 'translate(' + (p.x * vw - gs / 2) + 'px,' + (p.sy * vh - gs / 2) + 'px)'; glow.style.opacity = p.lum > 1.3 ? .3 : 1; }
      if (gl) { var lx = gl.draw(p, vw, vh); if (lx != null) landX = lx; }
      else if (fallback) {
        var h = p.s * vh;
        fallback.style.height = h + 'px';
        fallback.style.transform = 'translate(' + (p.x * vw) + 'px,' + (p.sy * vh) + 'px) translate(-50%,-50%) rotate(' + (-p.rz) + 'rad)';
        $('.tub2d__label', fallback).style.backgroundPositionX = (((.5 - p.ry / TAU) % 1 + 1) % 1 * 100 * 1.47 - 23) + '%';
      }
    }

    function tick() {
      raf = 0;
      var done = true;
      if (!cur || reduceMotion.matches || Math.abs(target.sy - cur.sy) > 1.1) { cur = target; }
      else KEYS.concat('sy').forEach(function (k) {
        // the pour is scrubbed straight from the scroll; easing it would replay the pour when a link jumps past it
        if (k === 'pour' || k === 'drain') { cur[k] = target[k]; return; }
        var d = target[k] - cur[k];
        if (Math.abs(d) > .0004) { cur[k] += d * .22; done = false; } else cur[k] = target[k];
      });
      apply(cur);
      if (!done) raf = requestAnimationFrame(tick);
    }

    function kick(snap) {
      if (landing.hidden) return;
      // Metal sheen on the silver sections tracks the scroll position, like light moving across brushed steel.
      document.documentElement.style.setProperty('--sheen', Math.round(window.pageYOffset * .45) + 'px');
      target = poseAt(window.pageYOffset);
      if (!target) return;
      if (snap) cur = null;
      if (!raf) raf = requestAnimationFrame(tick);
    }

    function init() {
      try { gl = buildGL(canvas, function () { kick(true); }); } catch (e) { gl = null; }
      if (!gl) { canvas.hidden = true; fallback.hidden = false; }
      measure(); kick(true);
      window.addEventListener('scroll', function () { kick(false); }, { passive: true });
      var lastW = vw, rT;
      window.addEventListener('resize', function () {
        clearTimeout(rT);
        rT = setTimeout(function () {
          // ignore mobile URL-bar height jitter
          if (document.documentElement.clientWidth === lastW && Math.abs(window.innerHeight - vh) < 130) return;
          lastW = document.documentElement.clientWidth; measure(); kick(true);
        }, 120);
      });
      if (window.ResizeObserver) new ResizeObserver(function () { measure(); kick(true); }).observe(landing);
      if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', function () { kick(true); });
    }
    return { init: init, measure: measure, kick: kick };
  })();

  /* Three.js tub. Radius comes from the 330 × 105 mm print label (circumference 330 mm → radius 52.5 mm). */
  function buildGL(canvas, onReady) {
    if (!window.THREE) return null;
    var T = window.THREE;
    var renderer = new T.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x000000, 0);

    var scene = new T.Scene();
    var FOV = 26, DIST = 12;
    var camera = new T.PerspectiveCamera(FOV, 1, .1, 50);
    camera.position.set(0, 0, DIST);
    var visH = 2 * DIST * Math.tan(T.MathUtils.degToRad(FOV / 2));

    // Studio environment, drawn procedurally (no external image).
    var ec = document.createElement('canvas'); ec.width = 1024; ec.height = 512;
    var c = ec.getContext('2d');
    var g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#232932'); g.addColorStop(.5, '#090b0f'); g.addColorStop(1, '#020203');
    c.fillStyle = g; c.fillRect(0, 0, 1024, 512);
    function soft(x, y, w, h, col) {
      var gr = c.createRadialGradient(x, y, 0, x, y, Math.max(w, h));
      gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
      c.save(); c.translate(x, y); c.scale(w / Math.max(w, h), h / Math.max(w, h)); c.translate(-x, -y);
      c.fillStyle = gr; c.fillRect(x - 600, y - 600, 1200, 1200); c.restore();
    }
    soft(300, 170, 70, 240, 'rgba(255,255,255,1)');     // key strip, front-left
    soft(700, 150, 40, 210, 'rgba(225,235,245,.85)');   // fill strip, front-right
    soft(520, 40, 320, 50, 'rgba(255,255,255,.6)');     // overhead
    soft(512, 250, 150, 40, 'rgba(235,240,246,.55)');   // low front card: gives the chrome foil something to mirror
    soft(512, 235, 460, 110, 'rgba(255,255,255,.42)');  // broad front wash: chrome foil reads as bright silver
    soft(512, 330, 300, 30, 'rgba(20,24,30,.9)');       // dark horizon line for contrast in the mirror
    soft(930, 250, 50, 150, 'rgba(0,169,232,.9)');      // blue rim
    soft(90, 280, 40, 120, 'rgba(0,169,232,.45)');
    soft(430, 300, 70, 60, 'rgba(255,120,200,.3)');     // holographic foil picks these up
    soft(600, 210, 60, 70, 'rgba(90,255,220,.3)');
    var eq = new T.CanvasTexture(ec); eq.mapping = T.EquirectangularReflectionMapping; eq.encoding = T.sRGBEncoding;
    var pm = new T.PMREMGenerator(renderer);
    var env = pm.fromEquirectangular(eq).texture; pm.dispose(); eq.dispose();
    scene.environment = env;

    var key = new T.DirectionalLight(0xffffff, .85); key.position.set(-3, 4, 6); scene.add(key);
    var rim = new T.DirectionalLight(0x00a9e8, .8); rim.position.set(5, 1.5, -4); scene.add(rim);
    var amb = new T.AmbientLight(0xffffff, .22); scene.add(amb);

    // Model in millimetres, then normalised to height 1. Short, wide tub; ribbed screw lid the same width as the body.
    // Proportions measured from the studio photo: label runs almost to the base, glossy shoulder band, then the lid.
    var R = 52.5, LABEL_Y = 9, LABEL_H = 105, TOTAL = 142.4, INNER = R - 8.7, RIM = 140.6, FLOOR = 12, FULL = 136;
    var plastic = new T.MeshPhysicalMaterial({ color: 0x050607, roughness: .12, metalness: 0, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.25 });
    var lidMat = new T.MeshPhysicalMaterial({ color: 0x060607, roughness: .28, metalness: 0, clearcoat: .6, clearcoatRoughness: .25, envMapIntensity: 1, transparent: true });
    var ribMat = new T.MeshStandardMaterial({ color: 0x060607, roughness: .42, metalness: 0, flatShading: true, envMapIntensity: 1, transparent: true });
    var cocoa = new T.MeshStandardMaterial({ color: 0x4a2817, roughness: 1, metalness: 0, envMapIntensity: .2 });
    // Matte label stock; foil areas come from the print file's second plate via the metalness/roughness map.
    var labelMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1, envMapIntensity: 2.0 });
    labelMat.metalnessMap = labelMat.roughnessMap = new T.DataTexture(new Uint8Array([0, 148, 0]), 1, 1, T.RGBFormat);

    function arc(pts, cx, cy, r, a0, a1, n) {
      for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; pts.push(new T.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r)); }
    }
    var tub = new T.Group(), y0 = -TOTAL / 2;

    // Jar: flat base, rounded heel, straight wall, tight shoulder, neck, rounded rim, then the inside wall and floor,
    // so with the lid off you see a real opening: the back lip and the inside, not a hole.
    var jp = [new T.Vector2(0, 0), new T.Vector2(R - 6, 0)];
    arc(jp, R - 6, 6, 6, -HP, 0, 10);
    jp.push(new T.Vector2(R, 116));
    arc(jp, R - 2.5, 116, 2.5, 0, HP, 6);
    jp.push(new T.Vector2(R - 6.5, 118.5), new T.Vector2(R - 6.5, RIM - 1.1));
    arc(jp, R - 7.6, RIM - 1.1, 1.1, 0, PI, 8);
    jp.push(new T.Vector2(INNER, 15), new T.Vector2(INNER - 3, 11.5), new T.Vector2(0, 11.5));
    var jar = new T.Mesh(new T.LatheGeometry(jp, 128), plastic); jar.position.y = y0; tub.add(jar);
    // Powder level inside the tub: drops as it pours out, rises as it is poured back in.
    var fillDisc = new T.Mesh(new T.CircleGeometry(INNER - .2, 64), cocoa);
    fillDisc.rotation.x = -HP; tub.add(fillDisc);

    // Lid: fine vertical ribs all the way round, soft rounded top edge, shallow recessed panel. No tamper tab.
    var lidG = new T.Group(), LR = R - .35, LID_Y = 121, SK = 17;
    var rg = new T.CylinderGeometry(LR, LR, SK, 168, 1, true), rp = rg.attributes.position;
    for (var i = 0; i < rp.count; i++) { if ((i % 169) % 2) { rp.setX(i, rp.getX(i) * 1.012); rp.setZ(i, rp.getZ(i) * 1.012); } }
    rg.computeVertexNormals();
    var rib = new T.Mesh(rg, ribMat); rib.position.y = y0 + LID_Y + SK / 2; lidG.add(rib);
    var lp = [new T.Vector2(LR + .2, LID_Y + SK - .5)];
    arc(lp, LR - 4, LID_Y + SK, 4.4, 0, HP, 8);
    lp.push(new T.Vector2(LR - 10, LID_Y + SK + 4.4), new T.Vector2(LR - 11.5, LID_Y + SK + 3.2), new T.Vector2(0, LID_Y + SK + 3.2));
    var cap = new T.Mesh(new T.LatheGeometry(lp, 128), lidMat); cap.position.y = y0; lidG.add(cap);
    tub.add(lidG);

    var label = new T.Mesh(new T.CylinderGeometry(R + .25, R + .25, LABEL_H, 180, 1, true), labelMat);
    label.position.y = y0 + LABEL_Y + LABEL_H / 2; tub.add(label);

    tub.scale.setScalar(1 / TOTAL);
    var pivot = new T.Group(), labelReady = false; pivot.add(tub); scene.add(pivot);
    pivot.visible = false;

    // Atmosphere: soft smoke cards behind and in front of the tub. They shift with the tub's rotation (scroll), never on a clock.
    var sc = document.createElement('canvas'); sc.width = sc.height = 256;
    var sx = sc.getContext('2d'), rs = 7;
    function rnd() { rs = (rs * 16807) % 2147483647; return rs / 2147483647; }
    for (var q = 0; q < 26; q++) {
      var bx = 64 + rnd() * 128, by = 64 + rnd() * 128, br = 28 + rnd() * 52;
      var sg = sx.createRadialGradient(bx, by, 0, bx, by, br);
      sg.addColorStop(0, 'rgba(255,255,255,' + (.05 + rnd() * .09) + ')'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      sx.fillStyle = sg; sx.fillRect(0, 0, 256, 256);
    }
    var smokeTex = new T.CanvasTexture(sc), haze = new T.Group(), puffs = [];
    [[-.10, -.34, -.7, 2.3, 0x9fdcff, .55], [.30, .10, -.8, 2.0, 0x2aa9e8, .50], [-.34, .26, -.6, 1.6, 0xffffff, .30],
     [.12, -.46, .62, 1.5, 0xdfeaf2, .42], [-.30, -.40, .70, 1.2, 0x9fdcff, .30], [.36, -.30, .66, 1.0, 0xffffff, .26]].forEach(function (d, i) {
      var m = new T.Mesh(new T.PlaneGeometry(d[3], d[3]), new T.MeshBasicMaterial({ map: smokeTex, color: d[4], transparent: true, opacity: d[5], depthWrite: false, depthTest: i < 3, toneMapped: false, blending: i === 1 ? T.AdditiveBlending : T.NormalBlending }));
      m.position.set(d[0], d[1], d[2]); m.userData = { x: d[0], y: d[1], o: d[5], k: i * 1.7 }; haze.add(m); puffs.push(m);
    });
    haze.visible = false; scene.add(haze);

    // The stream: one solid brown ribbon, depth-tested against the tub so it starts inside the jar,
    // comes out over the lip, and on the way back in disappears behind the front lip.
    var BROWN = new T.Color(0x4a2616).convertSRGBToLinear(), SEG = 64;
    var stream = (function () {
      var gm = new T.BufferGeometry(), idx = [];
      gm.setAttribute('position', new T.BufferAttribute(new Float32Array((SEG + 1) * 6), 3));
      for (var i = 0; i < SEG; i++) { var k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      gm.setIndex(idx);
      var m = new T.Mesh(gm, new T.MeshBasicMaterial({ color: BROWN, side: T.DoubleSide, toneMapped: false }));
      m.frustumCulled = false; m.visible = false; scene.add(m); return m;
    })();
    function shape(from, to, fx, fy, fz, fw) {
      var pa = stream.geometry.attributes.position, i0 = Math.round(from * SEG), i1 = Math.round(to * SEG);
      if (i1 - i0 < 1) return;
      for (var i = 0; i <= SEG; i++) {
        var u = i / SEG, e = .004, x = fx(u), y = fy(u), z = fz(u);
        var tx = fx(Math.min(1, u + e)) - fx(Math.max(0, u - e)), ty = fy(Math.min(1, u + e)) - fy(Math.max(0, u - e));
        var tl = Math.sqrt(tx * tx + ty * ty) || 1, nx = -ty / tl, ny = tx / tl, w = fw(u) / 2;
        pa.setXYZ(i * 2, x + nx * w, y + ny * w, z); pa.setXYZ(i * 2 + 1, x - nx * w, y - ny * w, z);
      }
      pa.needsUpdate = true; stream.geometry.setDrawRange(i0 * 6, (i1 - i0) * 6); stream.visible = true;
    }
    var vS = new T.Vector3(), vM = new T.Vector3(), vB = new T.Vector3();
    function lerp(a, b, t) { return a + (b - a) * t; }
    function streams(p, visW, w) {
      stream.visible = false;
      var H = p.s * visH, lx = null;
      pivot.updateMatrixWorld(true);
      vM.set(0, RIM / TOTAL - .5, 0); pivot.localToWorld(vM);                         // centre of the opening
      if (p.drain < .001 && p.pour > .004 && p.pour < .996) {            // out of the tub, into the box below
        vS.set(0, .22, 0); pivot.localToWorld(vS);                        // starts inside the jar, hidden by its walls
        var ax = vM.x - vS.x, ay = vM.y - vS.y, al = Math.sqrt(ax * ax + ay * ay) || 1; ax /= al; ay /= al;
        var surf = -((p._fill == null ? 1.04 : p._fill) - .5) * visH;
        var yEnd = Math.min(vM.y - .05, surf - .06), dx = ax * H * .55, lift = Math.max(0, ay) * H * .10, drop = vM.y - yEnd;
        var K = .22, head = Math.min(1, p.pour / .14), tail = Math.max(0, (p.pour - .86) / .14);
        var fx = function (u) { if (u < K) return lerp(vS.x, vM.x, u / K); var v = (u - K) / (1 - K); return vM.x + dx * (2 * v - v * v); };
        var fy = function (u) { if (u < K) return lerp(vS.y, vM.y, u / K); var v = (u - K) / (1 - K); return vM.y + lift * 2 * v * (1 - v) - drop * v * v; };
        var fz = function (u) { return u < K ? lerp(vS.z, vM.z, u / K) : vM.z; };
        var fw = function (u) { var v = Math.max(0, (u - K) / (1 - K)); return H * (.30 - .15 * Math.min(1, v * 1.4) + .08 * Math.max(0, v - .85) / .15); };
        shape(tail, head, fx, fy, fz, fw);
        lx = (fx(1) / visW + .5) * w;
      } else if (p.drain > .002 && p.drain < .998 && p._drainTip != null) { // from the brown above, back into the tub
        var level = Math.max(0, Math.min(1, 1 - p.pour + p.drain));
        vB.set(0, (FLOOR + level * (FULL - FLOOR)) / TOTAL - .5, 0); pivot.localToWorld(vB);
        var yTop = -(p._drainTip - .5) * visH + .03, l1 = yTop - vM.y;
        var l2 = Math.sqrt((vM.x - vB.x) * (vM.x - vB.x) + (vM.y - vB.y) * (vM.y - vB.y));
        if (l1 > .01) {
          var K2 = l1 / (l1 + l2), h2 = Math.min(1, p.drain / .08), t2 = Math.max(0, (p.drain - .92) / .08);
          shape(t2, h2,
            function (u) { return u < K2 ? vM.x : lerp(vM.x, vB.x, (u - K2) / (1 - K2)); },
            function (u) { return u < K2 ? yTop - l1 * u / K2 : lerp(vM.y, vB.y, (u - K2) / (1 - K2)); },
            function (u) { return u < K2 ? vM.z : lerp(vM.z, vB.z, (u - K2) / (1 - K2)); },
            function (u) { return H * .13 * (1 - .12 * u); });
        }
      }
      return lx;
    }

    var loader = new T.TextureLoader();
    function prep(tex, srgb) {
      if (srgb) tex.encoding = T.sRGBEncoding;
      tex.wrapS = T.RepeatWrapping; tex.offset.x = .5; // label centre faces the camera at ry = 0
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); return tex;
    }
    var TEX = window.TUNED_TEX || { label: 'img/label.jpg', foil: 'img/label-foil.png' };
    loader.load(TEX.label, function (tex) {
      labelMat.map = prep(tex, true); labelMat.needsUpdate = true;
      labelReady = true; pivot.visible = true; onReady();
    });
    loader.load(TEX.foil, function (tex) {
      prep(tex, false); labelMat.metalnessMap = tex; labelMat.roughnessMap = tex; labelMat.needsUpdate = true; onReady();
    }, undefined, function () { onReady(); });

    return {
      resize: function (w, h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
      draw: function (p, w, h) {
        var visW = visH * (w / h);
        pivot.position.set((p.x - .5) * visW, -(p.sy - .5) * visH, 0);
        pivot.scale.setScalar(p.s * visH);
        pivot.rotation.set(p.rx, 0, p.rz);
        tub.rotation.y = p.ry;
        // lid lifts off along the tub's axis and fades
        var l = Math.max(0, Math.min(1, p.lid));
        lidG.position.y = l * 50; lidG.visible = l < .98;
        lidMat.opacity = ribMat.opacity = 1 - Math.max(0, (l - .35) / .6);
        var level = Math.max(0, Math.min(1, 1 - p.pour + p.drain));
        fillDisc.position.y = y0 + FLOOR + level * (FULL - FLOOR); fillDisc.visible = level > .01;
        labelMat.envMapIntensity = 2.0 * p.lum; plastic.envMapIntensity = 1.25 * p.lum; amb.intensity = .22 * p.lum;
        pivot.visible = labelReady && p._photo < .999;
        haze.visible = pivot.visible && !p.calm; haze.position.copy(pivot.position); haze.scale.setScalar(p.s * visH);
        for (var i = 0; i < puffs.length; i++) {
          var u = puffs[i].userData, ph = p.ry * .9 + u.k;
          puffs[i].position.x = u.x + Math.sin(ph) * .10; puffs[i].position.y = u.y + Math.cos(ph * .7) * .05;
          puffs[i].rotation.z = ph * .35;
          puffs[i].material.opacity = u.o * (p.lum > 1.3 ? .55 : 1);
        }
        var lx = streams(p, visW, w);
        renderer.render(scene, camera);
        return lx;
      }
    };
  }

  /* ───────── 4. SHOPIFY (headless) ─────────
     Cart lives on the page; at checkout a Shopify cart is created through the Storefront API with
     cartCreate and the buyer is sent to its checkoutUrl (Shopify-hosted, Shop Pay / Apple Pay / Google Pay). */
  var Shop = (function () {
    var S = CONFIG.SHOPIFY || {}, on = !!(S.domain && S.storefrontToken && (S.variantId || S.productHandle));
    function gid(v) { v = String(v); return /^gid:/.test(v) ? v : 'gid://shopify/ProductVariant/' + v; }
    function gql(query, variables) {
      var host = String(S.domain).replace(/^https?:\/\//, '').replace(/\/.*$/, '');
      return fetch('https://' + host + '/api/' + S.apiVersion + '/graphql.json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': S.storefrontToken },
        body: JSON.stringify({ query: query, variables: variables || {} })
      }).then(function (r) { if (!r.ok) throw new Error('Shopify HTTP ' + r.status); return r.json(); })
        .then(function (j) { if (j.errors && j.errors.length) throw new Error(j.errors[0].message); return j.data; });
    }
    function money(m) {
      try { return new Intl.NumberFormat('en-AU', { style: 'currency', currency: m.currencyCode, minimumFractionDigits: +m.amount % 1 ? 2 : 0 }).format(+m.amount); }
      catch (e) { return '$' + m.amount; }
    }
    // Either a variant ID, or just the product's URL handle (then the first variant is used).
    var pending = null;
    function variant() {
      if (pending) return pending;
      pending = (S.variantId
        ? gql('query V($id: ID!, $country: CountryCode) @inContext(country: $country) { node(id: $id) { ... on ProductVariant { id availableForSale price { amount currencyCode } } } }',
            { id: gid(S.variantId), country: S.country }).then(function (d) { return d.node; })
        : gql('query P($h: String!, $country: CountryCode) @inContext(country: $country) { product(handle: $h) { variants(first: 1) { nodes { id availableForSale price { amount currencyCode } } } } }',
            { h: S.productHandle, country: S.country }).then(function (d) {
              var v = d.product && d.product.variants.nodes[0];
              if (!v) throw new Error('Product "' + S.productHandle + '" not found on the Headless channel');
              return v;
            }));
      pending.catch(function () { pending = null; });
      return pending;
    }
    function checkout(qty) {
      return variant().then(function (v) {
        return gql('mutation C($input: CartInput!) { cartCreate(input: $input) { cart { checkoutUrl } userErrors { field message } } }',
          { input: { lines: [{ merchandiseId: v.id, quantity: qty }], buyerIdentity: { countryCode: S.country } } });
      })
        .then(function (d) {
          var r = d.cartCreate;
          if (r.userErrors && r.userErrors.length) throw new Error(r.userErrors[0].message);
          if (!r.cart || !r.cart.checkoutUrl) throw new Error('No checkout URL');
          return r.cart.checkoutUrl;
        });
    }
    return { on: on, variant: variant, checkout: checkout, money: money };
  })();

  /* ───────── 4b. CART ───────── */
  var Cart = (function () {
    var qty = (store.get('tuned.cart') || {}).qty || 0;
    var drawer = $('#cart'), lastFocus = null;
    function render() {
      $$('[data-cart-count]').forEach(function (n) { n.textContent = qty; });
      $('#cart-empty').hidden = qty > 0; $('#cart-line').hidden = qty === 0;
      $('#cart-qty').value = qty || 1;
      $('#cart-dec').disabled = qty <= 1; $('#cart-inc').disabled = qty >= 10;
      if (Shop.on) $('#checkout').disabled = qty === 0;
      store.set('tuned.cart', { qty: qty });
    }
    function open() {
      lastFocus = document.activeElement; drawer.hidden = false;
      document.body.classList.add('no-scroll'); $('#cart-close').focus();
    }
    function close() { drawer.hidden = true; document.body.classList.remove('no-scroll'); if (lastFocus) lastFocus.focus(); }
    function init() {
      var q = $('#qty');
      $('#qty-dec').addEventListener('click', function () { q.value = Math.max(1, (+q.value || 1) - 1); });
      $('#qty-inc').addEventListener('click', function () { q.value = Math.min(10, (+q.value || 1) + 1); });
      q.addEventListener('change', function () { q.value = Math.min(10, Math.max(1, Math.round(+q.value) || 1)); });
      $('#add-to-cart').addEventListener('click', function () {
        qty = Math.min(10, qty + (+q.value || 1)); render(); open();
        $('#cart-status').textContent = 'Added. Cart now holds ' + qty + '.';
      });
      $('#cart-remove').addEventListener('click', function () { qty = 0; render(); });
      var cq = $('#cart-qty');
      function setQty(n) { qty = Math.min(10, Math.max(1, Math.round(n) || 1)); render(); $('#cart-status').textContent = 'Cart now holds ' + qty + '.'; }
      $('#cart-dec').addEventListener('click', function () { setQty(qty - 1); });
      $('#cart-inc').addEventListener('click', function () { setQty(qty + 1); });
      cq.addEventListener('change', function () { setQty(+cq.value); });
      var co = $('#checkout'), note = $('#checkout-note');
      co.addEventListener('click', function () {
        if (!Shop.on || !qty) return;
        co.disabled = true; co.textContent = 'Loading…'; note.hidden = true;
        Shop.checkout(qty).then(function (url) { window.location.href = url; }).catch(function () {
          co.disabled = false; co.textContent = 'Checkout';
          note.textContent = 'Checkout could not be opened. Please try again in a moment.'; note.hidden = false;
        });
      });
      // coming back from Shopify with the Back button: reset the button, not stuck on "Loading…"
      window.addEventListener('pageshow', function () { if (Shop.on) { co.textContent = 'Checkout'; co.disabled = qty === 0; } });
      $$('[data-cart-open]').forEach(function (b) { b.addEventListener('click', open); });
      $('#cart-close').addEventListener('click', close);
      $('#cart-scrim').addEventListener('click', close);
      drawer.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') close();
        if (e.key === 'Tab') {
          var f = $$('button:not([disabled]),a[href]', drawer).filter(function (n) { return n.offsetParent !== null; });
          if (!f.length) return;
          if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
          else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
        }
      });
      render();
    }
    return { init: init };
  })();

  /* ───────── 5. CONSENT MANAGER ─────────
     The site ships with zero analytics or advertising tags. Anything added later
     (Meta Pixel, GA4, embeds) must be registered through TunedConsent.register so
     it cannot load before the visitor opts in. */
  var Consent = (function () {
    var KEY = 'tuned.consent', state = store.get(KEY), queue = { analytics: [], marketing: [] };
    var banner = $('#consent'), prefs = $('#consent-prefs');
    function run(cat) { if (state && state[cat]) { queue[cat].splice(0).forEach(function (fn) { try { fn(); } catch (e) {} }); } }
    function save(a, m) {
      state = { analytics: !!a, marketing: !!m, version: CONFIG.CONSENT_VERSION, at: new Date().toISOString() };
      store.set(KEY, state); banner.hidden = true; prefs.hidden = true; run('analytics'); run('marketing');
    }
    function openPrefs() {
      $('#c-analytics').checked = !!(state && state.analytics); $('#c-marketing').checked = !!(state && state.marketing);
      banner.hidden = false; prefs.hidden = false; $('#c-analytics').focus();
    }
    function init() {
      if (!state || state.version !== CONFIG.CONSENT_VERSION) { state = null; banner.hidden = false; }
      $('#consent-accept').addEventListener('click', function () { save(true, true); });
      $('#consent-reject').addEventListener('click', function () { save(false, false); });
      $('#consent-manage').addEventListener('click', function () { prefs.hidden ? openPrefs() : (prefs.hidden = true); });
      $('#consent-save').addEventListener('click', function () { save($('#c-analytics').checked, $('#c-marketing').checked); });
      $$('[data-consent-open]').forEach(function (b) { b.addEventListener('click', openPrefs); });
    }
    window.TunedConsent = {
      register: function (cat, fn) { if (queue[cat]) { queue[cat].push(fn); run(cat); } },
      get: function () { return state; }
    };
    return { init: init };
  })();

  /* ───────── 6. FORMS, FAQ, MISC ───────── */
  /* Forms: posted to Netlify Forms (contact enquiries and newsletter sign-ups appear in the Netlify dashboard,
     with email notifications if you switch them on). Each submission carries a consent record. */
  function initForms() {
    $$('form[data-form]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var out = $('.form__status', form), btn = $('button[type=submit]', form);
        if (!form.checkValidity()) { form.reportValidity(); return; }
        var wording = (($('[data-consent-wording]', form) || {}).textContent || '').replace(/\s+/g, ' ').trim();
        form.elements.consent_wording.value = wording;
        form.elements.consent_at.value = new Date().toISOString();
        form.elements.consent_version.value = CONFIG.CONSENT_VERSION;
        var fail = function () {
          out.textContent = 'Sorry, that didn’t send. Please try again, or write to us at PO Box 2006, Parkdale VIC 3195.';
          out.className = 'form__status is-warn'; btn.disabled = false;
        };
        if (CONFIG.FORMS !== 'netlify' || !/^https?:/.test(location.protocol)) { fail(); return; }
        btn.disabled = true; out.className = 'form__status'; out.textContent = 'Sending…';
        fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(form)).toString() })
          .then(function (r) {
            if (!r.ok) throw new Error(r.status);
            form.reset(); btn.disabled = false; out.className = 'form__status is-ok';
            out.textContent = form.getAttribute('data-form') === 'newsletter' ? 'You’re subscribed. Check your inbox soon.' : 'Thanks. We’ll get back to you shortly.';
          }).catch(fail);
      });
    });
  }
  function initFaq() {
    $$('.faq__q').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!open));
        document.getElementById(btn.getAttribute('aria-controls')).hidden = open;
      });
    });
  }
  function initMisc() {
    $$('[data-year]').forEach(function (n) { n.textContent = new Date().getFullYear(); });
    $$('[data-price]').forEach(function (n) { if (CONFIG.PRICE) n.textContent = CONFIG.PRICE; else n.hidden = true; });
    if (Shop.on) Shop.variant().then(function (v) {
      if (!v) return;
      if (v.price) $$('[data-price]').forEach(function (n) { n.textContent = Shop.money(v.price); n.hidden = false; });
      if (v.availableForSale === false) { var a = $('#add-to-cart'); a.disabled = true; a.textContent = 'Sold out'; }
    }).catch(function () { /* keep the fallback price */ });
    var co = $('#checkout');
    if (!Shop.on) { co.disabled = true; co.textContent = 'Checkout — coming soon'; $('#checkout-note').hidden = false; }
    var nav = $('#nav'), tog = $('#nav-toggle');
    tog.addEventListener('click', function () {
      var o = tog.getAttribute('aria-expanded') === 'true';
      tog.setAttribute('aria-expanded', String(!o)); nav.classList.toggle('is-open', !o);
    });
    // Mobile buy bar: on when no purchase control (hero, buy, final, contact, footer) is on screen.
    var bar = $('#buybar');
    if (bar && window.IntersectionObserver) {
      var seen = {}, io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { seen[e.target.id || e.target.className] = e.isIntersecting; });
        var on = !Object.keys(seen).some(function (k) { return seen[k]; });
        bar.classList.toggle('is-on', on); bar.setAttribute('aria-hidden', String(!on));
        $('a', bar).tabIndex = on ? 0 : -1;
      }, { threshold: .12 });
      ['#hero', '#flavour', '#buy', '#final', '.contact', '.foot'].forEach(function (q) { var n = $(q); if (n) io.observe(n); });
    }
    $('#consent-manage').addEventListener('click', function () { this.setAttribute('aria-expanded', String(!$('#consent-prefs').hidden)); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) { nav.classList.remove('is-open'); tog.setAttribute('aria-expanded', 'false'); } });
  }

  Stage.init(); Cart.init(); Consent.init(); initForms(); initFaq(); initMisc();
  window.addEventListener('hashchange', function () { route(false); });
  route(true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { Stage.measure(); Stage.kick(true); });
})();
