/* ============================================
   Cupom Tefé — Camada de interação & movimento (FX)
   --------------------------------------------
   Direção de arte: "o cursor é o sol" — mas só sobre as coisas.
   O cursor é o do sistema. Quando ele passa sobre um objeto, a luz
   dos modelos 3D, a sombra dura dos cards e a extrusão dos títulos
   respondem a ele, com retícula de quadrinho (halftone) na sombra.
   Nada segue o mouse no vazio.

   Regras da casa:
   • não muda o layout: só transform/opacity/sombras e camadas
     absolutas decorativas;
   • tudo é progressivo: sem JS, o site é idêntico ao original;
   • respeita prefers-reduced-motion e telas de toque;
   • compatível com a CSP (sem estilos inline no HTML, sem innerHTML
     — Trusted Types).
   ============================================ */

(() => {
    'use strict';

    const root = document.documentElement;
    const mq = (q) => window.matchMedia(q).matches;
    const REDUCE = mq('(prefers-reduced-motion: reduce)');
    const FINE = mq('(hover: hover) and (pointer: fine)');
    const RICH = FINE && !REDUCE; // hover: magnetismo, inclinação 3D, luz

    root.classList.add('fx');
    if (RICH) root.classList.add('fx-hover');

    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));
    const spring = (x, target, v, k, c, dt) => {
        v += (k * (target - x) - c * v) * dt;
        return [x + v * dt, v];
    };
    const el = (tag, cls, text) => {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
    };
    const setVar = (node, name, value) => node.style.setProperty(name, value);

    /* =========================================================
       Laço de animação sob demanda (dorme quando nada se mexe)
       ========================================================= */
    const tasks = new Set();
    let rafId = 0, lastT = 0;
    const frame = (now) => {
        rafId = 0;
        const dt = Math.min(0.05, lastT ? (now - lastT) / 1000 : 1 / 60);
        lastT = now;
        let again = false;
        tasks.forEach((fn) => { if (fn(dt, now) === true) again = true; });
        if (again) rafId = requestAnimationFrame(frame);
        else lastT = 0;
    };
    const wake = () => { if (!rafId) rafId = requestAnimationFrame(frame); };

    /* Ponteiro global (somente mouse/caneta). Começa em 0,0: só é lido depois de
       um pointermove, e ler innerWidth aqui forçava um layout da página inteira. */
    const P = { x: 0, y: 0, active: false };
    window.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        P.x = e.clientX; P.y = e.clientY; P.active = true;
        wake();
    }, { passive: true });

    /* Visibilidade de elementos (para só animar o que está na tela) */
    const seen = new WeakMap();
    const watch = 'IntersectionObserver' in window
        ? new IntersectionObserver((entries) => {
            entries.forEach((en) => seen.set(en.target, en.isIntersecting));
            wake();
        }, { rootMargin: '80px 0px' })
        : null;
    const track = (node) => { if (watch && node) watch.observe(node); else if (node) seen.set(node, true); };
    const inView = (node) => seen.get(node) !== false;

    /* =========================================================
       Som (Web Audio sintetizado — nenhum arquivo baixado)
       Só toca depois que a pessoa liga o botão "Som".
       ========================================================= */
    const sound = (() => {
        let ctx = null, master = null, noiseBuf = null, on = false, lastTick = 0;
        const ensure = () => {
            if (!ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return null;
                ctx = new AC();
                master = ctx.createGain();
                master.gain.value = 0.55;
                master.connect(ctx.destination);
            }
            if (ctx.state === 'suspended') ctx.resume();
            return ctx;
        };
        const tone = ({ type = 'sine', from, to = from, dur = 0.12, vol = 0.15, delay = 0 }) => {
            const t0 = ctx.currentTime + delay;
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = type;
            o.frequency.setValueAtTime(from, t0);
            if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
            o.connect(g).connect(master);
            o.start(t0);
            o.stop(t0 + dur + 0.02);
        };
        const noise = (dur, vol, f0, f1) => {
            if (!noiseBuf) {
                noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
                const d = noiseBuf.getChannelData(0);
                for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
            }
            const t0 = ctx.currentTime;
            const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
            src.buffer = noiseBuf;
            f.type = 'bandpass'; f.Q.value = 1.2;
            f.frequency.setValueAtTime(f0, t0);
            f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.35);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
            src.connect(f).connect(g).connect(master);
            src.start(t0);
            src.stop(t0 + dur + 0.02);
        };
        const presets = {
            tick: () => tone({ from: 1800, to: 1300, dur: 0.045, vol: 0.035 }),
            pop: () => tone({ from: 620, to: 170, dur: 0.14, vol: 0.2 }),
            boing: () => { tone({ type: 'triangle', from: 170, to: 460, dur: 0.16, vol: 0.16 }); tone({ type: 'triangle', from: 460, to: 260, dur: 0.22, vol: 0.1, delay: 0.14 }); },
            whoosh: () => noise(0.38, 0.14, 380, 2400),
            chime: () => { tone({ type: 'triangle', from: 880, dur: 0.2, vol: 0.12 }); tone({ type: 'triangle', from: 1320, dur: 0.28, vol: 0.1, delay: 0.09 }); },
        };
        return {
            get on() { return on; },
            set(v) { on = v; if (on && ensure()) presets.chime(); },
            play(name) {
                if (!on || !presets[name] || !ensure()) return;
                if (name === 'tick') {
                    const now = performance.now();
                    if (now - lastTick < 70) return;
                    lastTick = now;
                }
                presets[name]();
            },
        };
    })();

    const soundBtn = document.getElementById('soundBtn');
    if (soundBtn && 'MutationObserver' in window) {
        // O script.js alterna aria-pressed; aqui só ouvimos a mudança.
        new MutationObserver(() => sound.set(soundBtn.getAttribute('aria-pressed') === 'true'))
            .observe(soundBtn, { attributes: true, attributeFilter: ['aria-pressed'] });
    }

    window.CupomFX = { sound, pointer: P, wake };

    /* =========================================================
       1. Texto dividido em letras (acessível)
       O texto original fica num span lido por leitores de tela;
       a versão animada é aria-hidden.
       ========================================================= */
    const split = (node) => {
        if (!node || node.dataset.split) return [];
        node.dataset.split = '1';
        // Texto para leitores de tela: <br> vale como espaço ("COMO<br>FUNCIONA" → "COMO FUNCIONA")
        const readable = (n) => (n.nodeType === 3 ? n.textContent
            : n.nodeName === 'BR' ? ' ' : Array.from(n.childNodes).map(readable).join(''));
        const label = readable(node).replace(/\s+/g, ' ').trim();
        const sr = el('span', 'visually-hidden', label);
        const vis = el('span', 'split');
        vis.setAttribute('aria-hidden', 'true');
        while (node.firstChild) vis.appendChild(node.firstChild);
        let i = 0;
        const walk = (parent) => {
            Array.from(parent.childNodes).forEach((n) => {
                if (n.nodeType === 3) {
                    const frag = document.createDocumentFragment();
                    n.textContent.split(/(\s+)/).forEach((part) => {
                        if (!part) return;
                        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
                        const w = el('span', 'word');
                        Array.from(part).forEach((ch) => {
                            const c = el('span', 'char', ch);
                            setVar(c, '--ci', String(i++));
                            w.appendChild(c);
                        });
                        frag.appendChild(w);
                    });
                    parent.replaceChild(frag, n);
                } else if (n.nodeType === 1 && n.tagName !== 'BR') {
                    walk(n);
                }
            });
        };
        walk(vis);
        node.append(sr, vis);
        return $$('.char', vis);
    };

    // Letras em caixas separadas perdem o kerning da fonte. Medimos cada par
    // no canvas (com a fonte real) e devolvemos a diferença como margem em "em",
    // para o título ficar com o mesmo desenho e a mesma largura do original.
    const kernGroups = [];
    const kerner = document.createElement('canvas').getContext('2d');
    const applyKerning = (chars) => {
        if (!chars.length || !kerner) return;
        const cs = getComputedStyle(chars[0]);
        kerner.font = `${cs.fontStyle} ${cs.fontWeight} 100px ${cs.fontFamily}`;
        if ('fontKerning' in kerner) kerner.fontKerning = 'normal';
        const cache = new Map();
        const w = (s) => { if (!cache.has(s)) cache.set(s, kerner.measureText(s).width); return cache.get(s); };
        for (let i = 0; i < chars.length - 1; i++) {
            const a = chars[i], b = chars[i + 1];
            if (a.parentNode !== b.parentNode) { a.style.removeProperty('margin-right'); continue; }
            const k = w(a.textContent + b.textContent) - w(a.textContent) - w(b.textContent);
            if (Math.abs(k) > 0.05) a.style.marginRight = `${(k / 100).toFixed(4)}em`;
            else a.style.removeProperty('margin-right');
        }
    };
    const splitKerned = (node) => {
        const chars = split(node);
        if (chars.length) kernGroups.push(chars); // o kerning é aplicado no fim (uma passada só)
        return chars;
    };
    $$('.big-title').forEach((t) => { splitKerned(t); t.setAttribute('data-rubber', ''); });
    $$('.how-title').forEach((t) => { splitKerned(t); t.setAttribute('data-rubber', ''); });
    const brandName = $('.brand-name');
    const brandChars = splitKerned(brandName);
    const footerMsg = $('.footer-msg');
    const footerChars = splitKerned(footerMsg);
    // As fontes do Google chegam depois: recalcula com a fonte definitiva
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => kernGroups.forEach(applyKerning));
    }

    // "Borracha" nas letras ao passar o mouse
    if (!REDUCE) {
        document.addEventListener('pointerover', (e) => {
            const c = e.target instanceof Element ? e.target.closest('.char') : null;
            if (!c || c.classList.contains('is-rubber') || !c.closest('[data-rubber]')) return;
            c.classList.add('is-rubber');
        });
        document.addEventListener('animationend', (e) => {
            const t = e.target;
            if (e.animationName === 'rubber') t.classList.remove('is-rubber');
            else if (e.animationName === 'dobro-boing') t.classList.remove('is-boing');
            else if (e.animationName === 'burst-pop') t.classList.remove('is-pop');
            else if (e.animationName === 'wave') t.classList.remove('is-wave');
        });
    }

    // Marca: onda nas letras ao passar o mouse
    const brand = $('.brand');
    if (brand && brandChars.length && !REDUCE) {
        brand.addEventListener('pointerenter', () => brandChars.forEach((c) => c.classList.add('is-wave')));
    }

    /* =========================================================
       2. Revelação ao rolar
       ========================================================= */
    const revealIO = !REDUCE && 'IntersectionObserver' in window
        ? new IntersectionObserver((entries) => {
            entries.forEach((en) => {
                if (!en.isIntersecting) return;
                en.target.classList.add('is-in');
                revealIO.unobserve(en.target);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' })
        : null;

    const reveal = (nodes, step = 90, attr = 'data-reveal') => {
        if (!revealIO) return;
        nodes.forEach((n, i) => {
            n.setAttribute(attr, '');
            setVar(n, '--rd', `${i * step}ms`);
            revealIO.observe(n);
        });
    };
    reveal($$('.how-title, .footer-msg'), 0, 'data-reveal-title');
    reveal($$('.how-step'), 70);
    reveal($$('.how-detail'));
    reveal($$('.plan-card'), 110);
    reveal($$('.plan-note'));
    reveal($$('.cat'), 70);
    reveal($$('.partner-cta'));
    reveal($$('.faq-item'), 70);
    reveal($$('.footer-bottom, .footer-legal, .footer-copy'), 90);
    reveal($$('.pay-option'), 90);

    /* =========================================================
       3. Hero — cada objeto reage quando o cursor passa sobre ele
       (nada segue o mouse no vazio; o cursor é o do sistema)
       ========================================================= */
    const hero = document.getElementById('hero');
    if (hero) {
        // Estrelinhas que explodem no clique
        const particles = (x, y, n = 10) => {
            if (REDUCE) return;
            const colors = ['#ffffff', '#FFCC00', '#E83C26', '#ffffff'];
            for (let i = 0; i < n; i++) {
                const s = el('span', 'fx-particle', '✦');
                s.setAttribute('aria-hidden', 'true');
                const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
                const d = 70 + Math.random() * 80;
                setVar(s, '--x0', `${x}px`);
                setVar(s, '--y0', `${y}px`);
                setVar(s, '--dx', `${Math.cos(a) * d}px`);
                setVar(s, '--dy', `${Math.sin(a) * d}px`);
                setVar(s, '--rot', `${(Math.random() * 2 - 1) * 240}deg`);
                setVar(s, '--s', `${16 + Math.random() * 18}px`);
                setVar(s, '--c', colors[i % colors.length]);
                s.addEventListener('animationend', () => s.remove());
                document.body.appendChild(s);
            }
        };
        const restart = (node, cls) => {
            node.classList.remove(cls);
            void node.offsetWidth; // reinicia a animação
            node.classList.add(cls);
        };

        // Clique na foto: o cartão "pula"; clique no balão: "pop". Os dois soltam estrelinhas.
        hero.addEventListener('click', (e) => {
            if (REDUCE) return;
            const t = e.target instanceof Element ? e.target : null;
            const card = t && t.closest('.dobro');
            const stage = card ? $('.dobro-stage', card) : null;
            const b = t && t.closest('.burst');
            if (stage) { restart(stage, 'is-boing'); particles(e.clientX, e.clientY); sound.play('pop'); }
            if (b) { restart(b, 'is-pop'); particles(e.clientX, e.clientY, 14); sound.play('pop'); }
        });

        // Troca de slide: "whoosh"
        if ('MutationObserver' in window) {
            let lastActive = $('.slide.active', hero);
            new MutationObserver(() => {
                const a = $('.slide.active', hero);
                if (a && a !== lastActive) { lastActive = a; sound.play('whoosh'); }
            }).observe($('#carousel') || hero, { subtree: true, attributes: true, attributeFilter: ['class'] });
        }

        if (RICH) {
            // Inclinação 3D enquanto o cursor está sobre a foto ou o balão.
            // --hx/--hy: posição do cursor no objeto (-1 a 1); --hz: quanto as camadas "descolam".
            const live = new Set();
            $$('.dobro, .burst', hero).forEach((node) => {
                const photo = $('.dobro-photo', node);
                const s = { node, x: 0, y: 0, z: 0, tx: 0, ty: 0, on: false };
                const at = (e) => {
                    const r = node.getBoundingClientRect();
                    s.tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
                    s.ty = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
                    if (photo) { // brilho: posição relativa à foto
                        const pr = photo.getBoundingClientRect();
                        setVar(node, '--gx', `${(((e.clientX - pr.left) / pr.width) * 100).toFixed(1)}%`);
                        setVar(node, '--gy', `${(((e.clientY - pr.top) / pr.height) * 100).toFixed(1)}%`);
                    }
                };
                node.addEventListener('pointerenter', (e) => {
                    if (e.pointerType === 'touch') return;
                    s.on = true;
                    at(e);
                    node.classList.add('is-hover');
                    live.add(s);
                    if (photo) sound.play('tick');
                    wake();
                });
                node.addEventListener('pointermove', (e) => { if (s.on) at(e); });
                node.addEventListener('pointerleave', () => {
                    s.on = false;
                    s.tx = 0; s.ty = 0;
                    node.classList.remove('is-hover');
                    wake();
                });
            });
            const VARS = ['--hx', '--hy', '--hz'];
            tasks.add((dt) => {
                let again = false;
                live.forEach((s) => {
                    s.x = damp(s.x, s.tx, 7, dt);
                    s.y = damp(s.y, s.ty, 7, dt);
                    s.z = damp(s.z, s.on ? 1 : 0, 6, dt);
                    setVar(s.node, '--hx', s.x.toFixed(4));
                    setVar(s.node, '--hy', s.y.toFixed(4));
                    setVar(s.node, '--hz', s.z.toFixed(4));
                    const settled = Math.abs(s.x - s.tx) < 0.001 && Math.abs(s.y - s.ty) < 0.001 &&
                        Math.abs(s.z - (s.on ? 1 : 0)) < 0.001;
                    if (settled && !s.on) {
                        VARS.forEach((v) => s.node.style.setProperty(v, '0'));
                        live.delete(s);
                    } else if (!settled) {
                        again = true;
                    }
                });
                return again;
            });
        }
    }

    /* =========================================================
       4. Títulos com extrusão 3D — com o cursor sobre o título,
       a sombra foge dele; ao sair, volta à posição original
       ========================================================= */
    if (RICH) {
        const REST = Math.SQRT1_2;
        const lit = new Set();
        $$('.how-title, .brand-name').forEach((t) => {
            const L = { t, ref: $('.split', t) || t, lx: REST, ly: REST, on: false };
            const host = t.closest('.brand') || t;
            host.addEventListener('pointerenter', (e) => {
                if (e.pointerType === 'touch') return;
                L.on = true; lit.add(L); wake();
            });
            host.addEventListener('pointerleave', () => { L.on = false; wake(); });
        });
        tasks.add((dt) => {
            let again = false;
            lit.forEach((L) => {
                let tx = REST, ty = REST;
                if (L.on) {
                    const r = L.ref.getBoundingClientRect();
                    const dx = r.left + r.width / 2 - P.x, dy = r.top + r.height / 2 - P.y;
                    const d = Math.hypot(dx, dy) || 1;
                    tx = dx / d; ty = dy / d;
                }
                L.lx = damp(L.lx, tx, 5, dt); L.ly = damp(L.ly, ty, 5, dt);
                const m = Math.hypot(L.lx, L.ly) || 1;
                setVar(L.t, '--lx', (L.lx / m).toFixed(3));
                setVar(L.t, '--ly', (L.ly / m).toFixed(3));
                const settled = Math.abs(L.lx - tx) < 0.003 && Math.abs(L.ly - ty) < 0.003;
                if (settled && !L.on) lit.delete(L);
                else if (!settled) again = true;
            });
            return again;
        });
    }

    /* =========================================================
       5. Cards com inclinação 3D, sombra dinâmica e retícula
       ========================================================= */
    if (RICH) {
        const tilting = new Set();
        const CFG = [
            ['.plan-card', 7, 6, 10],
            ['.cat', 12, 4, 7],
            ['.partner-cta', 4, 6, 9],
            ['.pay-option', 3, 4, 6],
        ];
        CFG.forEach(([sel, max, base, lift]) => $$(sel).forEach((node) => {
            const s = {
                node, max, base, liftPx: lift, hover: false,
                rx: 0, ry: 0, trx: 0, try: 0, lift: 0, sx: base, sy: base, tsx: base, tsy: base,
                tag: $('.featured-tag, .luxe-tag', node), sw: 0, swv: 0, pry: 0,
            };
            const emoji = node.classList.contains('cat') ? node.firstChild : null;
            if (emoji && emoji.nodeType === 3 && emoji.textContent.trim()) {
                const span = el('span', 'cat-emoji', emoji.textContent.trim());
                node.replaceChild(span, emoji);
            }
            node.addEventListener('pointerenter', () => {
                s.hover = true;
                node.classList.add('tilt-on');
                tilting.add(s);
                wake();
            });
            node.addEventListener('pointermove', (e) => {
                const r = node.getBoundingClientRect();
                const nx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
                const ny = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
                s.try = nx * max;
                s.trx = -ny * max;
                s.tsx = lift - nx * 7; // a luz vem do cursor: a sombra foge dele
                s.tsy = lift - ny * 7;
                setVar(node, '--gx', `${(e.clientX - r.left).toFixed(0)}px`);
                setVar(node, '--gy', `${(e.clientY - r.top).toFixed(0)}px`);
            });
            node.addEventListener('pointerleave', () => {
                s.hover = false;
                s.trx = s.try = 0;
                s.tsx = s.tsy = base;
                wake();
            });
        }));

        tasks.add((dt) => {
            let again = false;
            tilting.forEach((s) => {
                s.rx = damp(s.rx, s.trx, 9, dt);
                s.ry = damp(s.ry, s.try, 9, dt);
                s.lift = damp(s.lift, s.hover ? 1 : 0, 12, dt);
                s.sx = damp(s.sx, s.tsx, 9, dt);
                s.sy = damp(s.sy, s.tsy, 9, dt);
                const n = s.node;
                setVar(n, '--rx', `${s.rx.toFixed(2)}deg`);
                setVar(n, '--ry', `${s.ry.toFixed(2)}deg`);
                setVar(n, '--lift', s.lift.toFixed(3));
                setVar(n, '--sx', s.sx.toFixed(2));
                setVar(n, '--sy', s.sy.toFixed(2));
                // Selo "Mais escolhido" balança como uma plaquinha pendurada
                let swinging = false;
                if (s.tag) {
                    const vel = (s.ry - s.pry) / Math.max(dt, 0.001);
                    s.pry = s.ry;
                    [s.sw, s.swv] = spring(s.sw, clamp(-vel * 0.35, -14, 14), s.swv, 70, 5, dt);
                    setVar(s.tag, '--swing', `${s.sw.toFixed(2)}deg`);
                    swinging = Math.abs(s.sw) > 0.05 || Math.abs(s.swv) > 0.05;
                }
                const settled = Math.abs(s.rx) < 0.02 && Math.abs(s.ry) < 0.02 && s.lift < 0.01 &&
                    Math.abs(s.sx - s.base) < 0.05 && Math.abs(s.sy - s.base) < 0.05 && !swinging;
                if (!s.hover && settled) {
                    n.classList.remove('tilt-on');
                    ['--rx', '--ry', '--lift', '--sx', '--sy'].forEach((v) => n.style.removeProperty(v));
                    if (s.tag) s.tag.style.removeProperty('--swing');
                    tilting.delete(s);
                } else {
                    again = true;
                }
            });
            return again;
        });
    }

    /* =========================================================
       6. Botões magnéticos, preenchimento direcional, texto que rola
       ========================================================= */
    if (RICH) {
        const magnets = new Set();
        const MAG = [
            ['.ctrl-btn', 0.42, 14], ['.sound-btn', 0.3, 10], ['.plan-btn', 0.22, 10],
            ['.how-step', 0.25, 10], ['.cookie-btn', 0.3, 8], ['.pay-btn', 0.25, 10],
            ['.nav-toggle', 0.4, 10], ['.nav-left a', 0.35, 8], ['.nav-right > li > a', 0.35, 8],
            ['.footer-bottom a', 0.3, 8], ['.page-back', 0.3, 8],
        ];
        MAG.forEach(([sel, k, max]) => $$(sel).forEach((node) => {
            node.classList.add('magnetic');
            const s = { node, k, max, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
            node.addEventListener('pointermove', (e) => {
                const r = node.getBoundingClientRect();
                const cx = r.left + r.width / 2 - s.x, cy = r.top + r.height / 2 - s.y;
                s.tx = clamp((e.clientX - cx) * k, -max, max);
                s.ty = clamp((e.clientY - cy) * k, -max, max);
                magnets.add(s);
            });
            node.addEventListener('pointerleave', () => { s.tx = 0; s.ty = 0; magnets.add(s); wake(); });
        }));
        tasks.add((dt) => {
            let again = false;
            magnets.forEach((s) => {
                [s.x, s.vx] = spring(s.x, s.tx, s.vx, 170, 13, dt);
                [s.y, s.vy] = spring(s.y, s.ty, s.vy, 170, 13, dt);
                setVar(s.node, '--mx', `${s.x.toFixed(2)}px`);
                setVar(s.node, '--my', `${s.y.toFixed(2)}px`);
                const still = Math.abs(s.x - s.tx) < 0.05 && Math.abs(s.y - s.ty) < 0.05 && Math.abs(s.vx) < 0.05 && Math.abs(s.vy) < 0.05;
                if (still && s.tx === 0 && s.ty === 0) magnets.delete(s);
                else if (!still) again = true;
            });
            return again;
        });

        // Preenchimento circular que nasce de onde o mouse entrou (e sai por onde saiu)
        $$('.plan-btn').forEach((b) => {
            b.classList.add('fill-fx');
            const at = (e) => {
                const r = b.getBoundingClientRect();
                setVar(b, '--fx', `${(e.clientX - r.left).toFixed(0)}px`);
                setVar(b, '--fy', `${(e.clientY - r.top).toFixed(0)}px`);
                setVar(b, '--fd', `${Math.ceil(Math.max(r.width, r.height) * 2.4)}px`);
            };
            b.addEventListener('pointerenter', (e) => { at(e); b.classList.add('is-filled'); });
            b.addEventListener('pointerleave', (e) => { at(e); b.classList.remove('is-filled'); });
        });

        // Links do menu/rodapé: o texto "rola" para cima no hover
        $$('.nav-left a, .nav-right > li > a, .footer-bottom a').forEach((a) => {
            const t = a.textContent.trim();
            if (!t || a.children.length) return;
            const roll = el('span', 'roll');
            const back = el('span', '', t);
            back.setAttribute('aria-hidden', 'true');
            roll.append(el('span', '', t), back);
            a.textContent = '';
            a.appendChild(roll);
        });
    }

    /* =========================================================
       7. Clique com som (o cursor continua o do sistema)
       ========================================================= */
    window.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch') return;
        if (e.target instanceof Element && e.target.closest('a, button, summary')) sound.play('pop');
    });

    /* =========================================================
       8. Rodapé — letras em gravidade zero sob o cursor
       ========================================================= */
    if (RICH && footerMsg && footerChars.length) {
        track(footerMsg);
        const host = footerMsg.offsetParent || footerMsg.parentElement;
        const items = footerChars.map((c) => ({ c, cx: 0, cy: 0, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, seed: Math.random() * 2 - 1, live: false }));
        const measure = () => items.forEach((it) => {
            it.cx = it.c.offsetLeft + it.c.offsetWidth / 2;
            it.cy = it.c.offsetTop + it.c.offsetHeight / 2;
        });
        let measured = false, near = false;
        footerMsg.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { near = true; wake(); } });
        footerMsg.addEventListener('pointerleave', () => { near = false; wake(); });
        window.addEventListener('resize', () => { measured = false; });
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measured = false; });
        const R = 130;
        tasks.add((dt) => {
            if (!inView(footerMsg) || !P.active) return false;
            if (!measured) { measure(); measured = true; }
            const hr = host.getBoundingClientRect();
            const px = P.x - hr.left, py = P.y - hr.top;
            let again = false;
            items.forEach((it) => {
                const dx = it.cx - px, dy = it.cy - py, d = Math.hypot(dx, dy) || 1;
                const k = near && d < R ? 1 - d / R : 0;
                const e = k * k * (3 - 2 * k);
                const tx = (dx / d) * e * 11, ty = (dy / d) * e * 9 - e * 9, tr = e * it.seed * 16;
                [it.x, it.vx] = spring(it.x, tx, it.vx, 90, 9, dt);
                [it.y, it.vy] = spring(it.y, ty, it.vy, 90, 9, dt);
                [it.r, it.vr] = spring(it.r, tr, it.vr, 90, 9, dt);
                const moving = Math.abs(it.x) > 0.05 || Math.abs(it.y) > 0.05 || Math.abs(it.r) > 0.05 || Math.abs(it.vx) > 0.05 || Math.abs(it.vy) > 0.05;
                if (moving) {
                    it.c.style.transform = `translate(${it.x.toFixed(2)}px, ${it.y.toFixed(2)}px) rotate(${it.r.toFixed(2)}deg)`;
                    it.live = true;
                    again = true;
                } else if (it.live) {
                    it.c.style.removeProperty('transform');
                    it.live = false;
                }
            });
            return again;
        });
    }

    // Kerning de todos os títulos numa passada só, depois de todas as mudanças
    // no DOM acima: medir no meio delas obrigava o navegador a fazer o layout
    // da página inteira duas vezes no carregamento.
    kernGroups.forEach(applyKerning);

    wake();
})();
