// The form: a torus woven from fine strands. A torus is a flat grid rolled up twice,
// so F = 0 draws the torus and F = 1 the grid; in between it unrolls ring first, tube second.
const still = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t) => t * t * (3 - 2 * t);
{
  const vs = `
    precision highp float;
    attribute vec2 a; uniform float T, F, grow, cross; uniform vec2 rot, off, scale; varying vec4 c;
    const float PI = 3.1415926;
    void main(){
      float f1 = smoothstep(0., .62, F), f2 = smoothstep(.34, 1., F), wob = 1. - f1;
      float th = (a.y*2. - 1.)*PI, base = (a.x*2. - 1.)*PI, ph = base + (2.*th + T*.16)*wob;
      float r = mix(.47, 1., f2) + (.15*sin(2.*th + T*.27) + .05*sin(5.*th - T*.2))*wob;
      r *= mix(.25, 1., smoothstep(0., 1., grow));
      // bend k and q fall to zero as the ring and then the tube open out
      float k = max(1. - f1, .001), q = max(1. - f2, .001), at = k*th, ap = q*ph;
      vec3 out_ = vec3(sin(at), cos(at), 0.);
      vec3 mid = vec3(sin(at)/k, (cos(at) - 1.)/k + 1. - f2, .3*sin(2.*th + T*.33)*wob);
      float up = r*(cos(ap) - 1.)/q + r*(1. - f2), side = r*sin(ap)/q;
      up += f2*(.17*sin(th*1.7 + T*.45) + .13*sin(base*2.1 - T*.35 + th));
      vec3 p = mid + out_*up + vec3(0., 0., side);
      vec3 n = out_*cos(ap) + vec3(0., 0., sin(ap));
      float cx=cos(rot.x), sx=sin(rot.x), cy=cos(rot.y), sy=sin(rot.y);
      mat3 m = mat3(1.,0.,0., 0.,cx,sx, 0.,-sx,cx) * mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy);
      mat3 m0 = mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy) * mat3(1.,0.,0., 0.,cx,sx, 0.,-sx,cx);
      p = mix(m0*p, m*p, f2); n = normalize(mix(m0*n, m*n, f2) + 1e-5);
      p *= 1. + f2*.35;
      float w = 4.2 - p.z;
      float edge = pow(1. - abs(n.z), 2.4), depth = smoothstep(-1.7, 1.5, p.z);
      vec3 blue = vec3(.16,.34,1.), pearl = vec3(.82,.88,1.), coral = vec3(1.,.42,.29);
      float h = .5 + .5*sin(th + 1.2 + .9*sin(ph)*wob + T*.12*wob);
      vec3 col = h < .5 ? mix(blue, pearl, smoothstep(0.,.5,h)*.75) : mix(mix(blue,pearl,.75), coral, smoothstep(.55,.95,h));
      float drawn = smoothstep(0., .12, grow*1.12 - fract(a.y + a.x*.35));
      float pulse = .5*pow(max(0., cos(PI*(fract(a.y - T*.05 + a.x*3.) - .5))), 24.);
      float round_ = (.07 + (.75 + pulse)*edge)*mix(.12, .85, depth)*(1. - cross);
      float flat_ = (.3 + .6*pulse*(1. - cross))*smoothstep(-5., 1., p.z)*smoothstep(.5, 2.2, w)*mix(1., 1.5, cross);
      c = vec4(col, mix(round_, flat_, f2)*drawn);
      gl_Position = vec4(p.xy*scale*4.2 + off*w, 0., w);
    }`;
  const fs = 'precision mediump float; varying vec4 c; void main(){ gl_FragColor = vec4(c.rgb*c.a, 1.); }';
  const S = 280, N = 200, X = 60, M = 160;
  const data = new Float32Array((S * N + X * M) * 4);
  let i = 0;
  for (let s = 0; s < S; s++) for (let t = 0; t < N; t++) { data[i++] = s / S; data[i++] = t / N; data[i++] = s / S; data[i++] = (t + .999) / N; }
  for (let s = 0; s < X; s++) for (let t = 0; t < M; t++) { data[i++] = t / M; data[i++] = s / X; data[i++] = (t + .999) / M; data[i++] = s / X; }
  let mx = 0, my = 0;
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });

  const weave = (canvas, { wide, slim, start, open }) => {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
    if (!gl) return;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('Form not drawn', prog && gl.getProgramInfoLog(prog)); return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(['T', 'F', 'grow', 'cross', 'rot', 'off', 'scale'].map((n) => [n, gl.getUniformLocation(prog, n)]));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(7 / 255, 8 / 255, 12 / 255, 1);
    let x = 0, y = 0, F = open(), visible = false, frame = 0, born = 0, last = 0, spinX = 0, spinY = 0, vx = 0, vy = 0, grip = null;
    // Drag to turn the form; it keeps some momentum and then settles back.
    canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { grip = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); } });
    canvas.addEventListener('pointermove', (e) => { if (grip) { vy = (e.clientX - grip[0]) * .006; vx = (e.clientY - grip[1]) * .006; spinY += vy; spinX += vx; grip = [e.clientX, e.clientY]; } });
    for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { grip = null; });
    const mix = (a, b, t) => a + (b - a) * t;
    const draw = (ms) => {
      if (!born) born = last = ms;
      const dt = Math.min(1, (ms - last) / 1000); last = ms;
      const calm = still.matches, T = start + (calm ? 0 : ms / 1000);
      const g = calm ? 1 : Math.min(1, (ms - born) / 2000), grow = 1 - (1 - g) ** 3;
      const lag = 1 - Math.exp(-dt * 2.4); x += (mx - x) * lag; y += (my - y) * lag;
      F = calm ? 0 : F + (open() - F) * (1 - Math.exp(-dt * 9));
      if (!grip) { spinX = (spinX + vx) * .985; spinY = (spinY + vy) * .985; vx *= .93; vy *= .93; }
      const W = canvas.width, H = canvas.height, at = canvas.clientWidth <= 900 ? slim : wide, f = ease(F);
      const size = mix(Math.min(at[2] * W, at[3] * H), Math.max(.3 * W, .3 * H), f);
      gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(u.T, T); gl.uniform1f(u.F, F); gl.uniform1f(u.grow, grow);
      gl.uniform2f(u.rot, mix(-.95 + spinX, .36, f) + y * mix(.22, .05, f), mix(.42 + Math.sin(T * .1) * .22 + spinY, .32, f) + x * mix(.3, .1, f));
      gl.uniform2f(u.off, mix(at[0], 0, f), mix(at[1], -.6, f));
      gl.uniform2f(u.scale, size / W * 1.05, size / H * 1.05);
      gl.uniform1f(u.cross, 0); gl.drawArrays(gl.LINES, 0, S * N * 2);
      if (F > .3) { gl.uniform1f(u.cross, 1); gl.drawArrays(gl.LINES, S * N * 2, X * M * 2); }
    };
    const loop = (ms) => { draw(ms); frame = visible && !still.matches ? requestAnimationFrame(loop) : 0; };
    const wake = () => { if (!frame && visible) frame = requestAnimationFrame(loop); };
    new ResizeObserver(() => {
      const d = Math.min(devicePixelRatio || 1, 2);
      canvas.width = canvas.clientWidth * d; canvas.height = canvas.clientHeight * d; wake();
    }).observe(canvas);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(canvas);
    canvas.addEventListener('webglcontextlost', () => { visible = false; canvas.hidden = true; canvas.parentElement.classList.remove('live'); });
    canvas.parentElement.classList.add('live');
  };

  const hero = document.getElementById('top'), end = document.getElementById('contact'), nav = document.querySelector('.nav');
  const lines = [...hero.querySelectorAll('.turn p')];
  const progress = () => clamp(-hero.getBoundingClientRect().top / Math.max(1, hero.offsetHeight - innerHeight));
  const onScroll = () => {
    const p = progress();
    nav.classList.toggle('solid', hero.getBoundingClientRect().bottom < 80 || (still.matches && scrollY > 60));
    if (still.matches) return;
    hero.style.setProperty('--p', p.toFixed(4));
    lines.forEach((l, n) => { const t = ease(clamp((p - .4 - n * .2) / .16)); l.style.opacity = t; l.style.translate = `0 ${(1 - t) * 5}vh`; });
  };
  let queued = false;
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; onScroll(); }); } }, { passive: true });
  addEventListener('resize', onScroll); onScroll();
  // Each view: horizontal and vertical centre, then size limits as shares of width and height.
  weave(document.getElementById('form'), { wide: [.34, .05, .42, .64], slim: [.2, .04, .66, .33], start: 14, open: () => clamp((progress() - .04) / .56) });
  weave(document.getElementById('form2'), { wide: [.36, .3, .4, .56], slim: [.1, .42, .74, .36], start: 52, open: () => clamp(1.25 - (innerHeight - end.getBoundingClientRect().top) / Math.min(innerHeight, end.offsetHeight) * 1.25) });
}

