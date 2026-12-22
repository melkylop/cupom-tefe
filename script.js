/* ============================================
   Cupom Tefé — Interações
   ============================================ */

(() => {
    'use strict';

    // -------- Carrossel hero --------
    const slides = document.querySelectorAll('.slide');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const dotsContainer = document.getElementById('dots');
    let currentSlide = 0;

    const renderDots = () => {
        if (!dotsContainer) return;
        dotsContainer.replaceChildren(); // limpa sem usar innerHTML (compatível com Trusted Types)
        slides.forEach((_, i) => {
            const dot = document.createElement('span');
            dot.className = i === currentSlide ? 'dot active' : 'dot';
            if (i === currentSlide) {
                const line = document.createElement('span');
                line.className = 'dot-line active';
                dotsContainer.appendChild(dot);
                dotsContainer.appendChild(line);
            } else {
                dotsContainer.appendChild(dot);
            }
        });
    };

    const goToSlide = (index) => {
        if (!slides.length) return;
        currentSlide = (index + slides.length) % slides.length;
        slides.forEach((s, i) => s.classList.toggle('active', i === currentSlide));
        renderDots();
    };

    // Navegação manual também reinicia a contagem do autoplay (e a barra de progresso)
    const navigate = (index) => {
        goToSlide(index);
        restartAutoPlay();
    };

    if (prevBtn) prevBtn.addEventListener('click', () => navigate(currentSlide - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => navigate(currentSlide + 1));

    // Suporte a teclado
    document.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') navigate(currentSlide - 1);
        if (e.key === 'ArrowRight') navigate(currentSlide + 1);
    });

    // Suporte a swipe (touch)
    const carousel = document.getElementById('carousel');
    if (carousel) {
        let touchStartX = 0;
        let touchStartY = 0;
        carousel.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].screenX;
            touchStartY = e.changedTouches[0].screenY;
        }, { passive: true });
        carousel.addEventListener('touchend', (e) => {
            const diff = e.changedTouches[0].screenX - touchStartX;
            const diffY = e.changedTouches[0].screenY - touchStartY;
            // só conta como swipe se o gesto for mais lateral que vertical
            // (rolar a página com o dedo meio torto não troca o slide)
            if (Math.abs(diff) > 50 && Math.abs(diff) > Math.abs(diffY)) {
                navigate(currentSlide + (diff < 0 ? 1 : -1));
            }
        }, { passive: true });
    }

    renderDots();

    // Auto-play — pausa ao passar o mouse, quando a aba fica oculta (economia de
    // CPU/bateria, evita travadas) e quando o usuário prefere menos movimento.
    // O traço do slide ativo vira uma barra de progresso (fx.css) — as classes
    // abaixo mantêm a barra em sincronia com o timer.
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const AUTOPLAY_MS = 3500;
    const hero = document.getElementById('hero');
    if (hero) hero.style.setProperty('--autoplay', AUTOPLAY_MS + 'ms');
    let autoPlay = null;
    const startAutoPlay = () => {
        if (prefersReducedMotion || autoPlay || slides.length < 2) return;
        autoPlay = setInterval(() => goToSlide(currentSlide + 1), AUTOPLAY_MS);
        if (hero) {
            hero.classList.add('is-autoplay');
            hero.classList.remove('is-paused');
        }
        renderDots(); // recomeça a barra junto com o timer
    };
    const stopAutoPlay = () => {
        if (autoPlay) { clearInterval(autoPlay); autoPlay = null; }
        if (hero) hero.classList.add('is-paused');
    };
    function restartAutoPlay() {
        if (!autoPlay) return;
        stopAutoPlay();
        startAutoPlay();
    }
    // Pausa com o mouse em cima e com o foco do teclado dentro do topo (WCAG 2.2.2);
    // só volta a girar quando os dois saem.
    let hovering = false;
    let keyboardInside = false;
    const resumeAutoPlay = () => {
        if (!hovering && !keyboardInside && !document.hidden) startAutoPlay();
    };
    if (carousel) {
        carousel.addEventListener('mouseenter', () => { hovering = true; stopAutoPlay(); });
        carousel.addEventListener('mouseleave', () => { hovering = false; resumeAutoPlay(); });
    }
    if (hero) {
        hero.addEventListener('focusin', (e) => {
            let viaKeyboard = false;
            try { viaKeyboard = e.target.matches(':focus-visible'); } catch (_) { /* navegador antigo */ }
            if (!viaKeyboard) return;
            keyboardInside = true;
            stopAutoPlay();
        });
        hero.addEventListener('focusout', (e) => {
            if (!keyboardInside || (e.relatedTarget && hero.contains(e.relatedTarget))) return;
            keyboardInside = false;
            resumeAutoPlay();
        });
    }
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopAutoPlay(); else resumeAutoPlay();
    });
    startAutoPlay();

    // -------- Steps "Como funciona" --------
    const stepBtns = document.querySelectorAll('.how-step');
    const stepDetails = document.querySelectorAll('.how-detail p');
    const howDetail = document.getElementById('howDetail');
    const howStepNum = document.getElementById('howStepNum');

    stepBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const step = btn.dataset.step;
            stepBtns.forEach(b => {
                b.classList.toggle('active', b === btn);
                b.setAttribute('aria-pressed', String(b === btn));
            });
            stepDetails.forEach(p => {
                p.hidden = p.dataset.step !== step;
            });
            // "Passo X de 4" + barrinha de progresso (o CSS lê o data-step)
            if (howDetail) howDetail.dataset.step = step;
            if (howStepNum) howStepNum.textContent = step;
        });
    });

    // -------- Som on/off (visual) --------
    const soundBtn = document.getElementById('soundBtn');
    if (soundBtn) {
        let muted = true;
        soundBtn.addEventListener('click', () => {
            muted = !muted;
            const label = soundBtn.querySelector('span:first-child');
            const icon = soundBtn.querySelector('.sound-icon');
            if (label) label.textContent = muted ? 'Som off' : 'Som on';
            if (icon) icon.textContent = muted ? '🔇' : '🔊';
            soundBtn.setAttribute('aria-pressed', String(!muted));
        });
    }

    // -------- FAQ accordion --------
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
        item.addEventListener('toggle', () => {
            if (item.open) {
                faqItems.forEach(other => {
                    if (other !== item) other.open = false;
                });
            }
        });
    });

    // -------- Nav toggle mobile (acessível) --------
    const topnav = document.querySelector('.topnav');
    const navToggle = document.getElementById('navToggle');
    if (navToggle && topnav) {
        const setNav = (open) => {
            topnav.classList.toggle('open', open);
            navToggle.setAttribute('aria-expanded', String(open));
            navToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
        };
        navToggle.addEventListener('click', () => setNav(!topnav.classList.contains('open')));
        topnav.querySelectorAll('a').forEach(a => {
            a.addEventListener('click', () => setNav(false));
        });
        // Fecha com Esc
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && topnav.classList.contains('open')) {
                setNav(false);
                navToggle.focus();
            }
        });
    }

    // -------- Smooth scroll (defensivo) --------
    document.querySelectorAll('a[href^="#"]').forEach(link => {
        link.addEventListener('click', (e) => {
            const href = link.getAttribute('href');
            if (href === '#' || href.length < 2) return;
            let target = null;
            try {
                // href vem dos próprios âncoras do site, mas validamos para evitar
                // exceções caso o seletor seja inválido (defesa em profundidade).
                target = document.querySelector(href);
            } catch (_) {
                return;
            }
            if (!target) return;
            e.preventDefault();
            const top = target.getBoundingClientRect().top + window.scrollY - 20;
            window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
            // leva o foco do teclado junto: sem isto o "Pular para o conteúdo" e o
            // menu deixavam o próximo Tab de volta no topo da página
            if (!target.matches('a[href], button, input, select, textarea, summary, [tabindex]')) {
                target.setAttribute('tabindex', '-1');
            }
            target.focus({ preventScroll: true });
        });
    });

    // -------- Consentimento de cookies (LGPD) --------
    // Armazena a escolha do usuário e só libera analytics após o "Aceitar".
    const CONSENT_KEY = 'cupomtefe_consent';

    const safeStorage = {
        get(key) { try { return localStorage.getItem(key); } catch (_) { return null; } },
        set(key, val) { try { localStorage.setItem(key, val); } catch (_) {} }
    };

    // Carregue aqui seus scripts de análise (ex.: Google Analytics, Meta Pixel).
    // É chamado APENAS quando o usuário consente — exigência da LGPD.
    const loadAnalytics = () => {
        if (window.__analyticsLoaded) return;
        window.__analyticsLoaded = true;
        /* TODO: insira aqui o snippet do seu provedor de analytics.
           Lembre de adicionar o domínio dele ao connect-src/script-src da CSP. */
    };

    const banner = document.getElementById('cookieBanner');
    const acceptBtn = document.getElementById('cookieAccept');
    const rejectBtn = document.getElementById('cookieReject');

    const applyConsent = (value) => {
        safeStorage.set(CONSENT_KEY, value);
        if (banner) banner.hidden = true;
        if (value === 'all') loadAnalytics();
    };

    const saved = safeStorage.get(CONSENT_KEY);
    if (saved === 'all') {
        loadAnalytics();
    } else if (!saved && banner) {
        banner.hidden = false;
    }

    if (acceptBtn) acceptBtn.addEventListener('click', () => applyConsent('all'));
    if (rejectBtn) rejectBtn.addEventListener('click', () => applyConsent('essential'));
})();
