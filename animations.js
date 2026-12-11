/* =========================================================
   Motion layer: Lenis smooth scroll, preloader, split-text
   reveals, scroll-triggered animations, cursor, magnetics
   ========================================================= */
(function () {
    'use strict';

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var body = document.body;

    /* ---------- Smooth scroll (Lenis) ---------- */
    var lenis = null;
    if (!reduceMotion && window.Lenis) {
        lenis = new Lenis({
            duration: 1.2,
            easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
            smoothWheel: true
        });
        window.lenis = lenis;
        requestAnimationFrame(function raf(time) {
            lenis.raf(time);
            requestAnimationFrame(raf);
        });
    }

    function scrollToTarget(target) {
        if (lenis) {
            lenis.scrollTo(target, { offset: target === 0 ? 0 : -60, duration: 1.6 });
        } else if (target === 0) {
            window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        } else {
            var el = document.querySelector(target);
            if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 60, behavior: reduceMotion ? 'auto' : 'smooth' });
        }
    }

    // anchor links
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
        a.addEventListener('click', function (e) {
            var href = a.getAttribute('href');
            if (href === '#' || href === '#home') { e.preventDefault(); scrollToTarget(0); }
            else if (document.querySelector(href)) { e.preventDefault(); scrollToTarget(href); }
            // (mobile menu closing is handled by the .menu-btn toggle in script.js)
        });
    });

    var upBtn = document.querySelector('.scroll-up-btn');
    if (upBtn) upBtn.addEventListener('click', function () { scrollToTarget(0); });

    /* ---------- Split text helpers ---------- */
    function splitWords(el, baseDelay) {
        var text = el.textContent.trim();
        el.textContent = '';
        el.setAttribute('aria-label', text);
        text.split(/\s+/).forEach(function (word, i) {
            var outer = document.createElement('span');
            outer.className = 'split-word';
            outer.setAttribute('aria-hidden', 'true');
            var inner = document.createElement('span');
            inner.textContent = word;
            inner.style.setProperty('--i', i);
            if (baseDelay) inner.style.setProperty('--d', baseDelay + 'ms');
            outer.appendChild(inner);
            el.appendChild(outer);
            el.appendChild(document.createTextNode(' '));
        });
    }

    function splitChars(el, baseDelay) {
        var text = el.textContent.trim();
        el.textContent = '';
        el.setAttribute('aria-label', text);
        var line = document.createElement('span');
        line.className = 'split-line';
        line.setAttribute('aria-hidden', 'true');
        line.style.whiteSpace = 'nowrap';
        Array.prototype.forEach.call(text, function (ch, i) {
            var s = document.createElement('span');
            s.textContent = ch === ' ' ? ' ' : ch;
            s.style.setProperty('--i', i);
            s.style.setProperty('--d', (baseDelay || 0) + 'ms');
            line.appendChild(s);
        });
        el.appendChild(line);
    }

    // hero name: per-character rise
    var heroName = document.querySelector('.home .text-2');
    if (heroName) splitChars(heroName, 200);

    // section titles: wrap for mask reveal
    document.querySelectorAll('section .title').forEach(function (t) {
        var txt = t.textContent.trim();
        t.innerHTML = '<span class="title-text"><span></span></span>';
        t.querySelector('.title-text > span').textContent = txt;
    });

    // subheadings: word reveals
    document.querySelectorAll('.skills .left .text').forEach(function (el) {
        splitWords(el, 0);
        el.classList.add('reveal-words');
    });

    /* ---------- Assign reveal targets ---------- */
    function mark(selector, type, stagger) {
        document.querySelectorAll(selector).forEach(function (el, i) {
            el.setAttribute('data-reveal', type || '');
            if (stagger) el.style.setProperty('--d', (i * stagger) + 'ms');
        });
    }
    mark('.about .right .text', 'right');
    mark('.about .right p', 'right');
    mark('.about .right .btn', 'right');
    mark('.services .card', '', 120);
    mark('.skills .left p', 'left');
    mark('.contact .row', '', 110);

    document.querySelectorAll('.skills .bars').forEach(function (b, i) {
        b.style.setProperty('--d', (i * 90) + 'ms');
        b.setAttribute('data-reveal', 'right');
        b.style.transitionDelay = (i * 90) + 'ms';
    });

    /* ---------- Intersection observer ---------- */
    var targets = document.querySelectorAll(
        '[data-reveal], section .title, .reveal-words, .about .left, .skills .bars'
    );
    if ('IntersectionObserver' in window && !reduceMotion) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-in');
                // clip-path hides the frame from the observer, so watch its column instead
                var frame = entry.target.querySelector && entry.target.matches('.about .left') && entry.target.querySelector('.image-frame');
                if (frame) frame.classList.add('is-in');
                if (entry.target.classList.contains('bars')) countUp(entry.target);
                io.unobserve(entry.target);
            });
        }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
        targets.forEach(function (t) { io.observe(t); });
    } else {
        targets.forEach(function (t) { t.classList.add('is-in'); });
        document.querySelectorAll('.about .image-frame').forEach(function (f) { f.classList.add('is-in'); });
    }

    function countUp(bar) {
        var label = bar.querySelector('.info span:last-child');
        if (!label) return;
        var end = parseInt(label.textContent, 10);
        if (isNaN(end)) return;
        var start = null, dur = 1600;
        function step(ts) {
            if (!start) start = ts;
            var p = Math.min(1, (ts - start) / dur);
            var eased = 1 - Math.pow(1 - p, 4);
            label.textContent = Math.round(end * eased) + '%';
            if (p < 1) requestAnimationFrame(step);
        }
        label.textContent = '0%';
        requestAnimationFrame(step);
    }

    /* ---------- Scroll-driven effects ---------- */
    var navbar = document.querySelector('.navbar');
    var progress = document.querySelector('.scroll-progress');
    var heroContent = document.querySelector('.home .home-content');
    var heroBg = document.querySelector('.home .hero-bg');
    var aboutImg = document.querySelector('.about .image-frame img');
    var aboutFrame = document.querySelector('.about .image-frame');
    var lastY = 0;
    var navLinks = document.querySelectorAll('.navbar .menu li a');
    var sections = Array.prototype.map.call(navLinks, function (a) {
        return document.querySelector(a.getAttribute('href'));
    });

    function onScroll() {
        var y = window.scrollY;
        var vh = window.innerHeight;
        var max = document.documentElement.scrollHeight - vh;

        if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';

        // hide nav on scroll down, show on scroll up
        if (navbar) {
            if (y > 400 && y > lastY + 4) navbar.classList.add('nav-hidden');
            else if (y < lastY - 4 || y < 400) navbar.classList.remove('nav-hidden');
        }
        lastY = y;

        if (reduceMotion) return;

        // hero parallax
        if (y < vh) {
            var p = y / vh;
            if (heroContent) {
                heroContent.style.transform = 'translateY(' + (y * 0.35) + 'px)';
                heroContent.style.opacity = String(1 - p * 1.2);
            }
            if (heroBg) heroBg.style.translate = '0 ' + (y * 0.25) + 'px';
        }

        // about image inner parallax
        if (aboutImg && aboutFrame) {
            var r = aboutFrame.getBoundingClientRect();
            if (r.bottom > 0 && r.top < vh) {
                var c = (r.top + r.height / 2 - vh / 2) / vh;
                aboutImg.style.setProperty('--py', (c * -40).toFixed(1) + 'px');
            }
        }

        // active nav link
        var current = -1;
        sections.forEach(function (s, i) {
            if (s && s.getBoundingClientRect().top <= vh * 0.4) current = i;
        });
        navLinks.forEach(function (a, i) { a.classList.toggle('active', i === current); });
    }
    if (lenis) lenis.on('scroll', onScroll);
    else window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ---------- Card tilt + spotlight ---------- */
    if (finePointer && !reduceMotion) {
        document.querySelectorAll('.services .card').forEach(function (card) {
            card.addEventListener('mousemove', function (e) {
                var r = card.getBoundingClientRect();
                var x = (e.clientX - r.left) / r.width;
                var y = (e.clientY - r.top) / r.height;
                card.classList.add('tilting');
                card.style.setProperty('--mx', (x * 100) + '%');
                card.style.setProperty('--my', (y * 100) + '%');
                card.style.transform = 'rotateX(' + ((0.5 - y) * 10) + 'deg) rotateY(' + ((x - 0.5) * 12) + 'deg) translateY(-6px)';
            });
            card.addEventListener('mouseleave', function () {
                card.classList.remove('tilting');
                card.style.transform = '';
            });
        });
    }

    /* ---------- Magnetic buttons ---------- */
    if (finePointer && !reduceMotion) {
        document.querySelectorAll('.btn, .scroll-up-btn, .navbar .logo a').forEach(function (el) {
            el.style.transition = (getComputedStyle(el).transition || '') + ', translate .6s cubic-bezier(.16,1,.3,1)';
            el.addEventListener('mousemove', function (e) {
                var r = el.getBoundingClientRect();
                var dx = e.clientX - (r.left + r.width / 2);
                var dy = e.clientY - (r.top + r.height / 2);
                el.style.translate = (dx * 0.3) + 'px ' + (dy * 0.4) + 'px';
            });
            el.addEventListener('mouseleave', function () { el.style.translate = '0 0'; });
        });
    }

    /* ---------- Custom cursor ---------- */
    if (finePointer && !reduceMotion) {
        var dot = document.createElement('div');
        var ring = document.createElement('div');
        dot.className = 'cursor-dot';
        ring.className = 'cursor-ring';
        ring.innerHTML = '<span class="ring-inner"></span><span class="ring-label"></span>';
        body.appendChild(dot);
        body.appendChild(ring);
        var label = ring.querySelector('.ring-label');

        var mx = -100, my = -100, rx = -100, ry = -100, scale = 1, targetScale = 1;
        window.addEventListener('mousemove', function (e) {
            mx = e.clientX; my = e.clientY;
            body.classList.add('cursor-ready');
        });
        document.addEventListener('mouseleave', function () { body.classList.remove('cursor-ready'); });
        window.addEventListener('mousedown', function () { body.classList.add('cursor-down'); });
        window.addEventListener('mouseup', function () { body.classList.remove('cursor-down'); });

        (function loop() {
            rx += (mx - rx) * 0.16;
            ry += (my - ry) * 0.16;
            scale += (targetScale - scale) * 0.18;
            dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
            ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px) scale(' + scale + ')';
            requestAnimationFrame(loop);
        })();

        function bindHover(selector, s, text) {
            document.querySelectorAll(selector).forEach(function (el) {
                el.addEventListener('mouseenter', function () {
                    targetScale = s;
                    body.classList.add('cursor-hover');
                    if (text) { label.textContent = text; body.classList.add('cursor-label'); }
                });
                el.addEventListener('mouseleave', function () {
                    targetScale = 1;
                    body.classList.remove('cursor-hover', 'cursor-label');
                });
            });
        }
        bindHover('a, .menu-btn, .scroll-up-btn', 1.4);
        bindHover('.services .card', 2, 'Hover');
        bindHover('.about .image-frame', 2, 'Hi!');
    }

    /* ---------- Preloader ---------- */
    var pre = document.querySelector('.preloader');
    var countEl = pre && pre.querySelector('.pl-count');
    var barEl = pre && pre.querySelector('.pl-bar');
    var home = document.querySelector('.home');

    function revealPage() {
        body.classList.remove('is-loading');
        body.classList.add('loaded');
        if (lenis) lenis.start();
        setTimeout(function () {
            if (home) home.classList.add('is-in');
            if (heroName) heroName.classList.add('is-in');
        }, reduceMotion ? 0 : 350);
    }

    if (!pre || reduceMotion || sessionStorage.getItem('pl-seen')) {
        if (pre) pre.remove();
        revealPage();
    } else {
        if (lenis) lenis.stop();
        var loaded = false, start = null, minDur = 1700;
        window.addEventListener('load', function () { loaded = true; });
        (function tick(ts) {
            if (!start) start = ts;
            var elapsed = ts - start;
            var p = Math.min(elapsed / minDur, loaded ? 1 : 0.9);
            var eased = 1 - Math.pow(1 - p, 3);
            countEl.textContent = String(Math.round(eased * 100)).padStart(3, '0');
            barEl.style.transform = 'scaleX(' + eased + ')';
            if (p < 1) return requestAnimationFrame(tick);
            sessionStorage.setItem('pl-seen', '1');
            pre.classList.add('done');
            revealPage();
            setTimeout(function () { pre.remove(); }, 1200);
        })(performance.now());
        // safety net
        setTimeout(function () { loaded = true; }, 4000);
    }
})();