// Navigation
{
  const burger = document.getElementById('burger'), menu = document.getElementById('menu');
  const set = (open) => { menu.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); burger.textContent = open ? 'Close' : 'Menu'; };
  burger.addEventListener('click', () => set(!menu.classList.contains('open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  const links = [...menu.querySelectorAll('a[href^="#"]')];
  const spy = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) for (const l of links) {
      const on = l.hash === '#' + e.target.id;
      l.classList.toggle('on', on);
      if (on) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
    }
  }, { rootMargin: '-45% 0px -50%' });
  for (const id of ['top', ...links.map((l) => l.hash.slice(1))]) spy.observe(document.getElementById(id));
}

// Illustrations, drawn from a fixed seed so they never change.
{
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const line = (pts) => 'M' + pts.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L');
  const svg = (body, w = 400, h = 260) => `<svg viewBox="0 0 ${w} ${h}" fill="none" aria-hidden="true">${body}</svg>`;
  const art = {
    field() {
      let s = '';
      const P = (u, v) => { const z = Math.sin(u * 3.1 + .6) * Math.cos(v * 2.6) * 46; return [200 + (u - v) * 118, 134 + (u + v) * 58 - z]; };
      for (let i = 0; i <= 22; i++) {
        const k = i / 11 - 1, a = [], b = [];
        for (let j = 0; j <= 50; j++) { const t = j / 25 - 1; a.push(P(k, t)); b.push(P(t, k)); }
        const c = i > 14 ? '#ff7a5c' : i > 8 ? '#dfe6ff' : '#5b82ff';
        s += `<path d="${line(a)}" stroke="${c}" stroke-opacity=".85"/><path d="${line(b)}" stroke="#8fb0ff" stroke-opacity=".34"/>`;
      }
      return svg(s);
    },
    eeg() {
      let s = '';
      for (let r = 0; r < 9; r++) {
        const y = 34 + r * 24, amp = 1 - Math.abs(r - 4) / 6, f1 = rnd() * 6, f2 = rnd() * 6, wave = (late) => {
          const p = [];
          for (let x = 0; x <= 400; x += 3) p.push([x, y + 3 * Math.sin(x / 9 + f1) + 2.4 * Math.sin(x / 5.3 + f2) + 40 * amp * Math.exp(-(((x - 205 - late) / 26) ** 2)) - 17 * amp * Math.exp(-(((x - 140 - late) / 17) ** 2))]);
          return line(p);
        };
        s += `<path d="${wave(32)}" stroke="#ff7a5c" stroke-opacity=".75" stroke-width="1.5"/><path d="${wave(0)}" stroke="#a9c0ff" stroke-width="1.5"/>`;
      }
      return svg(s);
    },
    cluster() {
      let s = '';
      for (const [cx, cy, n, sp, c] of [[108, 92, 62, 34, '#5b82ff'], [282, 82, 52, 30, '#ff7a5c'], [214, 186, 70, 36, '#e6ebff']])
        for (let i = 0; i < n; i++) {
          const a = rnd() * 6.283, d = sp * Math.sqrt(-1.1 * Math.log(1 - rnd() * .96));
          const x = cx + Math.cos(a) * d * 1.25, y = cy + Math.sin(a) * d * .86;
          s += `<path d="M${cx} ${cy}L${x.toFixed(1)} ${y.toFixed(1)}" stroke="${c}" stroke-opacity=".17"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.6 + rnd() * 2.6).toFixed(1)}" fill="${c}"/>`;
        }
      return svg(s);
    },
    attn() {
      let s = '';
      for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
        const w = Math.exp(-(((i - j + 1.6 * Math.sin(j)) / 1.7) ** 2)) * (.65 + rnd() * .35);
        if (w > .05) { const x = 38 + i * 40.5, z = 38 + j * 40.5; s += `<path d="M${x} 44C${x} 130 ${z} 130 ${z} 216" stroke="${w > .6 ? '#ff7a5c' : '#8fb0ff'}" stroke-opacity="${(w * .95).toFixed(2)}" stroke-width="${(.6 + w * 3).toFixed(1)}"/>`; }
      }
      for (let i = 0; i < 9; i++) s += `<circle cx="${38 + i * 40.5}" cy="40" r="8" fill="#e6ebff"/><circle cx="${38 + i * 40.5}" cy="220" r="8" fill="#5b82ff"/>`;
      return svg(s);
    },
    stems() {
      let s = '';
      [['drums', '#ff7a5c'], ['bass', '#5b82ff'], ['other', '#a9c0ff'], ['vocals', '#ffffff']].forEach(([name, c], r) => {
        const y = 26 + r * 50;
        s += `<text x="0" y="${y + 5}" fill="#a3a7b5" font-size="14">${name}</text>`;
        for (let i = 0; i < 84; i++) {
          const env = r === 0 ? Math.exp(-(i % 10) / 2.4) : r === 1 ? .45 + .4 * Math.sin(i / 4) ** 2 : r === 2 ? .3 + .35 * Math.sin(i / 11) ** 2 : Math.max(0, Math.sin(i / 8.5)) ** .7;
          const h = 3 + 36 * env * (.5 + rnd() * .5);
          s += `<rect x="${62 + i * 5.2}" y="${(y - h / 2).toFixed(1)}" width="3" height="${h.toFixed(1)}" fill="${c}"/>`;
        }
      });
      return svg(s, 500, 204);
    },
  };
  for (const el of document.querySelectorAll('[data-art]')) el.innerHTML = art[el.dataset.art]();
  for (const el of document.querySelectorAll('[data-v]')) {
    seed = Number(el.dataset.v) * 7919;
    el.innerHTML = Array.from({ length: 20 }, () => `<i style="height:${Math.round(18 + rnd() * 82)}%"></i>`).join('');
  }
}

