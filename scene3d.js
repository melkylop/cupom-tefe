/* ============================================
   Cupom Tefé — Modelos 3D interativos
   --------------------------------------------
   Motor WebGL próprio (sem bibliotecas, compatível com a CSP
   "script-src 'self'" e com Trusted Types):
   • toon shading com contorno preto ("inverted hull") — o mesmo traço
     dos desenhos SVG do site;
   • sombra em retícula de quadrinho (halftone);
   • a luz segue o cursor ("o cursor é o sol");
   • arrastar gira o objeto com inércia, clicar faz "boing".
   Cada cena só é criada quando chega perto da tela e só renderiza
   enquanto está visível. Sem WebGL, o site fica exatamente como antes.
   ============================================ */

(() => {
    'use strict';

    const hosts = Array.from(document.querySelectorAll('[data-scene]'));
    if (!hosts.length) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const play = (name) => {
        const fx = window.CupomFX;
        if (fx && fx.sound) fx.sound.play(name);
    };

    /* ---------- Paleta (a mesma do styles.css) ---------- */
    const rgb = (h) => {
        const n = parseInt(h.slice(1), 16);
        return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    };
    const PAL = {
        ink: rgb('#0a0a0a'),
        white: rgb('#ffffff'), whiteShade: rgb('#D9D2C3'),
        cream: rgb('#FFF6E0'), creamShade: rgb('#E2CB98'),
        yellow: rgb('#FFCC00'), yellowShade: rgb('#E89A00'),
        yellowLight: rgb('#FFE066'), yellowLightShade: rgb('#F2B200'),
        red: rgb('#E83C26'), redShade: rgb('#A8260F'),
        redLight: rgb('#FF6F5C'), redLightShade: rgb('#D2412C'),
        blue: rgb('#2BB8E0'), blueShade: rgb('#167FA3'),
        purple: rgb('#8B3DFF'), purpleShade: rgb('#5A1FBF'),
        moon: rgb('#FFF6E0'), moonShade: rgb('#C2A26A'),
        crater: rgb('#EAD6AA'), craterShade: rgb('#9E8049'),
    };

    /* ---------- Matemática (matrizes 4x4, column-major) ---------- */
    const M = {
        id() { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },
        mul(a, b) {
            const o = new Float32Array(16);
            for (let c = 0; c < 4; c++) {
                for (let r = 0; r < 4; r++) {
                    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
                }
            }
            return o;
        },
        chain(...ms) { let r = ms[0]; for (let i = 1; i < ms.length; i++) r = M.mul(r, ms[i]); return r; },
        T(x, y, z) { const m = M.id(); m[12] = x; m[13] = y; m[14] = z; return m; },
        S(x, y = x, z = x) { const m = M.id(); m[0] = x; m[5] = y; m[10] = z; return m; },
        RX(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); },
        RY(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); },
        RZ(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
        persp(fovy, aspect, near, far) {
            const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
            return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
        },
    };

    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));
    // Mola amortecida (Euler semi-implícito) → [posição, velocidade]
    const spring = (x, target, v, k, c, dt) => {
        v += (k * (target - x) - c * v) * dt;
        return [x + v * dt, v];
    };

    /* ---------- Geometria procedural ---------- */
    const pack = (pos, nrm, out, uv, idx) => ({
        pos: new Float32Array(pos), nrm: new Float32Array(nrm), out: new Float32Array(out),
        uv: new Float32Array(uv), idx: new Uint16Array(idx),
    });

    function sphereGeo(r, ws, hs) {
        const pos = [], nrm = [], uv = [], idx = [];
        for (let y = 0; y <= hs; y++) {
            const th = (y / hs) * Math.PI;
            for (let x = 0; x <= ws; x++) {
                const ph = (x / ws) * Math.PI * 2;
                const nx = Math.sin(th) * Math.cos(ph), ny = Math.cos(th), nz = Math.sin(th) * Math.sin(ph);
                pos.push(nx * r, ny * r, nz * r);
                nrm.push(nx, ny, nz);
                uv.push(x / ws, y / hs);
            }
        }
        for (let y = 0; y < hs; y++) {
            for (let x = 0; x < ws; x++) {
                const a = y * (ws + 1) + x, b = a + ws + 1;
                idx.push(a, a + 1, b, b, a + 1, b + 1);
            }
        }
        return pack(pos, nrm, nrm, uv, idx);
    }

    // Anel achatado (toro de seção elíptica): R = raio, a = meia largura, b = meia espessura
    function ringGeo(R, a, b, su, sv) {
        const pos = [], nrm = [], uv = [], idx = [];
        for (let i = 0; i <= su; i++) {
            const u = (i / su) * Math.PI * 2, cu = Math.cos(u), snu = Math.sin(u);
            for (let j = 0; j <= sv; j++) {
                const v = (j / sv) * Math.PI * 2, cv = Math.cos(v), snv = Math.sin(v);
                const rr = R + a * cv;
                pos.push(rr * cu, b * snv, rr * snu);
                let nr = cv / a, ny = snv / b;
                const l = Math.hypot(nr, ny); nr /= l; ny /= l;
                nrm.push(nr * cu, ny, nr * snu);
                uv.push(i / su, j / sv);
            }
        }
        for (let i = 0; i < su; i++) {
            for (let j = 0; j < sv; j++) {
                const p = i * (sv + 1) + j, q = p + sv + 1;
                idx.push(p, p + 1, q, q, p + 1, q + 1);
            }
        }
        return pack(pos, nrm, nrm, uv, idx);
    }

    // Contorno do cupom: retângulo arredondado com os "picotes" semicirculares nas laterais (sentido anti-horário)
    function ticketOutline(W, H, rc, rn) {
        const hw = W / 2, hh = H / 2, pts = [];
        const arc = (cx, cy, r, a0, a1, n) => {
            for (let i = 0; i <= n; i++) {
                const a = a0 + ((a1 - a0) * i) / n;
                pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
            }
        };
        const P = Math.PI;
        arc(hw - rc, -hh + rc, rc, -P / 2, 0, 8);          // canto inferior direito
        arc(hw, 0, rn, -P / 2, (-3 * P) / 2, 16);          // picote direito (para dentro)
        arc(hw - rc, hh - rc, rc, 0, P / 2, 8);            // canto superior direito
        arc(-hw + rc, hh - rc, rc, P / 2, P, 8);           // canto superior esquerdo
        arc(-hw, 0, rn, P / 2, -P / 2, 16);                // picote esquerdo (para dentro)
        arc(-hw + rc, -hh + rc, rc, P, (3 * P) / 2, 8);    // canto inferior esquerdo
        return pts;
    }

    function ticketGeo(W, H, d, rc, rn) {
        const pts = ticketOutline(W, H, rc, rn);
        const n = pts.length, hw = W / 2, hh = H / 2, S = Math.SQRT1_2;
        // normal 2D de cada aresta e, por vértice, a média das vizinhas (laterais suaves)
        const en = pts.map((p, i) => {
            const q = pts[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
            return [dy / l, -dx / l];
        });
        const vn = pts.map((_, i) => {
            const a = en[(i - 1 + n) % n], b = en[i], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1;
            return [x / l, y / l];
        });
        const pos = [], nrm = [], out = [], uv = [], idx = [];
        const add = (p, nn, o, t) => { pos.push(...p); nrm.push(...nn); out.push(...o); uv.push(...t); return pos.length / 3 - 1; };

        // Frente (z+): metade de cima da textura
        const fc = add([0, 0, d], [0, 0, 1], [0, 0, 1], [0.5, 0.25]);
        const fr = pts.map((p, i) => add([p[0], p[1], d], [0, 0, 1], [vn[i][0] * S, vn[i][1] * S, S], [(p[0] + hw) / W, ((hh - p[1]) / H) * 0.5]));
        for (let i = 0; i < n; i++) idx.push(fc, fr[i], fr[(i + 1) % n]);
        // Verso (z-): metade de baixo, espelhada para ler certo por trás
        const bc = add([0, 0, -d], [0, 0, -1], [0, 0, -1], [0.5, 0.75]);
        const br = pts.map((p, i) => add([p[0], p[1], -d], [0, 0, -1], [vn[i][0] * S, vn[i][1] * S, -S], [(hw - p[0]) / W, 0.5 + ((hh - p[1]) / H) * 0.5]));
        for (let i = 0; i < n; i++) idx.push(bc, br[(i + 1) % n], br[i]);
        // Laterais (uv negativo = cor sólida)
        const sf = pts.map((p, i) => add([p[0], p[1], d], [vn[i][0], vn[i][1], 0], [vn[i][0] * S, vn[i][1] * S, S], [-1, -1]));
        const sb = pts.map((p, i) => add([p[0], p[1], -d], [vn[i][0], vn[i][1], 0], [vn[i][0] * S, vn[i][1] * S, -S], [-1, -1]));
        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            idx.push(sf[i], sb[i], sf[j], sf[j], sb[i], sb[j]);
        }
        return pack(pos, nrm, out, uv, idx);
    }

    /* ---------- Arte impressa no cupom (canvas 2D → textura) ---------- */
    function ticketArt() {
        const c = document.createElement('canvas');
        c.width = 1024; c.height = 1024;
        const g = c.getContext('2d');
        const INK = '#0a0a0a';
        const DISPLAY = '"Bagel Fat One", "Arial Black", Impact, sans-serif';
        const HAND = 'Caveat, "Comic Sans MS", cursive';
        const BODY = 'Inter, system-ui, sans-serif';

        const rrect = (x, y, w, h, r) => {
            g.beginPath();
            g.moveTo(x + r, y);
            g.arcTo(x + w, y, x + w, y + h, r);
            g.arcTo(x + w, y + h, x, y + h, r);
            g.arcTo(x, y + h, x, y, r);
            g.arcTo(x, y, x + w, y, r);
            g.closePath();
        };
        const star = (cx, cy, R, fill) => {
            const k = R * 0.2;
            g.beginPath();
            g.moveTo(cx, cy - R);
            g.quadraticCurveTo(cx + k, cy - k, cx + R, cy);
            g.quadraticCurveTo(cx + k, cy + k, cx, cy + R);
            g.quadraticCurveTo(cx - k, cy + k, cx - R, cy);
            g.quadraticCurveTo(cx - k, cy - k, cx, cy - R);
            g.closePath();
            g.fillStyle = fill; g.fill();
            g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke();
        };
        const fit = (txt, weight, family, size, maxW) => {
            do { g.font = `${weight} ${size}px ${family}`; size -= 2; } while (g.measureText(txt).width > maxW && size > 12);
        };
        const text = (txt, x, y, fill, { shadow = null, stroke = 0, off = 7 } = {}) => {
            if (shadow) { g.fillStyle = shadow; g.fillText(txt, x + off, y + off); }
            if (stroke) { g.lineWidth = stroke; g.lineJoin = 'round'; g.strokeStyle = INK; g.strokeText(txt, x, y); }
            g.fillStyle = fill; g.fillText(txt, x, y);
        };
        const frame = (stroke, perfX) => {
            g.setLineDash([22, 16]); g.lineWidth = 6; g.strokeStyle = stroke;
            rrect(48, 48, 928, 416, 30); g.stroke();
            g.beginPath(); g.moveTo(perfX, 76); g.lineTo(perfX, 436); g.stroke();
            g.setLineDash([]);
        };
        g.textAlign = 'center';
        g.textBaseline = 'middle';

        // FRENTE — amarelo, "1+1"
        g.fillStyle = '#FFCC00'; g.fillRect(0, 0, 1024, 512);
        frame(INK, 716);
        g.font = `600 66px ${HAND}`; text('compre 1, leve 2', 382, 132, '#E83C26');
        fit('1+1', '400', DISPLAY, 214, 500); text('1+1', 382, 282, INK, { shadow: '#ffffff', off: 9 });
        g.font = `800 34px ${BODY}`; text('CUPOM TEFÉ', 382, 410, INK);
        star(850, 196, 86, '#ffffff');
        g.font = `400 96px ${DISPLAY}`; text('2º', 850, 338, '#E83C26', { stroke: 12 });
        g.font = `800 30px ${BODY}`; text('GRÁTIS', 850, 420, INK);

        // VERSO — vermelho, marca
        g.save();
        g.translate(0, 512);
        g.fillStyle = '#E83C26'; g.fillRect(0, 0, 1024, 512);
        frame('#FFF6E0', 308);
        fit('CUPOM●TEFÉ', '400', DISPLAY, 96, 580); text('CUPOM●TEFÉ', 646, 218, '#FFF6E0', { shadow: INK, off: 7 });
        g.font = `600 70px ${HAND}`; text('cidade em dobro', 646, 322, '#FFCC00');
        g.font = `800 26px ${BODY}`; text('VÁLIDO NOS PARCEIROS DE TEFÉ/AM', 646, 410, '#FFF6E0');
        star(174, 256, 86, '#FFCC00');
        g.restore();
        return c;
    }

    /* ---------- Shaders ---------- */
    const VS = `
        attribute vec3 aPos; attribute vec3 aNrm; attribute vec3 aOut; attribute vec2 aUv;
        uniform mat4 uProj; uniform mat4 uView; uniform mat4 uModel; uniform float uGrow;
        varying vec3 vN; varying vec3 vW; varying vec3 vO; varying vec2 vUv;
        void main() {
            vec4 w = uModel * vec4(aPos + aOut * uGrow, 1.0);
            vW = w.xyz;
            vN = (uModel * vec4(aNrm, 0.0)).xyz;
            vO = aPos;
            vUv = aUv;
            gl_Position = uProj * uView * w;
        }`;

    const FS = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif
        uniform vec3 uColor; uniform vec3 uShade; uniform vec3 uColor2; uniform vec3 uShade2; uniform vec3 uInk;
        uniform vec3 uLight; uniform vec3 uEye;
        uniform float uLine; uniform int uMode; uniform float uBand; uniform float uDot; uniform float uSpec; uniform float uSheen;
        uniform vec4 uCraters[8];
        uniform sampler2D uTex;
        varying vec3 vN; varying vec3 vW; varying vec3 vO; varying vec2 vUv;

        void main() {
            if (uLine > 0.5) { gl_FragColor = vec4(uInk, 1.0); return; }
            vec3 n = normalize(vN);
            vec3 L = normalize(uLight);
            vec3 V = normalize(uEye - vW);
            vec3 lit = uColor; vec3 shd = uShade; float ink = 0.0;

            if (uMode == 1) {                       // faixas onduladas (planeta)
                float y = vO.y / uBand + 0.07 * sin(vO.x * 5.0 + vO.z * 3.0);
                float s = step(0.5, fract(y * 2.6 + 0.25));
                lit = mix(uColor, uColor2, s); shd = mix(uShade, uShade2, s);
            } else if (uMode == 2) {                // crateras com contorno (lua)
                vec3 o = normalize(vO);
                for (int i = 0; i < 8; i++) {
                    float ang = acos(clamp(dot(o, uCraters[i].xyz), -1.0, 1.0));
                    float rad = uCraters[i].w;
                    if (ang < rad) { lit = uColor2; shd = uShade2; }
                    ink = max(ink, 1.0 - smoothstep(0.014, 0.032, abs(ang - rad)));
                }
            } else if (uMode == 3) {                // textura impressa (cupom)
                if (vUv.x >= 0.0) { vec3 t = texture2D(uTex, vUv).rgb; lit = t; shd = t * uShade; }
                else { lit = uColor2; shd = uShade2; }
            } else if (uMode == 4) {                // anel com faixa interna e traço
                float rr = length(vO.xz);
                float s = step(uBand, rr);
                lit = mix(uColor2, uColor, s); shd = mix(uShade2, uShade, s);
                ink = 1.0 - smoothstep(0.012, 0.03, abs(rr - uBand));
            }

            // Toon + retícula: luz cheia, meio-tom em pontos, sombra chapada
            float ndl = dot(n, L);
            float t = smoothstep(-0.1, 0.5, ndl);
            vec2 g = gl_FragCoord.xy / uDot;
            g = vec2(g.x + g.y, g.y - g.x) * 0.70710678;
            float r = sqrt(1.0 - t) * 0.74;
            float dots = (1.0 - smoothstep(r - 0.07, r + 0.07, length(fract(g) - 0.5))) * step(0.02, 1.0 - t);
            float core = 1.0 - smoothstep(-0.22, -0.16, ndl);
            vec3 col = mix(lit, shd, max(dots, core));

            // Brilho de desenho animado (mancha branca de borda dura)
            vec3 H = normalize(L + V);
            float sp = pow(max(dot(n, H), 0.0), 60.0);
            col = mix(col, vec3(1.0), smoothstep(0.5, 0.56, sp) * uSpec);

            // Reflexo de "vitrine" que varre o cupom: uma faixa larga e uma fina
            if (uMode == 3 && vUv.x >= 0.0) {
                float b = vO.x * 0.55 + vO.y - uSheen;
                float shine = (1.0 - smoothstep(0.07, 0.09, abs(b))) + (1.0 - smoothstep(0.018, 0.032, abs(b - 0.2)));
                col = mix(col, vec3(1.0), clamp(shine, 0.0, 1.0) * 0.6);
            }
            col = mix(col, uInk, ink);
            gl_FragColor = vec4(col, 1.0);
        }`;

    function makeProgram(gl) {
        const sh = (type, src) => {
            const s = gl.createShader(type);
            gl.shaderSource(s, src);
            gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
            return s;
        };
        const p = gl.createProgram();
        gl.attachShader(p, sh(gl.VERTEX_SHADER, VS));
        gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
        const u = {};
        ['uProj', 'uView', 'uModel', 'uGrow', 'uColor', 'uShade', 'uColor2', 'uShade2', 'uInk', 'uLight', 'uEye',
            'uLine', 'uMode', 'uBand', 'uDot', 'uSpec', 'uSheen', 'uTex'].forEach((k) => { u[k] = gl.getUniformLocation(p, k); });
        u.uCraters = gl.getUniformLocation(p, 'uCraters[0]');
        const a = {};
        ['aPos', 'aNrm', 'aOut', 'aUv'].forEach((k) => { a[k] = gl.getAttribLocation(p, k); });
        return { p, u, a };
    }

    /* ---------- Ponteiro global (só mouse/caneta) ---------- */
    const G = { x: 0, y: 0, active: false };
    window.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        G.x = e.clientX; G.y = e.clientY; G.active = true;
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => { G.active = false; });

    /* ---------- Palco: um canvas + um contexto WebGL por cena ---------- */
    const FOV = (30 * Math.PI) / 180, TAN = Math.tan(FOV / 2);

    class Stage {
        constructor(host, kind) {
            if (!SCENES[kind]) throw new Error('cena desconhecida: ' + kind);
            this.host = host;
            this.kind = kind;
            this.canvas = document.createElement('canvas');
            this.canvas.className = 'scene3d-canvas';
            host.appendChild(this.canvas);
            this.s = {
                rx: 0, ry: 0, vx: 0, vy: 0, spin: 0, lookX: 0, lookY: 0,
                hover: 0, hoverV: 0, hoverOn: false, sq: 0, sqV: 0,
                drag: false, moved: 0, lastX: 0, lastY: 0, lastT: 0,
                L: [-0.55, 0.65, 0.8],
            };
            this.visible = false;
            this.lost = false;
            this.cssW = 0; this.cssH = 0;
            try {
                this.init();
            } catch (err) {
                this.canvas.remove();
                throw err;
            }
            this.bind();
            if ('ResizeObserver' in window) new ResizeObserver(() => this.measure()).observe(this.canvas);
            this.measure();
            // Dentro de um link (o planetinha da marca): arrastar/cutucar o modelo
            // não pode arrastar o link nem navegar.
            const link = host.closest('a');
            if (link) {
                link.setAttribute('draggable', 'false');
                this.canvas.addEventListener('click', (e) => e.preventDefault());
            }
            host.classList.add('is-ready');
        }

        init() {
            const opts = { alpha: true, antialias: true, premultipliedAlpha: true, depth: true, powerPreference: 'low-power' };
            const gl = this.canvas.getContext('webgl', opts) || this.canvas.getContext('experimental-webgl', opts);
            if (!gl) throw new Error('WebGL indisponível');
            this.gl = gl;
            this.prog = makeProgram(gl);
            gl.enable(gl.DEPTH_TEST);
            gl.enable(gl.CULL_FACE);
            this.scene = SCENES[this.kind](this);
        }

        mesh(geo, mat) {
            const gl = this.gl;
            const buf = (data, target = gl.ARRAY_BUFFER) => {
                const b = gl.createBuffer();
                gl.bindBuffer(target, b);
                gl.bufferData(target, data, gl.STATIC_DRAW);
                return b;
            };
            return {
                buf: {
                    pos: buf(geo.pos), nrm: buf(geo.nrm), out: buf(geo.out), uv: buf(geo.uv),
                    idx: buf(geo.idx, gl.ELEMENT_ARRAY_BUFFER), count: geo.idx.length,
                },
                mat: Object.assign({ color: PAL.white, shade: PAL.whiteShade, color2: null, shade2: null, mode: 0, spec: 0.5, band: 1, tex: null, craters: null }, mat),
                model: M.id(),
                line: 1,
                hidden: false,
            };
        }

        texture(source) {
            const gl = this.gl;
            const t = gl.createTexture();
            const upload = (src) => {
                gl.bindTexture(gl.TEXTURE_2D, t);
                gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
                gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
                gl.generateMipmap(gl.TEXTURE_2D);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                const ext = gl.getExtension('EXT_texture_filter_anisotropic');
                if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
            };
            upload(source);
            return { t, update: upload };
        }

        measure() {
            this.cssW = this.canvas.clientWidth;
            this.cssH = this.canvas.clientHeight;
        }

        bind() {
            const c = this.canvas, s = this.s;
            c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
            c.addEventListener('webglcontextrestored', () => {
                try { this.init(); this.lost = false; kick(); } catch (_) { /* fica sem 3D */ }
            });
            c.addEventListener('pointerenter', () => { s.hoverOn = true; kick(); });
            c.addEventListener('pointerleave', () => { s.hoverOn = false; });
            c.addEventListener('pointerdown', (e) => {
                if (e.button !== 0) return;
                s.drag = true; s.moved = 0;
                s.lastX = e.clientX; s.lastY = e.clientY; s.lastT = performance.now();
                s.vx = s.vy = 0;
                try { c.setPointerCapture(e.pointerId); } catch (_) { /* ok */ }
                this.host.classList.add('is-dragging');
                kick();
            });
            c.addEventListener('pointermove', (e) => {
                if (!s.drag) return;
                const now = performance.now();
                const dx = e.clientX - s.lastX, dy = e.clientY - s.lastY;
                const dts = Math.max(8, now - s.lastT) / 1000;
                s.lastX = e.clientX; s.lastY = e.clientY; s.lastT = now;
                s.moved += Math.abs(dx) + Math.abs(dy);
                const k = 0.011;
                s.ry += dx * k;
                s.rx = clamp(s.rx + dy * k, -1.1, 1.1);
                s.vy = clamp(s.vy * 0.4 + ((dx * k) / dts) * 0.6, -22, 22);
                s.vx = clamp(s.vx * 0.4 + ((dy * k) / dts) * 0.6, -12, 12);
            });
            const end = (poke) => () => {
                if (!s.drag) return;
                s.drag = false;
                this.host.classList.remove('is-dragging');
                if (performance.now() - s.lastT > 90) { s.vx = 0; s.vy = 0; } // soltou parado: sem inércia
                if (poke && s.moved < 6) this.poke();
                else if (Math.abs(s.vy) > 4) play('whoosh');
            };
            c.addEventListener('pointerup', end(true));
            c.addEventListener('pointercancel', end(false));
        }

        poke() {
            this.s.sqV += 7.5;
            if (this.scene.onPoke) this.scene.onPoke();
            else play('boing');
            kick();
        }

        frame(t, dt) {
            const { gl, s } = this;
            if (!gl || this.lost || gl.isContextLost()) return;
            if (!this.cssW || !this.cssH) this.measure();
            if (!this.cssW || !this.cssH) return;
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            const W = Math.round(this.cssW * dpr), H = Math.round(this.cssH * dpr);
            if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }

            // Com o cursor sobre o modelo (ou arrastando), ele "olha" para o cursor
            // e é iluminado por ele; fora disso, volta à pose e à luz de repouso.
            // (o retângulo só é lido com o cursor perto: ler a cada quadro obrigava
            //  o navegador a refazer o layout da página em todo quadro)
            const near = G.active && (s.hoverOn || s.drag);
            let cx = 0, cy = 0;
            if (near) {
                const r = this.canvas.getBoundingClientRect();
                cx = r.left + r.width / 2; cy = r.top + r.height / 2;
            }
            let tx = 0, ty = 0;
            if (near && !reduce) { tx = clamp((G.x - cx) / 700, -1, 1); ty = clamp((G.y - cy) / 520, -1, 1); }
            s.lookX = damp(s.lookX, tx, 3, dt);
            s.lookY = damp(s.lookY, ty, 3, dt);
            let L = near ? [(G.x - cx) / 280, -(G.y - cy) / 280 + 0.3, 1] : [-0.6, 0.7, 0.85];
            const ln = Math.hypot(L[0], L[1], L[2]);
            L = L.map((v) => v / ln);
            for (let i = 0; i < 3; i++) s.L[i] = damp(s.L[i], L[i], 6, dt);

            // Inércia do arrasto e retorno suave à pose
            if (!s.drag) {
                s.ry += s.vy * dt;
                s.rx += s.vx * dt;
                const fr = Math.exp(-dt * 2.4);
                s.vy *= fr; s.vx *= fr;
                s.rx = damp(s.rx, 0, 1.6, dt);
            }
            if (!reduce) s.spin += dt * (this.scene.idle || 0);
            [s.hover, s.hoverV] = spring(s.hover, s.hoverOn ? 1 : 0, s.hoverV, 180, 12, dt);
            [s.sq, s.sqV] = spring(s.sq, 0, s.sqV, 260, 7, dt);

            const bob = reduce ? 0 : Math.sin(t * 1.3) * 0.045 * (this.scene.bob == null ? 1 : this.scene.bob);
            const k = 1 + s.hover * 0.06;
            const q = clamp(s.sq, -0.45, 0.45);
            const root = M.chain(
                M.T(0, bob, 0),
                M.S(k * (1 + q * 0.5), k * (1 - q), k * (1 + q * 0.5)),
                M.RX(s.lookY * 0.32 + s.rx),
                M.RY(s.lookX * 0.5 + s.ry),
            );
            this.scene.update(t, dt, root);

            // Câmera: enquadra a cena (fit = meia largura/altura em unidades do mundo)
            const aspect = W / H;
            const [fw, fh] = this.scene.fit;
            const D = Math.max(fh / TAN, fw / (TAN * aspect));
            const grow = ((this.scene.line || 3) * (2 * D * TAN)) / this.cssH;

            gl.viewport(0, 0, W, H);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            const { p, u } = this.prog;
            gl.useProgram(p);
            gl.uniformMatrix4fv(u.uProj, false, M.persp(FOV, aspect, 0.1, 100));
            gl.uniformMatrix4fv(u.uView, false, M.T(0, 0, -D));
            gl.uniform3fv(u.uInk, PAL.ink);
            gl.uniform3fv(u.uLight, this.scene.light || s.L);
            gl.uniform3f(u.uEye, 0, 0, D);
            gl.uniform1f(u.uDot, 5.5 * dpr);

            for (const m of this.scene.meshes) {
                if (m.hidden) continue;
                this.bindMesh(m);
                gl.uniformMatrix4fv(u.uModel, false, m.model);
                // 1) contorno: casca inflada, só as faces de trás, em preto
                gl.cullFace(gl.FRONT);
                gl.uniform1f(u.uLine, 1);
                gl.uniform1f(u.uGrow, grow * m.line);
                gl.drawElements(gl.TRIANGLES, m.buf.count, gl.UNSIGNED_SHORT, 0);
                // 2) preenchimento com toon shading
                gl.cullFace(gl.BACK);
                gl.uniform1f(u.uLine, 0);
                gl.uniform1f(u.uGrow, 0);
                gl.drawElements(gl.TRIANGLES, m.buf.count, gl.UNSIGNED_SHORT, 0);
            }
        }

        bindMesh(m) {
            const gl = this.gl, { a, u } = this.prog, b = m.buf, mt = m.mat;
            const attr = (loc, buffer, size) => {
                if (loc < 0) return;
                gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
                gl.enableVertexAttribArray(loc);
                gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
            };
            attr(a.aPos, b.pos, 3); attr(a.aNrm, b.nrm, 3); attr(a.aOut, b.out, 3); attr(a.aUv, b.uv, 2);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.idx);
            gl.uniform3fv(u.uColor, mt.color);
            gl.uniform3fv(u.uShade, mt.shade);
            gl.uniform3fv(u.uColor2, mt.color2 || mt.color);
            gl.uniform3fv(u.uShade2, mt.shade2 || mt.shade);
            gl.uniform1i(u.uMode, mt.mode);
            gl.uniform1f(u.uSpec, mt.spec);
            gl.uniform1f(u.uBand, mt.band);
            gl.uniform1f(u.uSheen, mt.sheen == null ? -99 : mt.sheen);
            if (mt.craters) gl.uniform4fv(u.uCraters, mt.craters);
            if (mt.tex) {
                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D, mt.tex.t);
                gl.uniform1i(u.uTex, 0);
            }
        }
    }

    /* ---------- Cenas ---------- */
    const SCENES = {
        // "Como funciona": a lua cresce a cada passo — do crescente (passo 1) à lua cheia (passo 4)
        moon(st) {
            const raw = [
                [0.35, 0.45, 0.82, 0.32], [-0.55, 0.25, 0.8, 0.2], [0.05, -0.55, 0.83, 0.24], [0.75, -0.25, 0.6, 0.15],
                [-0.3, -0.35, 0.88, 0.11], [-0.85, 0.45, 0.25, 0.27], [0.55, 0.75, -0.35, 0.22], [0.1, -0.35, -0.93, 0.3],
            ];
            const craters = new Float32Array(raw.flatMap(([x, y, z, r]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, r]; }));
            const moon = st.mesh(sphereGeo(1, 64, 40), {
                color: PAL.moon, shade: PAL.moonShade, color2: PAL.crater, shade2: PAL.craterShade, mode: 2, spec: 0.3, craters,
            });
            const PHASES = [2.05, 1.5, 0.85, 0.1];
            const steps = Array.from(document.querySelectorAll('.how-step'));
            const current = () => Math.max(0, steps.findIndex((b) => b.classList.contains('active')));
            let ph = PHASES[current()] || PHASES[0], phV = 0, phT = ph;
            steps.forEach((b, i) => b.addEventListener('click', () => { phT = PHASES[i] == null ? phT : PHASES[i]; kick(); }));
            const scene = {
                fit: [1.32, 1.32], idle: 0.12, line: 3.2,
                meshes: [moon],
                light: [0, 0, 1],
                onPoke() { play('pop'); },
                update(t, dt, root) {
                    [ph, phV] = spring(ph, phT, phV, 30, 9, dt);
                    scene.light = [Math.sin(ph), 0.22, Math.cos(ph)];
                    moon.model = M.mul(root, M.RY(st.s.spin));
                },
            };
            return scene;
        },

        // "Escolha sua órbita": planeta com anel e 3 luas — uma por plano.
        // Passar o mouse num plano acende (e acelera) a lua correspondente.
        planet(st) { return SCENES.orbit(st, { cards: true }); },

        // Marca no topo: o mesmo planeta vermelho, em miniatura (sem ligação com os cards)
        brandPlanet(st) { return SCENES.orbit(st, { cards: false, line: 2.2, idle: 0.35, fit: [2.9, 1.68] }); },

        orbit(st, opts = {}) {
            const body = st.mesh(sphereGeo(1, 64, 40), {
                color: PAL.red, shade: PAL.redShade, color2: PAL.redLight, shade2: PAL.redLightShade, mode: 1, band: 1, spec: 0.75,
            });
            const ring = st.mesh(ringGeo(1.72, 0.42, 0.045, 160, 16), {
                color: PAL.cream, shade: PAL.creamShade, color2: PAL.yellow, shade2: PAL.yellowShade, mode: 4, band: 1.6, spec: 0.45,
            });
            const moonGeo = sphereGeo(0.17, 28, 18);
            const moons = [
                { c: PAL.blue, s: PAL.blueShade, r: 2.42, inc: 0.42, sp: 0.55, a: 0.4 },
                { c: PAL.white, s: PAL.whiteShade, r: 2.62, inc: -0.22, sp: 0.4, a: 2.5 },
                { c: PAL.purple, s: PAL.purpleShade, r: 2.25, inc: 0.12, sp: 0.7, a: 4.4 },
            ].map((m) => Object.assign(m, { mesh: st.mesh(moonGeo, { color: m.c, shade: m.s, spec: 0.85 }), k: 1, kv: 0 }));
            let focus = -1;
            if (opts.cards) {
                document.querySelectorAll('.plan-card').forEach((card, i) => {
                    const on = () => { focus = i; kick(); };
                    const off = () => { if (focus === i) focus = -1; };
                    card.addEventListener('pointerenter', on);
                    card.addEventListener('pointerleave', off);
                    card.addEventListener('focusin', on);
                    card.addEventListener('focusout', off);
                });
            }
            let boost = 0;
            return {
                fit: opts.fit || [2.55, 1.5], idle: opts.idle || 0.28, line: opts.line || 3,
                meshes: [body, ring, ...moons.map((m) => m.mesh)],
                onPoke() { boost = 6; play('boing'); },
                update(t, dt, root) {
                    boost = damp(boost, 0, 2, dt);
                    const base = M.chain(root, M.RX(0.36), M.RZ(0.32));
                    body.model = M.mul(base, M.RY(st.s.spin));
                    ring.model = base;
                    moons.forEach((m, i) => {
                        const on = focus === i;
                        if (!reduce) m.a += dt * m.sp * (on ? 2.6 : 1) * (1 + boost);
                        [m.k, m.kv] = spring(m.k, on ? 1.8 : 1, m.kv, 160, 11, dt);
                        m.mesh.model = M.chain(base, M.RX(m.inc), M.T(Math.cos(m.a) * m.r, 0, Math.sin(m.a) * m.r), M.S(m.k));
                        m.mesh.line = 1 / m.k;
                    });
                },
            };
        },

        // "Parceiros em órbita": o próprio cupom, impresso. Clique para virar.
        ticket(st) {
            const tex = st.texture(ticketArt());
            if (document.fonts && document.fonts.ready) {
                document.fonts.ready.then(() => { if (!st.lost) { tex.update(ticketArt()); kick(); } });
            }
            const card = st.mesh(ticketGeo(2.2, 1.1, 0.065, 0.12, 0.15), {
                mode: 3, tex, shade: [0.84, 0.72, 0.76], color2: PAL.yellow, shade2: PAL.yellowShade, spec: 0, sheen: -99,
            });
            let flip = 0, flipV = 0, flipT = 0;
            let sheenT = 1.2, wasHover = false;          // varre a cada 4 s e sempre que o mouse chega
            return {
                fit: [1.3, 0.8], idle: 0, line: 3, bob: 0.8,
                meshes: [card],
                onPoke() { flipT += Math.PI; play('whoosh'); },
                update(t, dt, root) {
                    [flip, flipV] = spring(flip, flipT, flipV, 90, 11, dt);
                    const sway = reduce ? 0 : Math.sin(t * 0.7) * 0.38;
                    const roll = reduce ? 0 : Math.sin(t * 0.5) * 0.05;
                    card.model = M.chain(root, M.RZ(-0.07 + roll), M.RY(sway + flip), M.RX(-0.16));
                    if (st.s.hoverOn && !wasHover) sheenT = 0;
                    wasHover = st.s.hoverOn;
                    if (!reduce) sheenT = (sheenT + dt) % 4;
                    card.mat.sheen = sheenT < 0.9 ? -1.9 + (sheenT / 0.9) * 3.8 : -99;
                },
            };
        },

        // Rodapé: a logo de planeta, agora em 3D
        mini(st) {
            const body = st.mesh(sphereGeo(1, 48, 32), {
                color: PAL.yellow, shade: PAL.yellowShade, color2: PAL.yellowLight, shade2: PAL.yellowLightShade, mode: 1, band: 1, spec: 0.8,
            });
            const ring = st.mesh(ringGeo(1.7, 0.4, 0.05, 128, 14), {
                color: PAL.cream, shade: PAL.creamShade, color2: PAL.ink, shade2: PAL.ink, mode: 4, band: 1.42, spec: 0.4,
            });
            return {
                fit: [2.2, 1.35], idle: 0.4, line: 2.6,
                meshes: [body, ring],
                onPoke() { st.s.vy += 9; play('pop'); },
                update(t, dt, root) {
                    const base = M.chain(root, M.RX(0.3), M.RZ(-0.35));
                    body.model = M.mul(base, M.RY(st.s.spin));
                    ring.model = base;
                },
            };
        },
    };

    /* ---------- Posicionamento: ao lado do título (ou do card de detalhe), no espaço livre ---------- */
    const fitToDetail = (host) => {
        const box = host.parentElement;
        const card = box && box.querySelector('.how-detail');
        if (!card || card.offsetParent !== box) return;
        // medidas de layout (offset*), não do retângulo na tela: a animação de entrada
        // do card (translate) não pode deslocar a lua
        const right = card.offsetLeft + card.offsetWidth;
        const free = box.clientWidth - right - 24;
        if (free < 200 || box.clientWidth < 600) { host.classList.add('is-off'); return; }
        host.classList.remove('is-off');
        const w = Math.min(free, 380);
        // não passa por cima dos botões dos passos (o canvas recebe cliques)
        const h = clamp(card.offsetHeight + 16, 200, 300);
        host.style.setProperty('--l', `${Math.round(right + 24 + (free - w) / 2)}px`);
        host.style.setProperty('--t', `${Math.round(card.offsetTop + card.offsetHeight / 2 - h / 2)}px`);
        host.style.setProperty('--w', `${Math.round(w)}px`);
        host.style.setProperty('--h', `${Math.round(h)}px`);
    };
    const fitToTitle = (host) => {
        if (host.dataset.fit === 'detail') { fitToDetail(host); return; }
        const box = host.parentElement;
        const title = box && box.querySelector('.how-title');
        if (!title) return;
        const ref = title.querySelector('.split') || title;
        const bb = box.getBoundingClientRect();
        const tb = title.parentElement.getBoundingClientRect();
        let right;
        if (ref === title) {
            const range = document.createRange();
            range.selectNodeContents(title);
            right = range.getBoundingClientRect().right;
        } else {
            right = ref.getBoundingClientRect().right;
        }
        const free = bb.right - right - 24;
        if (free < 200 || bb.width < 600) { host.classList.add('is-off'); return; }
        host.classList.remove('is-off');
        const w = Math.min(free, 440);
        let h = clamp(tb.height + 60, 220, 330);
        let top = tb.top - bb.top + tb.height / 2 - h / 2;
        // título baixo (ex.: "ESCOLHA SUA ÓRBITA" numa linha): o modelo sobe para o respiro
        // acima do título e encolhe se precisar, sem invadir os cards logo abaixo nem os
        // selos pendurados neles (24 px). offsetTop: a animação de entrada não interfere.
        const next = title.parentElement.nextElementSibling;
        if (next && next !== host && next.offsetParent === box) {
            const floor = next.offsetTop - 24;
            const pad = box.parentElement ? parseFloat(getComputedStyle(box.parentElement).paddingTop) || 0 : 0;
            const ceil = -pad + 12;
            if (top + h > floor) {
                top = Math.max(ceil, floor - h);
                h = Math.min(h, floor - top);
            }
            if (h < 140) { host.classList.add('is-off'); return; }
        }
        host.style.setProperty('--l', `${Math.round(right - bb.left + 24 + (free - w) / 2)}px`);
        host.style.setProperty('--t', `${Math.round(top)}px`);
        host.style.setProperty('--w', `${Math.round(w)}px`);
        host.style.setProperty('--h', `${Math.round(h)}px`);
    };
    const fitted = hosts.filter((h) => h.dataset.fit === 'title' || h.dataset.fit === 'detail');
    const refit = () => fitted.forEach(fitToTitle);
    refit();
    let refitRaf = 0;
    window.addEventListener('resize', () => {
        cancelAnimationFrame(refitRaf);
        refitRaf = requestAnimationFrame(refit);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
    // o card do "Como funciona" muda de altura a cada passo
    if ('ResizeObserver' in window) {
        const ro = new ResizeObserver(() => {
            cancelAnimationFrame(refitRaf);
            refitRaf = requestAnimationFrame(refit);
        });
        document.querySelectorAll('.how-detail').forEach((c) => ro.observe(c));
    }

    /* ---------- Laço de animação (só com cenas visíveis) ---------- */
    const stages = [];
    let raf = 0, last = 0;
    const loop = (now) => {
        raf = 0;
        const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
        last = now;
        let any = false;
        for (const st of stages) {
            if (!st.visible || st.lost) continue;
            any = true;
            try { st.frame(now / 1000, dt); } catch (_) { st.visible = false; }
        }
        if (any && !document.hidden) raf = requestAnimationFrame(loop);
        else last = 0;
    };
    function kick() { if (!raf) raf = requestAnimationFrame(loop); }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });

    const byHost = new WeakMap();
    const failed = new WeakSet();
    const start = (host) => {
        try {
            const st = new Stage(host, host.dataset.scene);
            byHost.set(host, st);
            stages.push(st);
            return st;
        } catch (_) {
            failed.add(host);
            host.classList.add('is-fallback');
            return null;
        }
    };

    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach((en) => {
                const host = en.target;
                let st = byHost.get(host);
                if (en.isIntersecting && !st && !failed.has(host)) st = start(host);
                if (!st) { if (failed.has(host)) io.unobserve(host); return; }
                st.visible = en.isIntersecting;
            });
            kick();
        }, { rootMargin: '160px 0px' });
        hosts.forEach((h) => io.observe(h));
    } else {
        hosts.forEach((h) => { const st = start(h); if (st) st.visible = true; });
        kick();
    }
})();
