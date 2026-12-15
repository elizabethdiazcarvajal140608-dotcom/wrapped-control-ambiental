/* ==========================================================
   Retrospectiva 2026 · Control Ambiental — lógica
   No contiene textos ni cifras: todo viene de data/config.js.
   Personalización (en este orden):
     ?id=ana-perez     → busca a la persona en data/empleados.js
     ?nombre=Ana%20Pérez → usa el nombre tal cual (sin lista)
     (sin parámetros)  → pantalla con campo para escribir el nombre
   ========================================================== */
(() => {
  'use strict';

  /* ---------- Utilidades ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const REDUCIDO = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TOTAL = 7;

  const estado = { cfg: null, emp: null, i: -1, timers: [], rafs: [], activo: false };

  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');   // 19069 → 19.069
  const leer = (obj, ruta) => ruta.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
  const limpiarNombre = s => String(s || '').replace(/[\u0000-\u001f<>`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const tituloNombre = s => (s === s.toLowerCase() || s === s.toUpperCase())
    ? s.toLowerCase().replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase())
    : s;
  const interpolar = t => String(t).replace(/\{nombre\}/g, estado.emp ? estado.emp.nombre : '')
    .replace(/\{bono\}/g, estado.emp ? '$' + fmt(estado.emp.bono) : '');

  const despues = (fn, ms) => { const t = setTimeout(fn, ms); estado.timers.push(t); return t; };
  const limpiarTemporizadores = () => {
    estado.timers.forEach(clearTimeout); estado.timers = [];
    estado.rafs.forEach(cancelAnimationFrame); estado.rafs = [];
  };
  const suave = t => 1 - Math.pow(1 - t, 3);
  function animarNumero(desde, hasta, ms, alCambiar, easing = suave) {
    if (REDUCIDO) { alCambiar(hasta); return; }
    const t0 = performance.now();
    const paso = ahora => {
      const p = Math.min(1, (ahora - t0) / ms);
      alCambiar(desde + (hasta - desde) * easing(p));
      if (p < 1) estado.rafs.push(requestAnimationFrame(paso));
    };
    estado.rafs.push(requestAnimationFrame(paso));
  }
  const semilla = a => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const NS = 'http://www.w3.org/2000/svg';

  /* ---------- Textos e imágenes desde config.js ---------- */
  function enlazarTextos() {
    $$('[data-txt]').forEach(el => {
      const v = leer(estado.cfg, el.dataset.txt);
      if (v != null) el.textContent = interpolar(v);
    });
    $$('[data-ph]').forEach(el => { el.placeholder = leer(estado.cfg, el.dataset.ph) || ''; });
    $$('[data-nombre]').forEach(el => {
      const n = estado.emp ? estado.emp.nombre : '';
      el.textContent = n; el.dataset.len = n.length > 22 ? 'xl' : n.length > 14 ? 'l' : 's';
    });
    $$('[data-img]').forEach(img => {
      const src = leer(estado.cfg, img.dataset.img);
      img.alt = leer(estado.cfg, img.dataset.alt) || '';
      const marcador = () => {
        if (img.dataset.hecho) return; img.dataset.hecho = '1';
        const d = document.createElement('div'); d.className = 'marcador-foto';
        d.textContent = leer(estado.cfg, img.dataset.marcador) || 'FOTO PENDIENTE';
        img.replaceWith(d);
      };
      img.onerror = marcador;
      if (!src) marcador(); else img.src = src;
    });
  }

  /* ---------- Piezas dibujadas ---------- */
  const ICONOS = {
    brote: `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="60" fill="#fff"/><path d="M0 90 Q60 64 120 90 L120 120 L0 120Z" fill="#383838"/><path d="M0 104 Q60 84 120 104 L120 120 L0 120Z" fill="#fff" opacity=".22"/><path d="M60 82 V46" stroke="#03A61C" stroke-width="6" stroke-linecap="round"/><path d="M60 58 C42 58 33 47 33 33 C50 33 60 42 60 58Z" fill="#03A61C"/><path d="M60 50 C78 50 87 39 87 25 C70 25 60 34 60 50Z" fill="#0762D9"/></svg>`,
    gota: `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="60" fill="#fff"/><path d="M60 22 C78 46 88 60 88 74 a28 28 0 0 1 -56 0 C32 60 42 46 60 22Z" fill="#0762D9"/><path d="M46 76 a14 14 0 0 0 14 14" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/></svg>`,
    capas: `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="60" fill="#fff"/><path d="M60 26 L96 44 L60 62 L24 44Z" fill="#03A61C"/><path d="M24 58 L60 76 L96 58" stroke="#0762D9" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" fill="none"/><path d="M24 74 L60 92 L96 74" stroke="#383838" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" fill="none"/></svg>`
  };
  const SILUETA = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="24" r="11" fill="#0669BF"/><path d="M10 58 C10 42 20 36 32 36 S54 42 54 58Z" fill="#0669BF"/></svg>`;

  function renderProductos() {
    const c = estado.cfg.pantallas.producto;
    const cont = $('#productos'); cont.innerHTML = '';
    c.lista.forEach((p, k) => {
      const art = document.createElement('article');
      art.className = 'producto a' + (k === 0 ? ' principal' : '');
      art.style.setProperty('--i', 1 + k);
      const pieza = document.createElement('div'); pieza.className = 'pieza';
      if (p.imagen) { const im = document.createElement('img'); im.src = p.imagen; im.alt = p.nombre; im.onerror = () => { pieza.innerHTML = ICONOS[p.icono] || ICONOS.brote; }; pieza.appendChild(im); }
      else pieza.innerHTML = ICONOS[p.icono] || ICONOS.brote;
      art.appendChild(pieza);
      if (p.insignia) { const s = document.createElement('span'); s.className = 'insignia'; s.textContent = p.insignia; art.appendChild(s); }
      const h = document.createElement('h2'); h.textContent = p.nombre; art.appendChild(h);
      const e = document.createElement('p'); e.className = 'explica'; e.textContent = p.explicacion; art.appendChild(e);
      cont.appendChild(art);
    });
  }

  function renderTestimonios() {
    const c = estado.cfg.pantallas.campo;
    const lista = (c.testimonios || []).filter(t => t.activo !== false);
    const car = $('#carrusel'); car.innerHTML = '';
    lista.forEach(t => {
      const card = document.createElement('article'); card.className = 'tarjeta';
      const cab = document.createElement('div'); cab.className = 'tarjeta-cab';
      const foto = document.createElement('div'); foto.className = 'foto';
      const sinFoto = () => { foto.classList.add('sin-foto'); foto.innerHTML = SILUETA + '<span class="foto-marca">FOTO</span>'; };
      if (t.foto) { const im = document.createElement('img'); im.alt = 'Foto de ' + t.nombre; im.onerror = sinFoto; im.src = t.foto; foto.appendChild(im); } else sinFoto();
      const quien = document.createElement('div');
      const h = document.createElement('h3'); h.textContent = t.nombre;
      const d = document.createElement('p'); d.className = 'detalle'; d.textContent = t.detalle || '';
      quien.append(h, d); cab.append(foto, quien);
      const q = document.createElement('blockquote'); q.textContent = '«' + t.cita + '»';
      card.append(cab, q); car.appendChild(card);
    });
    const pts = $('#carPuntos'); pts.innerHTML = '';
    if (lista.length > 1) lista.forEach((_, k) => pts.appendChild(document.createElement('i')));
    marcarPunto(0);
    const fotos = $('#fotosCultivo'); fotos.innerHTML = '';
    (c.fotos || []).forEach(f => {
      const im = document.createElement('img'); im.alt = f.alt || ''; im.loading = 'lazy';
      im.onerror = () => im.remove(); im.src = f.src; fotos.appendChild(im);
    });
    // 100 puntos: uno por agricultor
    const grid = $('#puntos'); grid.innerHTML = '';
    for (let k = 0; k < 100; k++) grid.appendChild(document.createElement('i'));
  }
  function marcarPunto(k) { $$('#carPuntos i').forEach((p, n) => p.classList.toggle('on', n === k)); }

  function renderBosque() {
    const svg = $('#bosque'); svg.innerHTML = '';
    const r = semilla(2026), filas = [
      { n: 12, y: 128, s: .55, o: .5 }, { n: 13, y: 156, s: .75, o: .6 }, { n: 14, y: 186, s: .98, o: .75 },
      { n: 13, y: 216, s: 1.28, o: .88 }, { n: 11, y: 246, s: 1.6, o: 1 }, { n: 8, y: 270, s: 1.9, o: 1 }
    ];
    const suelo = document.createElementNS(NS, 'path');
    suelo.setAttribute('class', 'suelo'); suelo.setAttribute('d', 'M0 262 C80 250 150 266 220 256 S350 250 400 258 L400 280 L0 280Z');
    svg.appendChild(suelo);
    filas.forEach(f => {
      for (let k = 0; k < f.n; k++) {
        const x = 12 + (376 / f.n) * k + r() * (376 / f.n) * .7;
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('transform', `translate(${x.toFixed(1)} ${f.y}) scale(${(f.s * (.85 + r() * .35)).toFixed(2)})`);
        const a = document.createElementNS(NS, 'g');
        a.setAttribute('class', 'arbol');
        a.style.setProperty('--d', ((x / 400) * 2.2 + (f.y / 268) * .6 + r() * .5).toFixed(2) + 's');
        a.style.opacity = '';
        const pino = r() > .55;
        a.innerHTML = pino
          ? `<rect class="tronco" x="-2" y="-12" width="4" height="12" rx="1"/><path class="copa" opacity="${f.o}" d="M0 -52 L13 -30 L5 -30 L16 -12 L-16 -12 L-5 -30 L-13 -30Z"/>`
          : `<rect class="tronco" x="-2.5" y="-16" width="5" height="16" rx="1"/><circle class="copa" opacity="${f.o}" cx="0" cy="-30" r="15"/><circle class="copa" opacity="${f.o}" cx="-9" cy="-22" r="9"/><circle class="copa" opacity="${f.o}" cx="9" cy="-23" r="10"/>`;
        g.appendChild(a); svg.appendChild(g);
      }
    });
  }

  // Luces navideñas (pantalla 7): cable con bombillos rojos, verdes y blancos que parpadean
  function renderLuces() {
    const c = $('#luces'); c.innerHTML = '';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 400 56'); svg.setAttribute('aria-hidden', 'true');
    const cable = document.createElementNS(NS, 'path');
    cable.setAttribute('d', 'M-10 6 Q50 32 100 10 T200 10 T300 10 T410 8');
    cable.setAttribute('class', 'cable'); svg.appendChild(cable);
    const colores = ['#E8202F', '#FFFFFF', '#2FCB4F'], n = 17, L = cable.getTotalLength();
    for (let k = 0; k < n; k++) {
      const p = cable.getPointAtLength(L * (k + .5) / n), col = colores[k % 3];
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      g.setAttribute('class', 'bombillo f' + (k % 3));
      g.style.setProperty('--c', col);
      g.innerHTML = '<circle class="halo" cy="15" r="12"/><rect class="casquillo" x="-2.6" y="0" width="5.2" height="6" rx="1"/><ellipse class="vidrio" cy="14" rx="5.2" ry="8"/>';
      svg.appendChild(g);
    }
    c.appendChild(svg);
  }
  function renderCopos() {
    const c = $('#copos'); c.innerHTML = ''; const r = semilla(11);
    for (let k = 0; k < 26; k++) {
      const i = document.createElement('i'), s = 3 + r() * 5;
      i.style.cssText = `left:${(r() * 100).toFixed(1)}%;width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;animation-duration:${(6 + r() * 7).toFixed(1)}s;animation-delay:${(-r() * 12).toFixed(1)}s`;
      c.appendChild(i);
    }
  }

  function renderHojas() {
    const c = $('#hojas'); c.innerHTML = ''; const r = semilla(7);
    for (let k = 0; k < 16; k++) {
      const i = document.createElement('i'), s = 10 + r() * 22;
      i.style.cssText = `left:${(r() * 100).toFixed(1)}%;width:${s.toFixed(0)}px;height:${s.toFixed(0)}px;animation-duration:${(7 + r() * 8).toFixed(1)}s;animation-delay:${(-r() * 12).toFixed(1)}s`;
      c.appendChild(i);
    }
  }

  /* ---------- Navegación ---------- */
  const pantallas = () => $$('.pantalla').filter(p => p.id.startsWith('p'));
  function construirSegmentos() {
    const ol = $('#segmentos'); ol.innerHTML = '';
    for (let k = 0; k < TOTAL; k++) ol.appendChild(document.createElement('li'));
  }

  function ir(n) {
    if (!estado.activo) return;
    n = Math.max(0, Math.min(TOTAL - 1, n));
    if (n === estado.i) return;
    const ps = pantallas();
    if (estado.i >= 0) salir(estado.i);
    estado.i = n;
    ps.forEach((p, k) => p.classList.toggle('activa', k === n));
    const esc = $('#escenario');
    esc.dataset.pantalla = String(n);
    esc.dataset.tema = ps[n].dataset.tema;
    esc.classList.toggle('con-pista', n > 0 && n < TOTAL - 1);
    $$('#segmentos li').forEach((li, k) => { li.classList.toggle('hecho', k < n); li.classList.toggle('actual', k === n); });
    $('#flechaAtras').disabled = n === 0;
    $('#flechaSig').disabled = n === TOTAL - 1;
    $('#anuncio').textContent = ps[n].getAttribute('aria-label') || '';
    entrar(n);
  }
  const siguiente = () => { const h = ENTRADAS[estado.i]; if (h && h.saltar && h.saltar()) return; ir(estado.i + 1); };
  const anterior = () => ir(estado.i - 1);

  /* ---------- Guiones de cada pantalla ---------- */
  const ENTRADAS = {}, SALIDAS = {};
  function entrar(n) { limpiarTemporizadores(); const f = ENTRADAS[n]; if (f) f(pantallas()[n]); }
  function salir(n) { limpiarTemporizadores(); const f = SALIDAS[n]; if (f) f(pantallas()[n]); }

  // 2 · Cuenta regresiva → toneladas → bosque
  ENTRADAS[1] = s => {
    const c = estado.cfg.pantallas.impacto;
    const cuenta = $('#cuenta'), nT = $('#numT'), nA = $('#numA'), bosque = $('#bosque');
    s.classList.remove('fase-b-on', 'num-on'); bosque.classList.remove('crece');
    nT.textContent = '0'; nA.textContent = '0';
    let faseB = false;
    const irFaseB = () => {
      if (faseB) return; faseB = true;
      s.classList.add('num-on', 'fase-b-on');
      $('#escenario').dataset.tema = 'gris';
      nT.textContent = fmt(c.toneladas);
      void bosque.getBoundingClientRect();
      bosque.classList.add('crece');
      animarNumero(0, c.arboles, 3400, v => { nA.textContent = fmt(v); }, t => t);
    };
    const mostrarToneladas = () => {
      s.classList.add('num-on');
      animarNumero(0, c.toneladas, 2400, v => { nT.textContent = fmt(v); });
      despues(irFaseB, (REDUCIDO ? 600 : 2400 + 1900));
    };
    if (REDUCIDO) { mostrarToneladas(); }
    else {
      let k = 3;
      const tic = () => {
        cuenta.textContent = k; cuenta.classList.remove('pop'); void cuenta.offsetWidth; cuenta.classList.add('pop');
        if (k > 1) { k--; despues(tic, 750); } else despues(mostrarToneladas, 800);
      };
      despues(tic, 500);
    }
    ENTRADAS[1].saltar = () => { if (faseB) return false; limpiarTemporizadores(); irFaseB(); return true; };
  };
  ENTRADAS[1].saltar = () => false;
  SALIDAS[1] = s => { s.classList.remove('fase-b-on', 'num-on'); $('#bosque').classList.remove('crece'); };

  // 4 · Agricultores y testimonios
  ENTRADAS[3] = () => {
    const c = estado.cfg.pantallas.campo, num = $('#numAgr'), puntos = $$('#puntos i'), car = $('#carrusel');
    num.textContent = '0'; puntos.forEach(p => p.classList.remove('on')); car.scrollLeft = 0; marcarPunto(0);
    animarNumero(0, c.agricultores, 1700, v => {
      num.textContent = fmt(v);
      const n = Math.round(v / c.agricultores * 100);
      puntos.forEach((p, k) => p.classList.toggle('on', k < n));
    });
    const tarjetas = $$('.tarjeta', car);
    if (tarjetas.length > 1 && !REDUCIDO) {
      let k = 0, pausa = false;
      car.addEventListener('pointerdown', () => { pausa = true; }, { once: true });
      const rotar = () => {
        if (!pausa) { k = (k + 1) % tarjetas.length; car.scrollTo({ left: tarjetas[k].offsetLeft - tarjetas[0].offsetLeft, behavior: 'smooth' }); }
        if (!pausa) despues(rotar, 4800);
      };
      despues(rotar, 4800);
    }
  };

  // 7 · Bono sorpresa
  function abrirSobre() {
    const p = $('#p7'), sobre = $('#sobre');
    if (sobre.classList.contains('abierto')) return;
    const bono = estado.emp.bono, monto = $('#montoBono');
    monto.textContent = '$' + fmt(bono);          // se muestra completo, resaltado en dorado (sin conteo)
    sobre.classList.add('abierto');
    despues(() => sobre.classList.add('sube'), REDUCIDO ? 0 : 1250);
    despues(() => {
      lanzarConfeti();
      $('#ticket').setAttribute('aria-label', 'Bono de $' + fmt(bono) + ' ' + estado.cfg.pantallas.bono.moneda);
    }, REDUCIDO ? 0 : 1900);
    despues(() => { p.classList.add('revelado'); $('#mensajeFinal').textContent = interpolar(estado.cfg.pantallas.bono.mensaje); }, REDUCIDO ? 0 : 3900);
  }
  function lanzarConfeti() {
    if (REDUCIDO) return;
    const c = $('#confeti'); c.innerHTML = ''; const r = semilla(Date.now() % 9999);
    const colores = ['#E3B341', '#F7D774', '#E8202F', '#2FCB4F', '#FFFFFF', '#E8202F'];
    for (let k = 0; k < 90; k++) {
      const i = document.createElement('i');
      i.style.cssText = `left:${(r() * 100).toFixed(1)}%;background:${colores[k % colores.length]};animation-duration:${(2.2 + r() * 2).toFixed(2)}s;animation-delay:${(r() * .5).toFixed(2)}s;--dx:${((r() - .5) * 120).toFixed(0)}px;--r:${(360 + r() * 720).toFixed(0)}deg;width:${(6 + r() * 7).toFixed(0)}px;height:${(10 + r() * 9).toFixed(0)}px`;
      c.appendChild(i);
    }
    despues(() => { c.innerHTML = ''; }, 5200);
  }
  ENTRADAS[6] = () => {
    const p = $('#p7'), sobre = $('#sobre');
    p.classList.remove('revelado'); sobre.classList.remove('abierto', 'sube');
    $('#montoBono').textContent = ''; $('#confeti').innerHTML = '';
  };
  SALIDAS[6] = () => { $('#p7').classList.remove('revelado'); $('#sobre').classList.remove('abierto', 'sube'); $('#confeti').innerHTML = ''; };

  /* ---------- Interacción: toque, teclado, deslizar ---------- */
  function conectarGestos() {
    const esc = $('#escenario');
    let x0 = null, y0 = null, t0 = 0, desdeInteractivo = false;
    const interactivo = el => el.closest('button, a, input, form, .carrusel, label');
    esc.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; desdeInteractivo = !!interactivo(e.target); });
    esc.addEventListener('pointerup', e => {
      if (x0 == null || !estado.activo) return;
      const dx = e.clientX - x0, dy = e.clientY - y0, interact = desdeInteractivo; x0 = null;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.3 && !interact) { dx < 0 ? siguiente() : anterior(); return; }
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && !interact && e.timeStamp - t0 < 600) {
        const r = esc.getBoundingClientRect(), rel = (e.clientX - r.left) / r.width;
        rel < .3 ? anterior() : siguiente();
      }
    });
    document.addEventListener('keydown', e => {
      if (!estado.activo) return;
      const enCampo = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if (enCampo) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); siguiente(); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); anterior(); }
      else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); siguiente(); }
      else if (e.key === 'Home') ir(0);
    });
    $('#flechaAtras').addEventListener('click', anterior);
    $('#flechaSig').addEventListener('click', siguiente);
    $$('[data-next]').forEach(b => b.addEventListener('click', siguiente));
    $('#sobre').addEventListener('click', abrirSobre);
    $('#btnAbrir').addEventListener('click', abrirSobre);
    $('#btnReiniciar').addEventListener('click', () => ir(0));
    $('#carrusel').addEventListener('scroll', () => {
      const car = $('#carrusel'), t = $$('.tarjeta', car);
      if (t.length > 1) marcarPunto(Math.round(car.scrollLeft / (t[1].offsetLeft - t[0].offsetLeft)));
    }, { passive: true });
  }


  /* ---------- Arranque ---------- */
  function iniciar(emp) {
    const bono = Number(emp.bono);
    estado.emp = { nombre: tituloNombre(limpiarNombre(emp.nombre)) || 'equipo', bono: bono > 0 ? bono : estado.cfg.bono_por_defecto };
    renderProductos(); renderTestimonios(); renderBosque(); renderHojas(); renderLuces(); renderCopos(); enlazarTextos();
    $('#acceso').classList.remove('activa');
    $('#acceso').style.display = 'none';
    $('#barra').removeAttribute('aria-hidden');
    $('#flechaAtras').hidden = false; $('#flechaSig').hidden = false;
    document.title = 'Retrospectiva 2026 · ' + estado.emp.nombre + ' · Control Ambiental';
    estado.activo = true; estado.i = -1;
    ir(0);
  }

  function mostrarAcceso(mensajeClave) {
    const err = $('#errorAcceso');
    if (mensajeClave) { err.textContent = leer(estado.cfg, mensajeClave); err.hidden = false; }
    $('#acceso').classList.add('activa');
    setTimeout(() => $('#campoNombre').focus({ preventScroll: true }), 600);
  }

  function arrancar() {
    construirSegmentos();
    estado.cfg = window.WRAPPED_CONFIG;
    if (!estado.cfg) {
      const err = $('#errorAcceso');
      err.textContent = 'No se pudo leer data/config.js. Revise que el archivo exista y que no tenga errores de comas o comillas.';
      err.hidden = false; $('#acceso').classList.add('activa'); $('#formAcceso').hidden = true; return;
    }
    document.body.classList.toggle('borrador', !!estado.cfg.modo_borrador);
    enlazarTextos();
    conectarGestos();
    $('#formAcceso').addEventListener('submit', ev => {
      ev.preventDefault();
      const nombre = limpiarNombre($('#campoNombre').value);
      if (!nombre) return;
      history.replaceState(null, '', '?nombre=' + encodeURIComponent(nombre));
      iniciar({ nombre });
    });
    const q = new URLSearchParams(location.search);
    const id = (q.get('id') || '').trim().toLowerCase(), nombre = limpiarNombre(q.get('nombre'));
    if (id) {
      const emp = (window.WRAPPED_EMPLEADOS || []).find(p => String(p.id).toLowerCase() === id);
      if (emp) { iniciar(emp); return; }
      mostrarAcceso('acceso.error_enlace');
      return;
    }
    if (nombre) { iniciar({ nombre }); return; }
    mostrarAcceso();
  }

  arrancar();
})();