// Copy buttons
{
  const bib = {
    nif: `@article{sadeghi2026nif,
  title   = {Neural Isomorphic Fields: A Transformer-based Algebraic Numerical Embedding},
  author  = {Sadeghi, Hamidreza and Momtazi, Saeedeh and Safabakhsh, Reza},
  journal = {arXiv preprint arXiv:2601.12095},
  year    = {2026}
}`,
    eeg: `@article{momenian2024prediction,
  title   = {Language prediction in monolingual and bilingual speakers: an {EEG} study},
  author  = {Momenian, Mohammad and Vaghefi, Mahsa and Sadeghi, Hamidreza and Momtazi, Saeedeh and Meyer, Lars},
  journal = {Scientific Reports},
  volume  = {14},
  number  = {1},
  pages   = {6818},
  year    = {2024},
  doi     = {10.1038/s41598-024-57426-y}
}`,
    bank: `@article{barkhordar2021clustering,
  title   = {Clustering of Bank Customers using {LSTM}-based encoder-decoder and Dynamic Time Warping},
  author  = {Barkhordar, Ehsan and Shirali-Shahreza, Mohammad Hassan and Sadeghi, Hamid Reza},
  journal = {arXiv preprint arXiv:2110.11769},
  year    = {2021}
}`,
    intent: `@inproceedings{sadeghi2020intent,
  title     = {A Method for Improving Unsupervised Intent Detection using {Bi-LSTM} {CNN} Cross Attention Mechanism},
  author    = {Sadeghi, Hamid Reza and Shiry Ghidary, Saeed and Bakhtiari Bastaki, Benhur},
  booktitle = {2020 The 4th International Conference on Advances in Artificial Intelligence},
  pages     = {41--46},
  publisher = {ACM},
  year      = {2020},
  doi       = {10.1145/3441417.3441421}
}`,
  };
  for (const btn of document.querySelectorAll('[data-copy],[data-bib]')) {
    const label = btn.textContent;
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy || bib[btn.dataset.bib];
      try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; }
      catch { prompt('Copy this text', text); }
      setTimeout(() => { btn.textContent = label; }, 1800);
    });
  }
}

