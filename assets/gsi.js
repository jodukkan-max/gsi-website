/* ================= GSI inner pages: shared motion & UI ================= */
(function(){
  'use strict';
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;
  var $ = function(s, c){ return (c || document).querySelector(s); };
  var $$ = function(s, c){ return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function(v, a, b){ return Math.min(b, Math.max(a, v)); };
  var root = document.documentElement;

  /* ---------- page curtain ---------- */
  var curtain = $('#curtain');
  function lift(){
    if (curtain) { curtain.classList.add('up'); curtain.classList.remove('down'); setTimeout(function(){ if (curtain.classList.contains('up')) curtain.style.visibility = 'hidden'; }, 1000); }
    root.classList.remove('is-loading');
  }
  /* lift as soon as the page is ready; do not wait for every image */
  if (RM) lift(); else requestAnimationFrame(function(){ setTimeout(lift, 250); });
  window.addEventListener('pageshow', function(e){ if (e.persisted) lift(); });
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || RM || !curtain) return;
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|https?:|javascript:)/.test(href) || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    curtain.style.visibility = ''; curtain.classList.remove('up'); curtain.classList.add('down');
    setTimeout(function(){ window.location.href = href; }, 520);
  });

  /* ---------- split headings ---------- */
  $$('.split').forEach(function(el){
    var idx = 0, walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function(node){
      var frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(function(p){
        if (!p) return;
        if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
        var w = document.createElement('span'); w.className = 'w';
        var wi = document.createElement('span'); wi.className = 'wi'; wi.style.setProperty('--i', idx++);
        wi.textContent = p; w.appendChild(wi); frag.appendChild(w);
      });
      node.parentNode.replaceChild(frag, node);
    });
  });

  /* ---------- reveal ---------- */
  var reveal = $$('.rv, .rv-scale, .split');
  if ('IntersectionObserver' in window && !RM) {
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    reveal.forEach(function(el){ io.observe(el); });
  } else reveal.forEach(function(el){ el.classList.add('in'); });

  /* ---------- counters ---------- */
  var fmt = function(n){ return Math.round(n).toLocaleString('en-US'); };
  var counters = $$('[data-count]');
  if (counters.length) {
    var run = function(el){
      var to = +el.dataset.count;
      if (RM) { el.textContent = fmt(to); return; }
      var t0 = null;
      (function step(ts){ if (t0 === null) t0 = ts; var t = Math.min(1, (ts - t0) / 2000), e = t === 1 ? 1 : 1 - Math.pow(2, -10 * t); el.textContent = fmt(to * e); if (t < 1) requestAnimationFrame(step); })(performance.now());
    };
    var cio = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting) { run(e.target); cio.unobserve(e.target); } }); }, { threshold: 0.4 });
    counters.forEach(function(c){ cio.observe(c); });
  }

  /* ---------- header ---------- */
  var header = $('#header'), burger = $('#burger'), lastY = 0;
  function setMenu(open){
    header.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (burger) burger.addEventListener('click', function(){ setMenu(!header.classList.contains('menu-open')); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') setMenu(false); });

  /* ---------- scroll: progress, parallax, header ---------- */
  var prog = $('#progress');
  var plx = $$('[data-speed]').map(function(el){ return { el: el, s: parseFloat(el.dataset.speed) || 0, scope: el.parentElement }; });
  var vh = window.innerHeight, ticking = false;
  function frame(){
    ticking = false;
    var y = window.scrollY, H = root.scrollHeight - vh;
    if (prog) prog.style.transform = 'scaleX(' + (H > 0 ? y / H : 0).toFixed(4) + ')';
    if (header) {
      header.classList.toggle('scrolled', y > 40);
      if (!header.classList.contains('menu-open')) {
        if (y > lastY + 4 && y > 400) header.classList.add('hide');
        else if (y < lastY - 4 || y <= 400) header.classList.remove('hide');
      }
    }
    lastY = y;
    if (RM) return;
    plx.forEach(function(p){
      var r = p.scope.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      p.el.style.transform = 'translate3d(0,' + ((r.top + r.height / 2 - vh / 2) * -p.s).toFixed(1) + 'px,0)';
    });
    document.dispatchEvent(new CustomEvent('gsi:scroll'));
  }
  window.addEventListener('scroll', function(){ if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  window.addEventListener('resize', function(){ vh = window.innerHeight; frame(); });
  frame();

  /* ---------- "on" state for sticky lists (values, services steps) ---------- */
  $$('[data-steps]').forEach(function(list){
    var items = $$(list.dataset.steps, list);
    var targets = list.dataset.targets ? $$(list.dataset.targets) : [];
    if (!('IntersectionObserver' in window)) return;
    var sio = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if (!e.isIntersecting) return;
        var i = items.indexOf(e.target);
        items.forEach(function(x, k){ x.classList.toggle('on', k === i); });
        targets.forEach(function(x, k){ x.classList.toggle('on', k === i); });
      });
    }, { rootMargin: '-42% 0px -42% 0px' });
    items.forEach(function(x){ sio.observe(x); });
  });

  /* ---------- lightbox ---------- */
  var lb = $('#lightbox');
  if (lb) {
    $$('[data-zoom]').forEach(function(el){ el.addEventListener('click', function(e){ if (e.target.closest('a')) return; $('img', lb).src = el.dataset.zoom; lb.classList.add('open'); }); });
    lb.addEventListener('click', function(){ lb.classList.remove('open'); });
  }

  if (RM || !fine) return;

  /* ---------- magnetic buttons, tilt ---------- */
  $$('.btn').forEach(function(b){
    b.addEventListener('mousemove', function(e){ var r = b.getBoundingClientRect(); b.style.translate = ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + 'px'; });
    b.addEventListener('mouseleave', function(){ b.style.translate = ''; });
  });
  $$('.pcard, .member, .cert, .exp-card').forEach(function(el){
    el.addEventListener('mousemove', function(e){ var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; el.style.transform = 'perspective(900px) rotateY(' + (x * 7).toFixed(2) + 'deg) rotateX(' + (-y * 7).toFixed(2) + 'deg)'; });
    el.addEventListener('mouseleave', function(){ el.style.transform = ''; });
  });
})();
