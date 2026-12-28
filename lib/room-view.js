/* 3D view, 360° photo and video of a room (owner, 28 Dec 2026). The viewer, used by ProMan and by the QR page r/.
   PMView.show({ title, items, get(item) -> Promise<string>, t(key) }): item.t = 'v' video, 'p' 360° / panorama photo, 'l' link to a 3D tour.
   get() gives the data (data:… for a video or photo, the address for a link). Nothing here decides who may see it: the cloud rules do. */
(function (root) {
 const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
 const safe = u => { try { const x = new URL(String(u).trim()); return x.protocol === 'https:' && !x.username && x.hostname.includes('.') ? x : null; } catch (e) { return null; } };
 function embed(u) {   // tours that may be shown inside the page; any other link opens in its own page
  const x = safe(u); if (!x) return ''; const h = x.hostname.replace(/^(www|m)\./, '');
  let id = h === 'youtu.be' ? x.pathname.slice(1) : h === 'youtube.com' ? x.searchParams.get('v') || (x.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/) || [])[1] : ''; id = String(id || '').split('/')[0];
  if (/^[\w-]{6,20}$/.test(id)) return 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0&playsinline=1';
  if (h === 'my.matterport.com' && /^[\w-]+$/.test(x.searchParams.get('m') || '')) return 'https://my.matterport.com/show/?m=' + x.searchParams.get('m');
  if (h === 'kuula.co' && x.pathname.startsWith('/share/')) return x.href;
  return '';
 }
 const blob = d => { const i = d.indexOf(','), b = atob(d.slice(i + 1)), a = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) a[k] = b.charCodeAt(k); return new Blob([a], { type: (d.slice(5, i).split(';')[0]) || 'video/mp4' }); };
 const img = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
 /* a photo wrapped around the viewer: drag to look around, two fingers or the wheel to come closer. full = goes all the way round */
 function pano(box, im, full) {
  const c = document.createElement('canvas'); c.tabIndex = 0; c.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;cursor:grab;outline-offset:-3px'; box.appendChild(c);
  const g = c.getContext('webgl', { preserveDrawingBuffer: true }); if (!g) { c.remove(); im.style.cssText = 'height:100%;max-width:none;display:block'; const w = document.createElement('div'); w.style.cssText = 'height:100%;overflow-x:auto'; w.appendChild(im); box.appendChild(w); return () => { }; }
  const asp = im.width / im.height, P = Math.PI, hf = full ? 2 * P : Math.min(1.9 * P, Math.max(P / 3, asp * P * .31)), vf = Math.min(P, hf / asp);
  const max = g.getParameter(g.MAX_TEXTURE_SIZE); let src = im; if (Math.max(im.width, im.height) > max) { const k = max / Math.max(im.width, im.height); src = document.createElement('canvas'); src.width = Math.floor(im.width * k); src.height = Math.floor(im.height * k); src.getContext('2d').drawImage(im, 0, 0, src.width, src.height); }
  const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); return x; }, pr = g.createProgram();
  g.attachShader(pr, sh(g.VERTEX_SHADER, 'attribute vec2 p;varying vec2 q;void main(){q=p;gl_Position=vec4(p,0.,1.);}'));
  g.attachShader(pr, sh(g.FRAGMENT_SHADER, 'precision highp float;varying vec2 q;uniform sampler2D t;uniform vec4 v;uniform vec2 f;void main(){vec3 d=normalize(vec3(q.x*v.z*v.w,q.y*v.z,-1.));float c=cos(v.y),s=sin(v.y);d=vec3(d.x,c*d.y-s*d.z,s*d.y+c*d.z);float lo=atan(d.x,-d.z)+v.x,la=asin(clamp(d.y,-1.,1.));lo=mod(lo+3.14159265,6.2831853)-3.14159265;vec2 u=vec2(lo/f.x+.5,.5-la/f.y);gl_FragColor=(u.x<0.||u.x>1.||u.y<0.||u.y>1.)?vec4(.09,.12,.1,1.):texture2D(t,u);}'));
  g.linkProgram(pr); g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, 'p'); const l = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
  g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, src); for (const [a, b] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, a, b);
  let yaw = 0, pit = 0, fov = Math.min(1.25, vf * .98), raf = 0; const uV = g.getUniformLocation(pr, 'v'), uF = g.getUniformLocation(pr, 'f');
  const draw = () => { raf = 0; const r = Math.min(2, devicePixelRatio || 1), w = Math.max(2, c.clientWidth * r | 0), h = Math.max(2, c.clientHeight * r | 0); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const A = w / h, hv = Math.atan(Math.tan(fov / 2) * A);
   if (!full) { const m = Math.max(0, hf / 2 - hv); yaw = Math.max(-m, Math.min(m, yaw)); } const n = Math.max(0, vf / 2 - fov / 2); pit = Math.max(-n, Math.min(n, pit));
   g.viewport(0, 0, w, h); g.uniform4f(uV, yaw, pit, Math.tan(fov / 2), A); g.uniform2f(uF, hf, vf); g.drawArrays(g.TRIANGLES, 0, 3); }, go = () => { raf = raf || requestAnimationFrame(draw); };
  const M = new Map(); let gap = 0; const zoom = k => { fov = Math.max(.35, Math.min(Math.min(1.7, vf), fov * k)); go(); };
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); M.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; auto = false; });
  c.addEventListener('pointermove', e => { const p = M.get(e.pointerId); if (!p) return; const s = fov / c.clientHeight; if (M.size === 1) { yaw -= (e.clientX - p[0]) * s; pit += (e.clientY - p[1]) * s; } M.set(e.pointerId, [e.clientX, e.clientY]); if (M.size === 2) { const [a, b] = [...M.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / d); gap = d; } go(); });
  for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => { M.delete(e.pointerId); gap = 0; });
  c.addEventListener('wheel', e => { e.preventDefault(); auto = false; zoom(e.deltaY > 0 ? 1.08 : .93); }, { passive: false });
  c.addEventListener('keydown', e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (k) { e.preventDefault(); auto = false; yaw += k[0]; pit += k[1]; go(); } else if (e.key === '+') zoom(.9); else if (e.key === '-') zoom(1.1); });
  // it turns slowly until touched, so that people see it can be moved
  let auto = !matchMedia('(prefers-reduced-motion:reduce)').matches, dir = 1; const iv = setInterval(() => { if (!auto || !c.isConnected) return; const b = yaw; yaw += dir * .004; draw(); if (!full && yaw === b) dir = -dir; }, 33);
  const ro = new ResizeObserver(go); ro.observe(c); draw(); return () => { clearInterval(iv); ro.disconnect(); const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); };
 }
 const IC = { v: '🎥', p: '🌐', l: '🧊' };
 let off = null, el = null, url = '';
 function close() { if (off) off(); off = null; if (url) URL.revokeObjectURL(url); url = ''; if (el) el.remove(); el = null; document.removeEventListener('keydown', esck); }
 const esck = e => { if (e.key === 'Escape') close(); };
 function show(o) {
  close(); el = document.createElement('div'); el.id = 'pmv'; el.className = 'notranslate'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', o.title || ''); document.body.appendChild(el); document.addEventListener('keydown', esck);
  const t = o.t || (k => k); let cur = 0;
  el.innerHTML = `<div class="h"><b>${esc(o.title)}<small></small></b><button type="button" data-x="1" aria-label="${esc(t('close'))}">✕</button></div><div class="s"></div><div class="n"></div>${o.items.length > 1 ? `<div class="tb">${o.items.map((x, i) => `<button type="button" data-i="${i}">${IC[x.t] || ''} ${esc(x.n || t(x.t))}</button>`).join('')}</div>` : ''}`;
  const S = el.querySelector('.s'), N = el.querySelector('.n'), D = el.querySelector('.h small'), day = x => x.at ? t('upd') + ' ' + new Date(x.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';   // when this view was made or changed (owner, 28 Dec 2026)
  async function open(i) {
   cur = i; const x = o.items[i], me = el; if (off) off(); off = null; if (url) URL.revokeObjectURL(url); url = ''; el.querySelectorAll('[data-i]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === i)); S.innerHTML = `<p role="status">${esc(t('load'))}</p>`; N.textContent = ''; D.textContent = day(x);
   try {
    const d = await o.get(x); if (el !== me || cur !== i) return; S.innerHTML = '';
    if (x.t === 'l') { const u = safe(d), em = embed(d); if (!u) throw 0; if (em) { const f = document.createElement('iframe'); f.src = em; f.allow = 'fullscreen; xr-spatial-tracking; gyroscope; accelerometer; autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = o.title || '3D'; S.appendChild(f); }
     N.innerHTML = `<a href="${esc(u.href)}" target="_blank" rel="noopener">${esc(t('open'))} ↗</a>`; if (!em) S.innerHTML = `<p style="font-size:64px;margin:0">🧊</p>`; return; }
    if (!/^data:(image|video)\//.test(d)) throw 0;
    if (x.t === 'v') { url = URL.createObjectURL(blob(d)); const v = document.createElement('video'); v.controls = true; v.playsInline = true; v.autoplay = true; v.muted = false; v.src = url; v.setAttribute('controlsList', 'nodownload'); S.appendChild(v); v.play().catch(() => { }); return; }
    const im = await img(d); if (el !== me || cur !== i) return; off = pano(S, im, !!x.full); N.textContent = t('drag');
   } catch (e) { console.log('view', e); if (el === me) S.innerHTML = `<p role="alert">${esc(t('noview'))}</p>`; }
  }
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) close(); else if (b.dataset.i) open(+b.dataset.i); }); open(0); el.querySelector('[data-x]').focus();
 }
 const css = document.createElement('style'); css.textContent = `#pmv{position:fixed;inset:0;z-index:99990;background:#101512;color:#fff;display:flex;flex-direction:column;font:16px/1.35 system-ui,"Noto Sans Malayalam",sans-serif;padding:env(safe-area-inset-top,0) 0 env(safe-area-inset-bottom,0)}#pmv .h{display:flex;align-items:center;gap:10px;padding:10px 12px}#pmv .h b{flex:1;font-size:18px;overflow-wrap:anywhere}#pmv .h small{display:block;font-weight:400;font-size:14px;color:#cfd8d2}#pmv button{font:inherit;cursor:pointer;border:0;border-radius:12px;background:#ffffff22;color:#fff;min-height:44px;padding:8px 14px}#pmv .h button{width:46px;padding:0;font-size:18px}#pmv .s{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden}#pmv video,#pmv iframe{width:100%;height:100%;border:0;background:#000}#pmv .n{text-align:center;padding:8px 12px;color:#cfd8d2;font-size:15px}#pmv .n:empty{display:none}#pmv .n a{color:#fff;font-weight:700;display:inline-block;padding:10px 16px;border:1.5px solid #fff;border-radius:12px;text-decoration:none}#pmv .tb{display:flex;gap:8px;overflow-x:auto;padding:10px 12px}#pmv .tb button{white-space:nowrap;flex:none}#pmv .tb [aria-pressed=true]{background:#fff;color:#12542a;font-weight:700}#pmv :focus-visible{outline:3px solid #f5b301;outline-offset:2px}`; document.head.appendChild(css);
 root.PMView = { show, close, safe, embed, IC };
})(window);