// Exact match with the operators off and on (results/csv/llm_causal.csv in the paper's repository).
document.getElementById('gain').innerHTML = [
  ['Addition, 14–20 digits', 18, 98.67],
  ['Subtraction, 14–20 digits', 15, 97.67],
  ['Multiplication, factors of 7–8 digits', 43.5, 100],
  ['Word problems, numbers of 14–20 digits', 12, 39.67],
  ['GSM-Ranges, levels 4–6', 42.67, 43.5],
].map(([name, off, on]) => `<div class="row"><div class="lab">${name}</div><div class="tr" style="--a:${off}%;--b:${on}%"><span class="bar"></span><span class="off">${off.toFixed(1)}</span><span class="on">${on.toFixed(1)}</span></div></div>`).join('');

// Worked examples for the diagram
{
  const examples = [['3141.59', '271.8', '853884.162'], ['987654', '321', '317036934'], ['-45.6', '7.25', '-330.6'], ['12.5', '0.08', '1']];
  const sq = document.getElementById('sq');
  let at = 0;
  document.getElementById('next').addEventListener('click', () => {
    at = (at + 1) % examples.length;
    ['qa', 'qb', 'qr'].forEach((id, i) => { document.getElementById(id).textContent = examples[at][i]; });
    sq.querySelectorAll('.v i').forEach((bar, i) => { bar.style.height = 18 + ((i * 37 + at * 53 + i * i * at * 11) % 83) + '%'; });
    sq.classList.remove('run'); void sq.offsetWidth; sq.classList.add('run');
  });
}
