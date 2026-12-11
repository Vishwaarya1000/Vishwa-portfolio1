/* =========================================================
   Vishwa Arya — Portfolio interactions
   ========================================================= */
(function () {
    'use strict';

    var body = document.body;
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var $ = function (s, c) { return (c || document).querySelector(s); };
    var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

    /* ---------- Smooth scroll ---------- */
    var lenis = null;
    if (!reduceMotion && window.Lenis) {
        lenis = new Lenis({
            duration: 1.15,
            easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
            smoothWheel: true
        });
        requestAnimationFrame(function raf(t) { lenis.raf(t); requestAnimationFrame(raf); });
    }

    function scrollTo(target) {
        var header = $('.header');
        var offset = target === '#top' ? 0 : -(header ? header.offsetHeight - 10 : 0);
        if (lenis) {
            lenis.scrollTo(target === '#top' ? 0 : target, { offset: offset, duration: 1.6 });
        } else {
            var y = target === '#top' ? 0 : $(target).getBoundingClientRect().top + window.scrollY + offset;
            window.scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' });
        }
    }

    /* ---------- Mobile menu ---------- */
    var burger = $('.burger');
    var menu = $('#mobile-menu');
    function setMenu(open) {
        body.classList.toggle('menu-open', open);
        burger.setAttribute('aria-expanded', String(open));
        burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        menu.setAttribute('aria-hidden', String(!open));
        if (lenis) { open ? lenis.stop() : lenis.start(); }
    }
    burger.addEventListener('click', function () { setMenu(!body.classList.contains('menu-open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && body.classList.contains('menu-open')) setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 1180 && body.classList.contains('menu-open')) setMenu(false); });

    $$('a[href^="#"]').forEach(function (a) {
        a.addEventListener('click', function (e) {
            var href = a.getAttribute('href');
            if (href !== '#top' && !$(href)) return;
            e.preventDefault();
            var wasOpen = body.classList.contains('menu-open');
            if (wasOpen) setMenu(false);
            setTimeout(function () { scrollTo(href); }, wasOpen ? 450 : 0);
        });
    });

    /* ---------- Split hero title into characters ---------- */
    var charIndex = 0;
    $$('.split-chars').forEach(function (el, lineIdx) {
        var frag = document.createDocumentFragment();
        Array.prototype.slice.call(el.childNodes).forEach(function (node) {
            var isAccent = node.nodeType === 1 && node.tagName === 'EM';
            Array.prototype.forEach.call(node.textContent, function (ch) {
                var s = document.createElement('span');
                s.className = 'ch' + (isAccent ? ' acc' : '');
                s.textContent = ch;
                s.style.setProperty('--i', charIndex++);
                s.style.setProperty('--d', (lineIdx * 80 + 250) + 'ms');
                frag.appendChild(s);
            });
        });
        el.textContent = '';
        el.setAttribute('aria-hidden', 'true');
        el.appendChild(frag);
    });

    /* ---------- Fit hero name to its column ---------- */
    var heroTitle = $('.hero-title');
    function fitHeroTitle() {
        if (!heroTitle) return;
        heroTitle.style.fontSize = '';
        var avail = heroTitle.clientWidth;
        var widest = 0;
        $$('.split-chars', heroTitle).forEach(function (el) { widest = Math.max(widest, el.offsetWidth); });
        if (widest > avail && widest > 0) {
            var size = parseFloat(getComputedStyle(heroTitle).fontSize);
            heroTitle.style.fontSize = Math.floor(size * (avail / widest) * 0.98) + 'px';
        }
    }
    fitHeroTitle();
    window.addEventListener('resize', fitHeroTitle);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitHeroTitle);

    /* ---------- About statement: words light up on scroll ---------- */
    var statement = $('[data-words]');
    var words = [];
    if (statement) {
        var highlight = /^(full-stack|LLM|clean|fast|shipping)/i;
        var text = statement.textContent.trim().replace(/\s+/g, ' ');
        statement.setAttribute('aria-label', text);
        statement.textContent = '';
        text.split(' ').forEach(function (w) {
            var s = document.createElement('span');
            s.className = 'w' + (highlight.test(w) ? ' hl' : '');
            s.setAttribute('aria-hidden', 'true');
            s.textContent = w + ' ';
            statement.appendChild(s);
            words.push(s);
        });
    }

    /* ---------- Stagger siblings ---------- */
    ['.about-facts', '.service-list', '.projects', '.timeline', '.skill-groups', '.awards', '.hero-stats', '.stage-left', '.stage-right'].forEach(function (sel) {
        $$(sel).forEach(function (group) {
            $$('.reveal-up', group).forEach(function (el, i) {
                el.style.setProperty('--d', (i % 4) * 90 + 'ms');
            });
        });
    });

    /* ---------- Reveal on scroll ---------- */
    var revealTargets = $$('.reveal-up, .reveal-clip, .section-title, .contact-title, .project, .fold-item');
    function countUp(el) {
        var end = parseInt(el.getAttribute('data-count'), 10);
        var suffix = el.getAttribute('data-suffix') || '';
        if (reduceMotion) { el.textContent = end + suffix; return; }
        var start = null, dur = 1800;
        (function step(ts) {
            if (!start) start = ts;
            var p = Math.min(1, (ts - start) / dur);
            el.textContent = Math.round(end * (1 - Math.pow(1 - p, 4))) + suffix;
            if (p < 1) requestAnimationFrame(step);
        })(performance.now());
    }

    function observeAll() {
        if (!('IntersectionObserver' in window) || reduceMotion) {
            revealTargets.forEach(function (t) { t.classList.add('is-in'); });
            $$('[data-count]').forEach(countUp);
            return;
        }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-in');
                $$('[data-count]', entry.target).forEach(countUp);
                if (entry.target.hasAttribute('data-count')) countUp(entry.target);
                io.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
        revealTargets.forEach(function (t) { io.observe(t); });
    }

    /* ---------- Scroll-driven effects ---------- */
    var header = $('.header');
    var progress = $('.scroll-progress');
    var heroImg = $('.stage-person img');
    var heroSec = $('.hero-light');
    var darkSecs = $$('.theme-dark');
    var aboutImg = $('.about-photo img');
    var navLinks = $$('.nav a');
    var sections = navLinks.map(function (a) { return $(a.getAttribute('href')); });
    var foldTl = $('.fold-tl');
    var lastY = 0;

    function onScroll() {
        var y = window.scrollY;
        var vh = window.innerHeight;
        var max = document.documentElement.scrollHeight - vh;
        if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';

        header.classList.toggle('scrolled', y > 30);
        if (heroSec) body.classList.toggle('on-light', y < heroSec.offsetHeight - 40);
        var probe = header.offsetHeight / 2, onDark = false;
        for (var di = 0; di < darkSecs.length; di++) {
            var dr = darkSecs[di].getBoundingClientRect();
            if (dr.top <= probe && dr.bottom >= probe) { onDark = true; break; }
        }
        body.classList.toggle('on-dark', onDark);
        if (!body.classList.contains('menu-open')) {
            if (y > 500 && y > lastY + 5) header.classList.add('hidden');
            else if (y < lastY - 5 || y < 500) header.classList.remove('hidden');
        }
        lastY = y;

        // active nav link
        var current = -1;
        sections.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= vh * 0.45) current = i; });
        navLinks.forEach(function (a, i) { a.classList.toggle('active', i === current); });

        // about statement words
        if (words.length) {
            var r = statement.getBoundingClientRect();
            var p = (vh * 0.85 - r.top) / (r.height + vh * 0.35);
            p = Math.max(0, Math.min(1, p));
            var lit = Math.round(p * words.length);
            for (var i = 0; i < words.length; i++) words[i].classList.toggle('on', i < lit);
        }

        // experience spine fills as you scroll
        if (foldTl) {
            var fr = foldTl.getBoundingClientRect();
            var fp = Math.max(0, Math.min(1, (vh * 0.6 - fr.top) / fr.height));
            foldTl.style.setProperty('--p', fp.toFixed(3));
        }

        if (reduceMotion) return;
        if (heroImg && y < vh * 1.2) heroImg.style.setProperty('--py', (y * 0.12).toFixed(1) + 'px');
        if (aboutImg) {
            var ar = aboutImg.parentNode.getBoundingClientRect();
            if (ar.bottom > 0 && ar.top < vh) {
                var c = (ar.top + ar.height / 2 - vh / 2) / vh;
                aboutImg.style.setProperty('--py', (c * -30).toFixed(1) + 'px');
            }
        }
    }
    if (lenis) lenis.on('scroll', onScroll);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    /* ---------- Clock (India) ---------- */
    var clocks = $$('[data-clock]');
    function tickClock() {
        try {
            var t = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date());
            clocks.forEach(function (c) { c.textContent = t; });
        } catch (e) { /* older browsers */ }
    }
    tickClock();
    setInterval(tickClock, 15000);
    $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

    /* ---------- Copy email ---------- */
    $$('.copy-btn').forEach(function (btn) {
        var label = $('.copy-label', btn);
        btn.addEventListener('click', function () {
            var value = btn.getAttribute('data-copy');
            var done = function () {
                btn.classList.add('copied');
                label.textContent = 'Copied ✓';
                setTimeout(function () { btn.classList.remove('copied'); label.textContent = 'Copy email'; }, 2000);
            };
            if (navigator.clipboard) navigator.clipboard.writeText(value).then(done, function () { window.location.href = 'mailto:' + value; });
            else window.location.href = 'mailto:' + value;
        });
    });

    /* ---------- Magnetic buttons ---------- */
    if (finePointer && !reduceMotion) {
        $$('.magnetic, .brand-mark').forEach(function (el) {
            el.addEventListener('mousemove', function (e) {
                var r = el.getBoundingClientRect();
                el.style.translate = ((e.clientX - r.left - r.width / 2) * 0.3) + 'px ' + ((e.clientY - r.top - r.height / 2) * 0.4) + 'px';
            });
            el.addEventListener('mouseleave', function () { el.style.translate = '0 0'; });
        });
    }

    /* ---------- Custom cursor ---------- */
    if (finePointer && !reduceMotion) {
        var dot = document.createElement('div');
        var ring = document.createElement('div');
        dot.className = 'cursor cursor-dot';
        ring.className = 'cursor cursor-ring';
        ring.innerHTML = '<span class="ring-fill"></span><span class="ring-label"></span>';
        body.appendChild(dot);
        body.appendChild(ring);
        var label = $('.ring-label', ring);
        var mx = -100, my = -100, rx = -100, ry = -100, sc = 1, tsc = 1;

        window.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; body.classList.add('cursor-on'); });
        document.addEventListener('mouseleave', function () { body.classList.remove('cursor-on'); });
        (function loop() {
            rx += (mx - rx) * 0.17; ry += (my - ry) * 0.17; sc += (tsc - sc) * 0.18;
            dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
            ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px) scale(' + sc + ')';
            requestAnimationFrame(loop);
        })();

        function hover(sel, scale, text) {
            $$(sel).forEach(function (el) {
                el.addEventListener('mouseenter', function () {
                    tsc = scale; body.classList.add('cursor-hover');
                    if (text) { label.textContent = text; body.classList.add('cursor-label'); }
                });
                el.addEventListener('mouseleave', function () {
                    tsc = 1; body.classList.remove('cursor-hover', 'cursor-label');
                });
            });
        }
        hover('a:not(.project), button', 1.3);
        hover('a.project', 2, 'Open');
        hover('.stage-person, .about-photo', 1.8, 'Hi!');
    }

    /* ---------- Client sites drum ---------- */
    var showcase = $('.showcase');
    if (showcase) {
        var scRing = $('.sc-ring', showcase), scDrum = $('.sc-drum', showcase);
        var scCards = $$('.sc-card', showcase), scBtns = $$('.sc-list button', showcase);
        var scInfo = $('.sc-info', showcase);
        var scN = scCards.length, STEP = 44, scActive = -1;
        var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
        function scRange() {
            var top = showcase.getBoundingClientRect().top + window.scrollY;
            return { top: top, len: showcase.offsetHeight - window.innerHeight };
        }
        function scSetActive(i) {
            if (i === scActive) return;
            scActive = i;
            var c = scCards[i];
            $('.sc-count b', scInfo).textContent = pad2(i + 1);
            $('.sc-name', scInfo).textContent = c.dataset.name;
            $('.sc-type', scInfo).textContent = c.dataset.type;
            $('.sc-domain', scInfo).textContent = c.dataset.domain;
            $('.sc-visit', scInfo).href = c.href;
            scInfo.classList.remove('swap'); void scInfo.offsetWidth; scInfo.classList.add('swap');
            scBtns.forEach(function (b, bi) { b.classList.toggle('on', bi === i); });
        }
        function scUpdate() {
            var r = scRange();
            var p = Math.max(0, Math.min(1, (window.scrollY - r.top) / Math.max(1, r.len)));
            var pos = p * (scN - 1);
            scRing.style.setProperty('--rot', (pos * STEP) + 'deg');
            scCards.forEach(function (c, i) {
                var d = Math.abs(i - pos);
                c.style.opacity = Math.max(0, 1 - d * 0.42).toFixed(3);
                c.style.filter = 'brightness(' + (1 - Math.min(d, 1.5) * 0.35).toFixed(3) + ')';
                c.style.pointerEvents = d < 0.5 ? 'auto' : 'none';
            });
            scSetActive(Math.round(pos));
        }
        function scGo(i, smooth) {
            var r = scRange();
            var y = r.top + (i / (scN - 1)) * r.len + 2;
            if (lenis) lenis.scrollTo(y, smooth ? { duration: 1.2 } : { immediate: true });
            else window.scrollTo({ top: y, behavior: smooth ? 'smooth' : 'auto' });
        }
        scCards.forEach(function (c) { c.style.setProperty('--step', (-STEP) + 'deg'); });
        scBtns.forEach(function (b) { b.addEventListener('click', function () { scGo(+b.dataset.i, true); }); });

        // drag the drum up/down to cycle
        var dragY = null, dragMoved = false;
        scDrum.addEventListener('pointerdown', function (e) {
            dragY = e.clientY; dragMoved = false;
            scDrum.classList.add('dragging');
        });
        window.addEventListener('pointermove', function (e) {
            if (dragY === null) return;
            var dy = e.clientY - dragY;
            if (Math.abs(dy) > 4) dragMoved = true;
            if (!dragMoved) return;
            dragY = e.clientY;
            var r = scRange(), per = r.len / (scN - 1);
            var y = window.scrollY - dy * (per / 220);
            if (lenis) lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
        });
        window.addEventListener('pointerup', function () {
            if (dragY === null) return;
            dragY = null; scDrum.classList.remove('dragging');
            if (dragMoved) scGo(scActive, true); // snap to nearest site
        });
        scDrum.addEventListener('click', function (e) { if (dragMoved) { e.preventDefault(); dragMoved = false; } }, true);

        window.addEventListener('scroll', scUpdate, { passive: true });
        window.addEventListener('resize', scUpdate);
        scUpdate();
    }

    /* ---------- Dust particles (shared by intro + hero) ---------- */
    function Dust(canvas, opts) {
        var ctx = canvas.getContext('2d');
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var w = 0, h = 0, parts = [], running = false, mouse = { x: -9999, y: -9999 };
        var count = opts.count || 200;
        function resize() {
            var r = canvas.getBoundingClientRect();
            w = r.width; h = r.height;
            canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        function seed() {
            parts = [];
            for (var i = 0; i < count; i++) {
                var p = {
                    x: Math.random() * w, y: Math.random() * h,
                    vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25,
                    r: Math.random() * (opts.maxR || 1.6) + .3,
                    a: Math.random() * .7 + .2, tw: Math.random() * Math.PI * 2
                };
                if (opts.spray) { // burst from a point near the top-centre, like a spray of dust
                    var ang = Math.PI / 2 + (Math.random() - .5) * 2.6, sp = Math.random() * 5 + .6;
                    p.x = w / 2 + (Math.random() - .5) * 60; p.y = h * .18;
                    p.vx = Math.cos(ang) * sp; p.vy = Math.sin(ang) * sp;
                }
                parts.push(p);
            }
        }
        function frame() {
            if (!running) return;
            ctx.clearRect(0, 0, w, h);
            for (var i = 0; i < parts.length; i++) {
                var p = parts[i];
                p.tw += .05;
                if (opts.spray) { p.vx *= .985; p.vy = p.vy * .985 + .004; }
                var dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
                if (d2 < 12000) { var f = (12000 - d2) / 12000 * .6; p.vx += dx / 100 * f; p.vy += dy / 100 * f; }
                if (!opts.spray) { p.vx *= .98; p.vy *= .98; p.vx += (Math.random() - .5) * .02; p.vy += (Math.random() - .5) * .02 - .003; }
                p.x += p.vx; p.y += p.vy;
                if (p.x < -5) p.x = w + 5; if (p.x > w + 5) p.x = -5;
                if (p.y < -5) p.y = h + 5; if (p.y > h + 5) p.y = -5;
                var alpha = p.a * (.55 + .45 * Math.sin(p.tw));
                ctx.beginPath();
                ctx.fillStyle = (opts.tint && i % 9 === 0) ? 'rgba(212,255,58,' + alpha + ')' : 'rgba(235,232,255,' + alpha + ')';
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
            }
            requestAnimationFrame(frame);
        }
        resize(); seed();
        window.addEventListener('resize', function () { resize(); if (!opts.spray) seed(); });
        if (opts.interactive && finePointer) {
            window.addEventListener('mousemove', function (e) {
                var r = canvas.getBoundingClientRect();
                mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
            });
        }
        return {
            start: function () { if (!running) { running = true; requestAnimationFrame(frame); } },
            stop: function () { running = false; },
            reseed: function () { seed(); }
        };
    }

    // hero dust: only animates while the hero is on screen
    var heroCanvas = $('.hero-dust');
    if (heroCanvas && !reduceMotion) {
        var heroDust = Dust(heroCanvas, { count: window.innerWidth < 700 ? 90 : 220, maxR: 1.4, interactive: true, tint: true });
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (en) { en[0].isIntersecting ? heroDust.start() : heroDust.stop(); }).observe(heroCanvas);
        } else heroDust.start();
    }

    /* ---------- Intro ---------- */
    var intro = $('.intro');
    var started = false;
    function start() {
        if (started) return;
        started = true;
        body.classList.remove('is-loading');
        body.classList.add('loaded');
        if (lenis) lenis.start();
        observeAll();
        onScroll();
    }
    if (!intro || reduceMotion || sessionStorage.getItem('va-intro')) {
        if (intro) intro.remove();
        start();
    } else {
        if (lenis) lenis.stop();
        var countEl = $('.intro-count', intro);
        var introDust = Dust($('.intro-canvas', intro), { count: window.innerWidth < 700 ? 500 : 1100, maxR: 1.3, spray: true });
        var loaded = document.readyState === 'complete';
        window.addEventListener('load', function () { loaded = true; });
        var timers = [];
        var at = function (ms, fn) { timers.push(setTimeout(fn, ms)); };
        var t0 = performance.now(), total = 4700;

        (function tick() {
            if (!intro.isConnected) return;
            var p = Math.min(1, (performance.now() - t0) / total);
            countEl.textContent = String(Math.round(p * 100)).padStart(3, '0');
            if (p < 1) requestAnimationFrame(tick);
        })();

        function finish() {
            if (intro.classList.contains('done')) return;
            timers.forEach(clearTimeout);
            sessionStorage.setItem('va-intro', '1');
            countEl.textContent = '100';
            intro.classList.add('done');
            setTimeout(start, 200);
            setTimeout(function () { introDust.stop(); intro.remove(); }, 1200);
        }
        at(80, function () { intro.classList.add('s1'); });                         // glowing "!"
        at(1150, function () { intro.classList.add('s2'); });                       // name tumbles in
        at(2550, function () { intro.classList.add('s3'); });                       // PORTFOLIO + ghost trails
        at(3350, function () { intro.classList.add('s4'); introDust.start(); });    // dust spray + subtitle
        at(total, function waitLoad() { loaded ? finish() : at(200, waitLoad); });
        at(9000, finish);                                                            // safety net
        $('.intro-skip', intro).addEventListener('click', finish);
    }
})();
