/* AVATAR-02 — rendu SVG de l'avatar par calques (style A, pastel doux).
   MBFAvatar.render(avatar, { view: 'portrait' | 'tete' | 'buste' | '<viewBox>', small, label })
   renvoie une chaîne SVG autonome (identifiants uniques), sans ressource externe. */
(function (root) {
  'use strict';
  const K = root.MBFAvatar.catalogue;
  const hex = (h) => { const x = h.length === 4 ? '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h; return [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)); };
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const VIEWS = { portrait: '0 0 200 240', tete: '38 38 124 124', buste: '20 40 160 200' };
  const SHADE = 0.12;
  const FACE = { ovale: { w: 38, t: 52, c: 148 }, rond: { w: 42, t: 56, c: 147 }, carre: { w: 38, t: 52, c: 148 }, coeur: { w: 41, t: 52, c: 150 }, long: { w: 34, t: 48, c: 152 }, diamant: { w: 39, t: 52, c: 150 } };
  const ell = (cx, cy, rx, ry) => `M${cx - rx},${cy} A${rx},${ry} 0 1,0 ${cx + rx},${cy} A${rx},${ry} 0 1,0 ${cx - rx},${cy} Z`;
  function facePath(shape, g) {
    const { w, t, c } = g, L = 100 - w, R = 100 + w;
    switch (shape) {
      case 'rond': return ell(100, 102, 42, 45);
      case 'long': return ell(100, 100, 34, 52);
      case 'carre': return `M${L},70 Q${L},${t} ${L + 16},${t} L${R - 16},${t} Q${R},${t} ${R},70 L${R},116 Q${R},${c - 2} 100,${c} Q${L},${c - 2} ${L},116 Z`;
      case 'coeur': return `M${L},84 Q${L},${t} 100,${t} Q${R},${t} ${R},84 Q${R},118 100,${c} Q${L},118 ${L},84 Z`;
      case 'diamant': return `M100,${t} Q${R - 8},${t + 4} ${R},94 Q${R - 6},128 100,${c} Q${L + 6},128 ${L},94 Q${L + 8},${t + 4} 100,${t} Z`;
      default: return ell(100, 100, 38, 48);
    }
  }
  let UID = 0;
  // Ordre fixe des calques ; la tête est décalée de 10 vers le bas, le buste de 8 vers le haut.
  const LAYERS = ['decor', 'cheveux-arriere', 'tenue', 'cou', 'couvre-chef-arriere', 'oreilles', 'visage', 'details', 'yeux', 'sourcils', 'nez', 'bouche', 'pilosite', 'cheveux-avant', 'couvre-chef', 'lunettes', 'accessoire-oreilles', 'accessoire-tete', 'accessoire-tenue'];
  const SHIFT = { decor: 0, tenue: -8, 'accessoire-tenue': -8, cou: 0 };

  function render(input, opts = {}) {
    const st = K.validate(input, new Set(K.rewards().map((r) => r.key))) || K.DEFAULT; // le rendu dessine ce qu'on lui donne ; la vérification des déblocages se fait à la lecture
    const small = !!opts.small, u = 'mbfav' + (++UID);
    const g = FACE[st.face] || FACE.ovale, { w, t, c } = g, L = 100 - w, R = 100 + w;
    const col = (cat) => K.option(cat, st[cat]).c;
    const skin = col('skin'), hair = col('hairColor'), eye = col('eyeColor'), cloth = col('outfitColor');
    const ey = st.face === 'long' ? 98 : 100, dx = Math.round(w * 0.4), m = c - 22, neckTop = c - 18;
    const skinShade = mix(skin, '#3a1f14', 0.28), lip = mix(skin, '#8a3a3a', 0.45), hairDark = mix(hair, '#000', 0.35);
    const covered = st.headwear === 'foulard';
    const G = { w, t, c, L, R, hair, hairDark, small };
    const parts = {
      decor: decor(st.decor),
      'cheveux-arriere': covered ? '' : hairBack(st.hair, G),
      tenue: outfit(st.outfit, { cloth, skin }),
      cou: `<path d="M88,${neckTop + 10} L112,${neckTop + 10} L113,175 Q100,182 87,175 Z" fill="${skin}"/><path d="M88,${neckTop + 10} Q100,${neckTop + 24} 112,${neckTop + 10} Z" fill="#000" opacity="${SHADE * 1.4}"/>`,
      'couvre-chef-arriere': covered ? `<path d="M${L - 12},${t + 12} C${L - 18},${t - 30} ${R + 18},${t - 30} ${R + 12},${t + 12} C${R + 16},${c - 6} ${R + 26},178 ${R + 40},192 Q100,214 ${L - 40},192 C${L - 26},178 ${L - 16},${c - 6} ${L - 12},${t + 12} Z" fill="${cloth}"/>` : '',
      oreilles: covered ? '' : `<circle cx="${L}" cy="104" r="8" fill="${skin}"/><circle cx="${R}" cy="104" r="8" fill="${skin}"/><path d="M${L - 3},101 q3,4 0,7" stroke="${skinShade}" stroke-width="1.5" fill="none"/><path d="M${R + 3},101 q-3,4 0,7" stroke="${skinShade}" stroke-width="1.5" fill="none"/>`,
      visage: `<path d="${facePath(st.face, g)}" fill="${skin}"/>`,
      details: details(st.details, { ey, dx, skin, small }),
      yeux: eyes(st.eyes, { ey, dx, eye, u, small }),
      sourcils: brows(st.brows, { ey, dx, color: hairDark, small }),
      nez: small ? '' : `<path d="M98,${ey + 9} Q95,${ey + 16} 100,${ey + 17} Q104,${ey + 17} 105,${ey + 14}" stroke="${skinShade}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
      bouche: mouth(st.mouth, { m, lip, small }),
      pilosite: facial(st.facial, { c, m, L, R, hair }),
      'cheveux-avant': covered ? '' : hairFront(st.hair, G),
      'couvre-chef': headwear(st.headwear, { t, L, R, cloth, fp: facePath(st.face, g) }),
      lunettes: glasses(st.glasses, { ey, dx, L, R, cloth, small }),
      'accessoire-oreilles': accEars(st.accOreilles, { L, R, t, covered }),
      'accessoire-tete': accHead(st.accTete, { L, R, t }),
      'accessoire-tenue': accBust(st.accBuste),
    };
    const body = LAYERS.filter((k) => parts[k]).map((k) => { const dy = k in SHIFT ? SHIFT[k] : 10; return `<g data-calque="${k}"${dy ? ` transform="translate(0,${dy})"` : ''}>${parts[k]}</g>`; }).join('');
    const vb = VIEWS[opts.view] || opts.view || VIEWS.portrait;
    const label = opts.label === '' ? '' : (opts.label || describe(st));
    const a11y = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true" focusable="false"';
    return `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" ${a11y}><defs><clipPath id="${u}-cadre"><rect width="200" height="240" rx="26"/></clipPath></defs><g clip-path="url(#${u}-cadre)">${body}</g></svg>`;
  }

  function decor(id) {
    const plain = { bleu: '#dce8f2', vert: '#dfebdd', mauve: '#e8e0f2', terre: '#f0dcd2', sable: '#efe6d4' };
    if (plain[id]) return `<rect width="200" height="240" fill="${plain[id]}"/><circle cx="100" cy="104" r="76" fill="${mix(plain[id], '#fff', 0.45)}"/>`;
    if (id === 'biblio') {
      let s = '<rect width="200" height="240" fill="#efe3cf"/>'; const cols = ['#8c3b3b', '#405c76', '#466b53', '#c99a2e', '#65517e', '#9a5e47', '#2f4a7a'];
      [12, 76, 140].forEach((y, r) => { let x = 4, k = r; while (x < 196) { const bw = 8 + ((k * 7) % 6), bh = 34 + ((k * 13) % 12); s += `<rect x="${x}" y="${y + 48 - bh}" width="${bw}" height="${bh}" rx="1.5" fill="${cols[k % cols.length]}"/>`; x += bw + 1.5; k++; } s += `<rect x="0" y="${y + 48}" width="200" height="6" fill="#a47d50"/>`; });
      return s;
    }
    if (id === 'carnet') { let s = '<rect width="200" height="240" fill="#fbf8ef"/>'; for (let y = 26; y < 240; y += 16) s += `<line x1="0" y1="${y}" x2="200" y2="${y}" stroke="#b9d0e6" stroke-width="1"/>`; s += '<line x1="24" y1="0" x2="24" y2="240" stroke="#e3a0a0" stroke-width="1.5"/>'; for (const y of [24, 40, 56, 200, 216]) s += `<path d="M30,${y - 3} q6,-5 12,0 t12,0 t12,0 t12,0" stroke="#5a6878" stroke-width="1.2" fill="none" opacity=".55"/>`; return s; }
    if (id === 'scene') return '<rect width="200" height="240" fill="#2a1a26"/><ellipse cx="100" cy="150" rx="92" ry="120" fill="#fff4d6" opacity=".14"/><path d="M0,0 L48,0 C40,70 54,150 30,240 L0,240 Z" fill="#8c1f2f"/><path d="M200,0 L152,0 C160,70 146,150 170,240 L200,240 Z" fill="#8c1f2f"/><path d="M14,0 C10,80 20,160 8,240 M34,0 C28,80 38,160 22,240 M186,0 C190,80 180,160 192,240 M166,0 C172,80 162,160 178,240" stroke="#5e1420" stroke-width="2" fill="none"/><path d="M0,0 H200 V16 Q190,26 180,16 Q170,26 160,16 Q150,26 140,16 Q130,26 120,16 Q110,26 100,16 Q90,26 80,16 Q70,26 60,16 Q50,26 40,16 Q30,26 20,16 Q10,26 0,16 Z" fill="#a3283a"/>';
    if (id === 'nuit') { let s = '<rect width="200" height="240" fill="#1d2547"/><circle cx="160" cy="40" r="16" fill="#f6eec8"/><circle cx="167" cy="35" r="14" fill="#1d2547"/>'; for (let i = 0; i < 26; i++) { const x = (i * 73) % 196 + 2, y = (i * 47) % 230 + 5; s += `<circle cx="${x}" cy="${y}" r="${i % 5 === 0 ? 1.8 : 1}" fill="#fff" opacity="${0.5 + (i % 3) * 0.2}"/>`; } return s; }
    return '';
  }
  function cap(G, sideY, hl, v, part = 0) { const { L, R, t } = G; return `M${L - 3},${sideY} C${L - 8},${t - 26 - v} ${R + 8},${t - 26 - v} ${R + 3},${sideY} C${R + 1},${hl + 8} ${R - 12 + part},${hl} ${100 + part},${hl} C${L + 12 + part},${hl} ${L - 1},${hl + 8} ${L - 3},${sideY} Z`; }
  const shine = (G) => G.small ? '' : `<path d="M${G.L + 12},${G.t + 8} Q100,${G.t - 4} ${G.R - 16},${G.t + 6}" stroke="#fff" stroke-opacity=".22" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  function hairBack(id, G) {
    const { L, R, t, c, w, hair } = G;
    switch (id) {
      case 'afro': { let s = `<circle cx="100" cy="${t + 32}" r="${w + 28}" fill="${hair}"/>`; for (let a = 0; a < 360; a += 24) { const r = w + 26, x = 100 + r * Math.cos(a * Math.PI / 180), y = t + 32 + r * Math.sin(a * Math.PI / 180); s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="${hair}"/>`; } return s; }
      case 'milong': return `<path d="M${L - 7},${t + 18} Q${L - 12},${c + 8} ${L - 5},${c + 22} L${R + 5},${c + 22} Q${R + 12},${c + 8} ${R + 7},${t + 18} Z" fill="${hair}"/>`;
      case 'carre': return `<path d="M${L - 9},${t + 16} Q${L - 13},${c - 8} ${L - 3},${c - 2} L${R + 3},${c - 2} Q${R + 13},${c - 8} ${R + 9},${t + 16} Z" fill="${hair}"/>`;
      case 'long': return `<path d="M${L - 8},${t + 16} C${L - 24},${c} ${L - 4},${c + 22} ${L - 18},206 L${R + 18},206 C${R + 4},${c + 22} ${R + 24},${c} ${R + 8},${t + 16} Z" fill="${hair}"/>`;
      case 'locks': { let s = ''; for (let i = -5; i <= 5; i++) { const x = 100 + i * (w + 10) / 5; s += `<path d="M${x.toFixed(1)},${t + 8} C${(x + i * 3).toFixed(1)},${t + 60} ${(x + i * 5).toFixed(1)},${c} ${(x + i * 4).toFixed(1)},${196 - Math.abs(i) * 4}" stroke="${hair}" stroke-width="7" stroke-linecap="round" fill="none"/>`; } return s; }
      case 'chignon': return `<circle cx="100" cy="${t - 16}" r="15" fill="${hair}"/>`;
      case 'queue': return `<path d="M${R - 6},${t + 8} C${R + 32},${t + 18} ${R + 28},${c + 10} ${R + 12},${c + 34} C${R + 14},${c + 2} ${R + 8},${t + 32} ${R - 8},${t + 24} Z" fill="${hair}"/>`;
      default: return '';
    }
  }
  function hairFront(id, G) {
    const { L, R, t, w, hair, hairDark } = G, f = (d, extra = '') => `<path d="${d}" fill="${hair}"${extra}/>`;
    switch (id) {
      case 'tondu': return f(cap(G, 88, t + 8, -8), ' opacity=".8"') + (G.small ? '' : `<path d="${cap(G, 88, t + 8, -8)}" fill="none" stroke="${hairDark}" stroke-opacity=".25" stroke-dasharray="1 2.5" stroke-width="1.2"/>`);
      case 'court': return f(cap(G, 96, t + 12, 0)) + `<path d="M94,${t + 12} Q104,${t + 20} 116,${t + 14} Q106,${t + 10} 94,${t + 12} Z" fill="${hair}"/>` + shine(G);
      case 'volume': return f(cap(G, 86, t + 10, -2)) + f(`M${L + 4},${t + 6} C${L + 6},${t - 30} ${R + 6},${t - 34} ${R - 2},${t + 2} Q100,${t - 6} ${L + 4},${t + 6} Z`) + shine(G);
      case 'boucles': { let s = f(cap(G, 98, t + 14, 2)); for (let a = 190; a <= 350; a += 20) { const r = w + 4, x = 100 + r * Math.cos(a * Math.PI / 180), y = t + 26 + (r + 2) * Math.sin(a * Math.PI / 180); s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="${hair}"/>`; } return s; }
      case 'afro': return f(cap(G, 94, t + 10, 6));
      case 'milong': return f(cap(G, 120, t + 16, 4, -10)) + f(`M90,${t + 16} Q${L + 6},${t + 22} ${L + 2},${t + 46} Q${L - 2},${t + 20} 90,${t + 6} Z`) + shine(G);
      case 'carre': return f(cap(G, 128, t + 18, 3)) + f(`M${L + 2},${t + 4} L${R - 2},${t + 4} L${R - 2},${t + 20} Q100,${t + 25} ${L + 2},${t + 20} Z`) + shine(G);
      case 'long': return f(cap(G, 124, t + 16, 5, 8)) + shine(G);
      case 'locks': { let s = f(cap(G, 104, t + 12, 6)); for (const x of [L + 2, R - 2]) s += `<path d="M${x},${t + 20} L${x},${t + 66}" stroke="${hair}" stroke-width="7" stroke-linecap="round"/>`; return s; }
      case 'chignon': return f(cap(G, 92, t + 12, 2)) + shine(G);
      case 'queue': return f(cap(G, 94, t + 12, 2, 6)) + shine(G);
      default: return ''; // crâne rasé
    }
  }
  function outfit(id, P) {
    const { cloth, skin } = P, dark = mix(cloth, '#000', 0.22), light = mix(cloth, '#fff', 0.35);
    const body = (fill) => `<path d="M24,252 C26,200 58,182 100,180 C142,182 174,200 176,252 Z" fill="${fill}"/>`;
    const neckV = `<path d="M87,180 Q100,198 113,180 Z" fill="${skin}"/>`;
    const lapels = (fill) => `<path d="M88,180 L76,206 L90,214 L100,240 L94,190 Z M112,180 L124,206 L110,214 L100,240 L106,190 Z" fill="${fill}"/>`;
    switch (id) {
      case 'tshirt': return body(cloth) + neckV + `<path d="M86,180 Q100,200 114,180" stroke="${dark}" stroke-width="3" fill="none"/>`;
      case 'chemise': return body(cloth) + neckV + `<path d="M87,178 L100,198 L80,200 Z M113,178 L100,198 L120,200 Z" fill="${light}"/><line x1="100" y1="198" x2="100" y2="250" stroke="${dark}" stroke-width="1.5"/>` + [208, 222, 236].map((y) => `<circle cx="100" cy="${y}" r="1.8" fill="${dark}"/>`).join('');
      case 'veste': return body(cloth) + '<path d="M88,180 L100,240 L112,180 Z" fill="#eee6d8"/>' + neckV + lapels(dark);
      case 'colroule': return body(cloth) + `<rect x="86" y="170" width="28" height="18" rx="7" fill="${dark}"/><path d="M88,176 H112 M88,181 H112" stroke="${cloth}" stroke-width="1.2"/>`;
      case 'pullbiblio': return body('#6a4a3a') + '<path d="M86,180 Q100,196 114,180" stroke="#4a3328" stroke-width="5" fill="none"/>' + neckV + '<g transform="translate(116,206)"><rect width="22" height="16" rx="2" fill="#efe3cf"/><path d="M11,1 V15" stroke="#6a4a3a" stroke-width="1.4"/><path d="M3,5 H9 M3,9 H9 M13,5 H19 M13,9 H19" stroke="#a47d50" stroke-width="1.1"/></g>';
      case 'vestescene': return body('#5d1a2c') + '<path d="M88,180 L100,240 L112,180 Z" fill="#1f1a1c"/>' + neckV + lapels('#7a2840') + '<path d="M76,206 L90,214 L100,240 M124,206 L110,214 L100,240" stroke="#d4b15a" stroke-width="1.6" fill="none"/>' + [214, 228].map((y) => `<circle cx="112" cy="${y}" r="2.2" fill="#d4b15a"/>`).join('');
      default: return `<path d="M68,188 Q100,166 132,188 Q120,202 100,202 Q80,202 68,188 Z" fill="${dark}"/>` + body(cloth) + neckV + `<path d="M86,180 Q100,198 114,180" stroke="${dark}" stroke-width="3" fill="none"/><path d="M93,196 L91,222 M107,196 L109,222" stroke="${light}" stroke-width="2" stroke-linecap="round"/>`;
    }
  }
  function details(id, P) {
    const { ey, dx, skin, small } = P, dot = mix(skin, '#3a1f14', 0.4);
    let s = `<ellipse cx="${100 - dx - 2}" cy="${ey + 15}" rx="7" ry="4" fill="#e88" opacity=".14"/><ellipse cx="${100 + dx + 2}" cy="${ey + 15}" rx="7" ry="4" fill="#e88" opacity=".14"/>`;
    if (id === 'joues') s += `<ellipse cx="${100 - dx - 2}" cy="${ey + 15}" rx="8" ry="4.5" fill="#e0707a" opacity=".3"/><ellipse cx="${100 + dx + 2}" cy="${ey + 15}" rx="8" ry="4.5" fill="#e0707a" opacity=".3"/>`;
    if (id === 'taches' && !small) for (const [x, y] of [[-14, 10], [-10, 13], [-17, 14], [-12, 17], [-7, 11], [14, 10], [10, 13], [17, 14], [12, 17], [7, 11], [-3, 8], [3, 8]]) s += `<circle cx="${100 + x}" cy="${ey + y}" r="0.9" fill="${dot}" opacity=".7"/>`;
    if (id === 'grain' && !small) s += `<circle cx="${100 + dx + 6}" cy="${ey + 22}" r="1.3" fill="${dot}"/>`;
    return s;
  }
  function eyes(id, P) {
    const { ey, dx, eye, u, small } = P; let s = '';
    for (const [k, x] of [['g', 100 - dx], ['d', 100 + dx]]) {
      if (id === 'rieurs') { s += `<path d="M${x - 7},${ey + 1} Q${x},${ey - 6} ${x + 7},${ey + 1}" stroke="#2a2020" stroke-width="${small ? 3 : 2.2}" fill="none" stroke-linecap="round"/>`; continue; }
      const shape = id === 'ronds' ? ell(x, ey, 6.5, 5.6) : id === 'etires' ? `M${x - 9},${ey + 1} Q${x - 1},${ey - 6} ${x + 9},${ey - 2} Q${x + 1},${ey + 4} ${x - 9},${ey + 1} Z` : `M${x - 8},${ey} Q${x},${ey - 7} ${x + 8},${ey} Q${x},${ey + 5.5} ${x - 8},${ey} Z`;
      const cid = `${u}-oeil-${k}`;
      s += `<clipPath id="${cid}"><path d="${shape}"/></clipPath><path d="${shape}" fill="#fbfaf7"/><g clip-path="url(#${cid})"><circle cx="${x}" cy="${ey}" r="${small ? 4.6 : 4}" fill="${eye}"/><circle cx="${x}" cy="${ey}" r="${small ? 2.4 : 1.9}" fill="#141414"/>${small ? '' : `<circle cx="${x + 1.3}" cy="${ey - 1.3}" r="1" fill="#fff"/>`}</g><path d="${shape}" fill="none" stroke="#2a2020" stroke-width="${small ? 1.6 : 1.1}"/>`;
    }
    return s;
  }
  function brows(id, P) {
    const { ey, dx, color, small } = P, y = ey - 11; let s = '';
    const width = (id === 'epais' ? 3.8 : id === 'fins' ? 1.5 : 2.6) + (small ? 0.8 : 0);
    for (const sgn of [-1, 1]) {
      const x = 100 + sgn * dx, a = x - 8 * sgn, b = x + 8 * sgn;
      const d = id === 'arques' ? `M${a},${y + 2} Q${x},${y - 6} ${b},${y + 1}` : id === 'droits' ? `M${a},${y} L${b},${y - 1}` : `M${a},${y + 1} Q${x},${y - 3} ${b},${y}`;
      s += `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round"/>`;
    }
    return s;
  }
  function mouth(id, P) {
    const { m, lip, small } = P, sw = small ? 3.2 : 2.4;
    switch (id) {
      case 'grand': return `<path d="M90,${m} Q100,${m + 12} 110,${m} Z" fill="#6b2b2b"/><path d="M91.5,${m + 0.5} Q100,${m + 4} 108.5,${m + 0.5} Z" fill="#fff"/>`;
      case 'calme': return `<path d="M93,${m + 2} Q100,${m + 3.5} 107,${m + 2}" stroke="${lip}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
      case 'confiant': return `<path d="M92,${m + 2} Q101,${m + 5} 109,${m - 1}" stroke="${lip}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
      default: return `<path d="M92,${m} Q100,${m + 7} 108,${m}" stroke="${lip}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
    }
  }
  function facial(id, P) {
    const { m, c, L, R, hair } = P;
    const jaw = `M${L + 1},108 Q${L + 4},${c + 2} 100,${c + 3} Q${R - 4},${c + 2} ${R - 1},108 Q${R - 8},${m + 6} 100,${m + 10} Q${L + 8},${m + 6} ${L + 1},108 Z`;
    const mous = `<path d="M90,${m - 3} Q100,${m - 9} 110,${m - 3} Q100,${m - 4} 90,${m - 3} Z" fill="${hair}"/>`;
    switch (id) {
      case 'duvet': return `<path d="${jaw}" fill="${hair}" opacity=".28"/><path d="M90,${m - 3} Q100,${m - 8} 110,${m - 3} Q100,${m - 4} 90,${m - 3} Z" fill="${hair}" opacity=".3"/>`;
      case 'barbe': return `<path d="${jaw}" fill="${hair}" opacity=".95"/>` + mous;
      case 'moustache': return mous;
      case 'bouc': return `<ellipse cx="100" cy="${m + 11}" rx="6" ry="5" fill="${hair}"/>` + mous;
      default: return '';
    }
  }
  function headwear(id, P) {
    const { L, R, t, cloth, fp } = P, dark = mix(cloth, '#000', 0.22);
    switch (id) {
      case 'bonnet': return `<path d="M${L - 4},${t + 18} C${L - 6},${t - 32} ${R + 6},${t - 32} ${R + 4},${t + 18} Z" fill="${cloth}"/><rect x="${L - 6}" y="${t + 8}" width="${R - L + 12}" height="14" rx="6" fill="${dark}"/>`;
      case 'casquette': return `<path d="M${L - 2},${t + 16} C${L - 4},${t - 28} ${R + 4},${t - 28} ${R + 2},${t + 16} Z" fill="${cloth}"/><path d="M${L + 2},${t + 14} Q100,${t + 4} ${R + 30},${t + 18} Q${R + 10},${t + 26} ${L + 2},${t + 20} Z" fill="${dark}"/><circle cx="100" cy="${t - 12}" r="2.4" fill="${dark}"/>`;
      case 'foulard': return `<path d="${fp}" fill="none" stroke="${cloth}" stroke-width="7"/><path d="M${L - 6},${t + 30} C${L - 10},${t - 26} ${R + 10},${t - 26} ${R + 6},${t + 30}" fill="none" stroke="${cloth}" stroke-width="12"/>`;
      case 'bandeau': return `<path d="M${L - 1},${t + 16} Q100,${t - 4} ${R + 1},${t + 16}" stroke="${cloth}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
      default: return '';
    }
  }
  function glasses(id, P) {
    if (id === 'aucune') return '';
    const { ey, dx, L, R, cloth, small } = P; const frame = id === 'fines' ? '#b59a5a' : id === 'epaisses' ? cloth : '#2b2b2b';
    const sw = (id === 'fines' ? 1.1 : id === 'epaisses' ? 3.2 : 1.8) + (small ? 0.8 : 0); let lens = '';
    for (const x of [100 - dx, 100 + dx]) {
      if (id === 'rondes') lens += `<circle cx="${x}" cy="${ey}" r="9.5"/>`;
      else if (id === 'papillon') { const s = x < 100 ? -1 : 1; lens += `<path d="M${x - 11 * s},${ey - 2} Q${x - 10 * s},${ey + 8} ${x},${ey + 8} Q${x + 10 * s},${ey + 8} ${x + 11 * s},${ey - 8} Q${x},${ey - 8} ${x - 11 * s},${ey - 2} Z"/>`; }
      else if (id === 'fines') lens += `<ellipse cx="${x}" cy="${ey}" rx="10" ry="7.5"/>`;
      else lens += `<rect x="${x - 11}" y="${ey - 7.5}" width="22" height="15" rx="${id === 'epaisses' ? 5 : 3}"/>`;
    }
    return `<g fill="#ffffff" fill-opacity=".14" stroke="${frame}" stroke-width="${sw}" stroke-linejoin="round">${lens}</g><path d="M${100 - dx + 9},${ey - 1} Q100,${ey - 4} ${100 + dx - 9},${ey - 1}" stroke="${frame}" stroke-width="${sw}" fill="none"/><path d="M${100 - dx - 11},${ey - 2} L${L - 1},${ey + 1} M${100 + dx + 11},${ey - 2} L${R + 1},${ey + 1}" stroke="${frame}" stroke-width="${sw}"/>`;
  }
  function accEars(id, P) {
    const { L, R, t, covered } = P, gold = '#d4b15a';
    if (covered && id !== 'plume') return '';
    switch (id) {
      case 'puces': return `<circle cx="${L - 1}" cy="112" r="2.2" fill="${gold}"/><circle cx="${R + 1}" cy="112" r="2.2" fill="${gold}"/>`;
      case 'anneaux': return `<circle cx="${L - 1}" cy="116" r="4.5" stroke="${gold}" stroke-width="1.6" fill="none"/><circle cx="${R + 1}" cy="116" r="4.5" stroke="${gold}" stroke-width="1.6" fill="none"/>`;
      case 'plume': return `<path d="M${R + 4},${t + 46} C${R + 24},${t + 14} ${R + 32},${t - 6} ${R + 28},${t - 20} C${R + 14},${t - 6} ${R + 2},${t + 16} ${R + 4},${t + 46} Z" fill="#f6f1e6" stroke="#b9a77d" stroke-width="1.2"/><path d="M${R + 4},${t + 46} C${R + 12},${t + 20} ${R + 20},${t + 2} ${R + 27},${t - 18}" stroke="#8a7a5a" stroke-width="1.2" fill="none"/>`;
      default: return '';
    }
  }
  function accHead(id, P) {
    const { L, R, t } = P;
    if (id === 'casque') return `<path d="M${L - 7},104 C${L - 10},${t - 36} ${R + 10},${t - 36} ${R + 7},104" stroke="#2d2f36" stroke-width="5" fill="none"/><rect x="${L - 14}" y="93" width="12" height="23" rx="5" fill="#2d2f36"/><rect x="${R + 2}" y="93" width="12" height="23" rx="5" fill="#2d2f36"/><rect x="${L - 12}" y="97" width="3" height="15" rx="1.5" fill="#9fe3ff" opacity=".7"/>`;
    if (id === 'laurier') { let s = ''; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.08 + i * 0.065), r = 46, x = 100 + r * Math.cos(a), y = t + 30 + r * Math.sin(a), x2 = 200 - x; s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="6" ry="3" fill="#7a9a4a" transform="rotate(${(a * 180 / Math.PI + 60).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/><ellipse cx="${x2.toFixed(1)}" cy="${y.toFixed(1)}" rx="6" ry="3" fill="#7a9a4a" transform="rotate(${(-a * 180 / Math.PI - 60).toFixed(0)} ${x2.toFixed(1)} ${y.toFixed(1)})"/>`; } return s + `<path d="M${L + 2},${t + 8} Q100,${t - 14} ${R - 2},${t + 8}" stroke="#5b7a35" stroke-width="1.6" fill="none"/>`; }
    return '';
  }
  function accBust(id) {
    const pin = (inner, fill, stroke) => `<g transform="translate(70,212)"><circle r="10" fill="${fill}" stroke="${stroke}" stroke-width="2"/>${inner}</g>`;
    switch (id) {
      case 'collier': return '<path d="M87,181 Q100,197 113,181" stroke="#d4b15a" stroke-width="1.3" fill="none"/><circle cx="100" cy="193" r="2.4" fill="#d4b15a"/>';
      case 'badge': return pin('<text x="0" y="3.5" text-anchor="middle" font-size="10" font-weight="700" font-family="Georgia,serif" fill="#405c76">Aa</text>', '#fff', '#405c76');
      case 'marque': return '<path d="M64,194 H74 V222 L69,216 L64,222 Z" fill="#c0574a" stroke="#8c3b3b" stroke-width="1"/><path d="M66,200 H72" stroke="#f3d6cf" stroke-width="1"/>';
      case 'stylo': return '<rect x="60" y="204" width="22" height="16" rx="2" fill="#000" opacity=".18"/><rect x="68" y="190" width="5" height="20" rx="2" fill="#1f2a36"/><rect x="72" y="191" width="1.6" height="11" fill="#d4b15a"/>';
      case 'micro': return '<rect x="110" y="186" width="3" height="7" fill="#555"/><circle cx="111.5" cy="196" r="3.6" fill="#222"/>';
      case 'sablier': return pin('<path d="M-4,-6 H4 L0,0 L4,6 H-4 L0,0 Z" fill="#c99a2e"/>', '#efe1c4', '#8a6a2e');
      case 'etoile': return pin('<path d="M0,-7 L2,-2 L7,-2 L3,1.5 L4.5,7 L0,3.8 L-4.5,7 L-3,1.5 L-7,-2 L-2,-2 Z" fill="#f2d36b" stroke="#b8942f" stroke-width=".8"/>', '#2f3a5e', '#b8942f');
      default: return '';
    }
  }
  function describe(st) {
    const lab = (k) => K.option(k, st[k]).label.toLowerCase();
    const parts = ['visage ' + lab('face'), 'peau ' + lab('skin')];
    if (st.headwear === 'foulard') parts.push('foulard ' + lab('outfitColor')); else parts.push(st.hair === 'rase' ? 'crâne rasé' : 'cheveux ' + lab('hair') + ' ' + lab('hairColor'));
    parts.push('yeux ' + lab('eyeColor'));
    if (st.glasses !== 'aucune') parts.push('lunettes ' + lab('glasses'));
    parts.push(lab('outfit') + ' ' + lab('outfitColor'));
    return 'Avatar : ' + parts.join(', ') + '.';
  }
  /* Pastille sans avatar (l'avatar reste facultatif) : initiale du pseudonyme. */
  function placeholder(alias, label) {
    const ch = esc((String(alias || '?').trim()[0] || '?').toUpperCase());
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(label || 'Pas encore d\'avatar')}"><rect width="100" height="100" fill="#dce8f2"/><text x="50" y="63" text-anchor="middle" font-size="44" font-weight="700" font-family="system-ui,sans-serif" fill="#405c76">${ch}</text></svg>`;
  }
  root.MBFAvatar.render = render;
  root.MBFAvatar.describe = (st) => describe(K.validate(st, new Set(K.rewards().map((r) => r.key))) || K.DEFAULT);
  root.MBFAvatar.placeholder = placeholder;
  root.MBFAvatar.VIEWS = VIEWS;
})(window);
