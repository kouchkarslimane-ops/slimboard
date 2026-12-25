// FICHIER GÉNÉRÉ par scripts/build-questions.js (dépôt slimboard-source) : ne pas modifier à la main.
const DEJA = {}, OUVRE = 0;
// Moteur du quiz : accueil (5 séries), questions animées, réponse expliquée en mouvement, résultat.
// Aucun réseau, aucun stockage : l'application donne les meilleurs scores de l'appareil (DEJA) et reçoit le score par message.
{
  const $ = (id) => document.getElementById(id);
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const VUES = { demi: [-0.6, -1.7, 21.2, 13.2], banc: [3.6, -1.7, 21.2, 13.2], plein: [-1.6, -0.9, 28.2, 21.8], cote: [0, 0, 22, 13.4] };
  const BONNET = { b: ['#ffffff', '#0b1d33', '#0b1d33', '#13233f'], d: ['#0f2a6b', '#cfe0ff', '#ffffff', '#ffffff'], g: ['#c2372b', '#ffffff', '#ffffff', '#ffffff'], x: ['#8b98a3', '#ffffff', '#ffffff', '#ffffff'] };
  const COUL = { faute: ['#ffd21f', '#0b1d33'], ok: ['#1f8a52', '#ffffff'], non: ['#c2372b', '#ffffff'], but: ['#ff7a1a', '#0b1d33'] };
  const FLECHE = { v: '#7df0b0', r: '#ff8a70', o: '#ffd21f' };
  const THEMES = { regle: 'Règlement', jeu: 'Stratégie', poste: 'Postes' };
  const PEAU = '#d8a17c';
  const lerp = (a, b, t) => a + (b - a) * t;
  const doux = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
  const angle = (p, q) => (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
  const ecart = (a, b) => ((((b - a) % 360) + 540) % 360) - 180;
  const melange = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const txt = (x, y, s, t, c, k) => `<text class="${k || 'num'}" x="${x}" y="${y}" style="font-size:${s}px" fill="${c}">${t}</text>`;
  const R = (vue) => (vue === 'plein' ? 0.76 : 0.58), U = 0.74; // rayon du bonnet (m) et échelle du corps

  // ───── Décors ─────
  function bassin(sc) {
    const vue = sc.vue;
    const r = (x, y, w, h, c, o) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"${o ? ` fill-opacity="${o}"` : ''}/>`;
    const l = (d, c, w, p) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${p ? ` stroke-dasharray="${p}"` : ''}/>`;
    if (vue === 'cote') {
      const but = sc.but ? l('M.5 6V.9H2.7M.5 .9L2.7 .9V6', '#15212b', 0.28) + l('M.9 2H2.6M.9 3.2H2.6M.9 4.4H2.6M1.5 1V6M2.1 1V6', '#9aa5ad', 0.07) : '';
      return r(0, 0, 22, 6, '#e8f4f8') + but + r(0, 6, 22, 6.9, '#0b7fa8') + r(0, 12.9, 22, 0.5, '#08668a');
    }
    if (vue === 'plein') {
      let s = '';
      for (const y of [-0.35, 20]) for (const [x, w, c] of [[0, 2, '#e5483b'], [2, 4, '#ffd21f'], [6, 13, '#2bb673'], [19, 4, '#ffd21f'], [23, 2, '#e5483b']]) s += r(x, y, w, 0.35, c);
      s += r(0, 6.5, 2, 7, '#cfe0ff', 0.3) + r(23, 6.5, 2, 7, '#cfe0ff', 0.3) + l('M2 0V20M23 0V20', '#ff9d92', 0.1) + l('M6 0V20M19 0V20', '#ffd21f', 0.12) + l('M12.5 0V20', '#ffffff', 0.1);
      return s + l('M0 8.5H-1.2V11.5H0M25 8.5H26.2V11.5H25', '#15212b', 0.28);
    }
    const x0 = vue === 'banc' ? 3.6 : -0.6;
    let s = r(x0, -1.7, 22, 1.7, '#dfe5dc') + r(6.5, 0, 7, 2, '#cfe0ff', 0.3) + r(8.5, -1.1, 3, 1.1, '#ffffff', 0.6);
    for (const x of [-0.35, 20]) s += r(x, 0, 0.35, 2, '#e5483b') + r(x, 2, 0.35, 4, '#ffd21f') + r(x, 6, 0.35, 5.6, '#2bb673');
    s += l('M0 2H20', '#ff9d92', 0.08) + l('M0 5H20', '#ff9d92', 0.08, '.4 .4') + l('M0 6H20', '#ffd21f', 0.11) + l('M8.5 0V-1.1H11.5V0', '#15212b', 0.22);
    if (vue === 'banc') s += r(20.35, 0, 2.3, 11.6, '#08668a') + l('M22.65 0V11.6', '#ffffff', 0.26) + l('M22.65 0V11.6', '#e5483b', 0.26, '.5 .5') + r(22.8, -1.7, 2.1, 13.3, '#dfe5dc') + r(23.3, 1, 1.1, 8.4, '#b3beb0') + `<g transform="translate(21.75 2.1) rotate(-90)">${txt(0, 0, 0.75, 'COULOIR', '#ffffff')}</g><g transform="translate(24.12 5.2) rotate(-90)">${txt(0, 0, 0.8, 'BANC', '#15212b')}</g>`;
    else s += txt(0.95, 1.75, 0.62, '2 m', '#ffffff') + txt(0.95, 4.8, 0.62, '5 m', '#ffffff') + txt(0.95, 6.75, 0.62, '6 m', '#ffd21f') + txt(19, -0.35, 0.6, 'EXCLUS', '#4a555e');
    return s;
  }
  const ballonSvg = '<circle r="1" fill="#ffd21f" stroke="#5a4500" stroke-width=".16"/><path d="M-.92 -.3Q0 .15 .92 -.3M-.92 .4Q0 .85 .92 .4" fill="none" stroke="#5a4500" stroke-width=".13"/>';

  // Joueur vu du dessus, face à +x (mêmes proportions que PlayerGlyph.js). e : 0 vertical, 1 en nage ; ph : temps du battement ;
  // tient : 0 rien, 1 ou -1 ballon à droite ou à gauche
  function corps(c, e, ph, tient) {
    const col = BONNET[c], rim = col[3];
    const m = (a, b, t) => a.map((p, i) => [lerp(p[0], b[i][0], t), lerp(p[1], b[i][1], t)]);
    const d = (A) => 'M' + A.map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L');
    const trait = (A, w) => `<path d="${d(A)}" stroke="${rim}" stroke-width="${w + 0.2}"/><path d="${d(A)}" stroke="${PEAU}" stroke-width="${w}"/>`;
    const nage = (s, f) => { const q = Math.cos(f); return [[-0.1, s], [0.4 + 0.7 * q, s * (1.45 - 0.35 * q)], [0.2 + 1.9 * q, s * (1.05 - 0.4 * q)]]; };
    const repos = (s) => [[-0.25, 1.3 * s], [0.45, 1.85 * s], [1.15, 1.75 * s]];
    let bras = [-1, 1].map((s) => m(repos(s), nage(s, ph + (s > 0 ? Math.PI : 0)), e));
    if (tient && e < 0.5) bras = [-1, 1].map((s) => (s === tient ? [[-0.25, 1.3 * s], [0.1, 1.9 * s], [0.3, 2.25 * s]] : [[-0.25, 1.3 * s], [0.35, 1.95 * s], [0.95, 1.55 * s]]));
    const b = Math.sin(ph * 2) * 0.25 * e;
    const jambes = e > 0.05 ? `<g opacity="${0.55 * e}">${trait([[-1.6, -0.35], [lerp(-1.6, -3, e), -0.5 - b], [lerp(-1.6, -4.1, e), -0.4 + b]], 0.45)}${trait([[-1.6, 0.35], [lerp(-1.6, -3, e), 0.5 - b], [lerp(-1.6, -4.1, e), 0.4 + b]], 0.45)}</g>` : '';
    return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${jambes}<ellipse cx="${lerp(-0.45, -1.4, e)}" rx="${lerp(0.95, 1.5, e)}" ry="${lerp(1.55, 1.05, e)}" fill="${PEAU}" stroke="${rim}" stroke-width=".16"/>` +
      bras.map((A) => trait(A, 0.5) + `<circle cx="${A[2][0].toFixed(2)}" cy="${A[2][1].toFixed(2)}" r=".3" fill="${PEAU}" stroke="${rim}" stroke-width=".1"/>`).join('') + `<path d="M2.1 0L1.45 -.5V.5Z" fill="${col[0]}" stroke="${col[1]}" stroke-width=".12"/></g>`;
  }
  // Joueur vu de côté : p = [x, y tête, main 1 x, y, main 2 x, y, jambes 0 (nage) à 1 (debout au fond)]
  function nageur(j, p, tps) {
    const [x, y, ax, ay, bx, by, k] = p, c = BONNET[j.c], sol = 12.8 - y, bat = Math.sin(tps / 260) * 0.35 * (1 - k);
    const m = (d, w, col) => `<path d="${d}" fill="none" stroke="${col || PEAU}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const pied = lerp(5.4, sol, k), ec = lerp(1.1, 0.7, k), maillot = j.c === 'b' ? '#ffffff' : c[0];
    return `<g transform="translate(${x} ${y + (1 - k) * 0.07 * Math.sin(tps / 520)})">` + m(`M-.3 3.6L${-ec - bat} ${lerp(4.6, 5.3, k)}L${-ec * 0.7 + bat} ${pied}M.3 3.6L${ec + bat} ${lerp(4.6, 5.3, k)}L${ec * 0.7 - bat} ${pied}`, 0.6) + m('M0 1.75V3.3', 1.6) + m('M-.35 3.5H.35', 1, maillot) +
      m(`M-.55 1.5L${ax} ${ay}`, 0.55) + m(`M.55 1.5L${bx} ${by}`, 0.55) + `<circle cx="${ax}" cy="${ay}" r=".36" fill="${PEAU}"/><circle cx="${bx}" cy="${by}" r=".36" fill="${PEAU}"/><circle r=".98" fill="${PEAU}"/><path d="M-1 .15A1 1 0 0 1 1 .15Z" fill="${c[0]}" stroke="${c[1]}" stroke-width=".12"/><circle cx="-.95" cy=".2" r=".28" fill="${c[0]}" stroke="${c[1]}" stroke-width=".1"/><circle cx=".95" cy=".2" r=".28" fill="${c[0]}" stroke="${c[1]}" stroke-width=".1"/></g>`;
  }

  // ───── Scène en cours ─────
  let S = null; // { sc, L (états), pas, i, t, fin, fige, joueurs }
  function etats(sc, pas) {
    let e = { p: {}, b: sc.b };
    for (const id in sc.j) e.p[id] = sc.j[id].p;
    const L = [e];
    for (const s of pas) L.push((e = { p: { ...e.p, ...(s.va || {}) }, b: s.b !== undefined ? s.b : e.b }));
    return L;
  }
  function monte(sc) {
    const pas = [...sc.av, ...sc.ap];
    S = { sc, pas, L: etats(sc, pas), i: 0, t: 0, arret: sc.av.length, attend: false, J: {}, tps: 0 };
    const v = VUES[sc.vue], r = R(sc.vue);
    let h = bassin(sc) + '<g id="dessous"></g>';
    if (sc.vue !== 'cote') for (const id in sc.j) h += `<g id="j-${id}"><circle r="${r * 1.75}" fill="${sc.j[id].c === 'b' ? '#ffffff' : sc.j[id].c === 'g' ? '#ff5a4a' : '#0a1c4d'}" fill-opacity="${sc.j[id].c === 'b' ? 0.2 : 0.32}"/><g></g></g>`;
    // bonnets au-dessus de tous les corps : les numéros restent toujours lisibles
    if (sc.vue !== 'cote') for (const id in sc.j) h += `<g id="n-${id}"></g>`;
    h += '<g id="dessus"></g><g id="ballon"></g><g id="noms"></g>';
    $('scene').className = sc.vue;
    $('scene').innerHTML = `<svg viewBox="${v.join(' ')}" aria-hidden="true">${h}</svg>`;
    for (const id in sc.j) S.J[id] = { a: null, e: 0, cle: '', num: '' };
    dessine(0);
  }
  const duree = (s) => Math.max(s.ms || 0, s.tw || 0) || 2600;
  const but = (sc, id) => (sc.vue === 'plein' ? (id[0] === 'a' ? [25, 10] : id[0] === 'd' ? [0, 10] : id === 'g' ? [25, 10] : [0, 10]) : id[0] === 'a' ? [10, 0] : [10, 20]);

  function dessine(dt) {
    const { sc, L, J } = S, s = S.pas[S.i], a = L[S.i], z = L[S.i + 1], cote = sc.vue === 'cote', r = R(sc.vue), u = r * U;
    const brut = calme || s.net ? 1 : Math.min(1, S.t / (s.tw || 1200)), k = s.lin ? brut : doux(brut), v = VUES[sc.vue];
    const p = {};
    for (const id in z.p) p[id] = z.p[id].map((x, n) => lerp(a.p[id][n], x, k));
    // où est le ballon quand ce joueur le tient
    const tenu = (id) => {
      const q = p[id];
      if (cote) return [q[0] + q[4], q[1] + q[5] - 0.75];
      const g = J[id], w = ((g.a || 0) * Math.PI) / 180, X = (sc.j[id].c === 'g' ? 1.9 : lerp(0.35, 2, g.e)) * u, Y = (sc.j[id].c === 'g' ? 0 : lerp(2.6, 0, g.e)) * u * (g.cote || 1);
      return [q[0] + X * Math.cos(w) - Y * Math.sin(w), q[1] + X * Math.sin(w) + Y * Math.cos(w)];
    };
    const change = a.b !== z.b && !s.net;
    const porteur = change ? (brut >= 0.97 && typeof z.b === 'string' ? z.b : brut <= 0 && typeof a.b === 'string' ? a.b : null) : typeof z.b === 'string' ? z.b : null;
    const pos = (b) => (typeof b === 'string' ? tenu(b) : b);
    const vise0 = typeof z.b === 'string' ? p[z.b] : z.b;
    if (!cote) for (const id in sc.j) {
      const g = J[id], q = p[id], de = a.p[id], vers = z.p[id], dist = Math.hypot(vers[0] - de[0], vers[1] - de[1]);
      const nage = dist > (sc.vue === 'plein' ? 2.4 : 1.9) && brut > 0.02 && brut < 0.93 && !s.net && sc.j[id].c !== 'g';
      let cible = nage ? angle(de, vers) : porteur === id ? angle(q, but(sc, id)) : typeof a.b === 'string' && a.b === id && change ? angle(q, vise0) : angle(q, change ? [lerp(pos(a.b)[0], vise0[0], brut), lerp(pos(a.b)[1], vise0[1], brut)] : vise0);
      if (sc.j[id].c === 'g' && sc.vue !== 'plein') cible = 90 + Math.max(-55, Math.min(55, ecart(90, cible)));
      const suit = g.a === null || calme || s.net ? 1 : Math.min(1, dt / 130);
      g.a = g.a === null ? cible : g.a + ecart(g.a, cible) * suit;
      g.e = calme ? 0 : Math.max(0, Math.min(1, g.e + (nage ? dt : -dt) / 260));
      // ballon du côté opposé au défenseur le plus proche
      if (porteur !== id || !g.cote) {
        if (sc.j[id].main) g.cote = -1;
        else {
          const adv = Object.keys(sc.j).filter((o) => sc.j[o].c !== sc.j[id].c && sc.j[o].c !== 'g').map((o) => p[o]).sort((A, B) => Math.hypot(A[0] - q[0], A[1] - q[1]) - Math.hypot(B[0] - q[0], B[1] - q[1]))[0];
          g.cote = adv && Math.sin((ecart(angle(q, but(sc, id)), angle(q, adv)) * Math.PI) / 180) > 0 ? -1 : 1;
        }
      }
      const tient = porteur === id && sc.j[id].c !== 'g' ? g.cote || 1 : 0, ph = g.e > 0 ? Math.floor(S.tps / 60) : 0;
      const c = (sc.mystere || []).includes(id) && !S.devoile ? 'x' : sc.j[id].c, cle = [c, g.e.toFixed(1), ph, tient].join();
      const el = $('j-' + id);
      if (g.cle !== cle) { g.cle = cle; el.children[1].innerHTML = corps(c, g.e, ph * 0.42, tient); }
      const nu = $('n-' + id);
      for (const x of [el, nu]) x.setAttribute('transform', `translate(${q[0].toFixed(3)} ${q[1].toFixed(3)})`);
      const vie = calme ? 0 : Math.sin(S.tps / 480 + q[0] * 2.1) * 3 * (1 - g.e);
      el.children[1].setAttribute('transform', `rotate(${(g.a + vie).toFixed(1)}) scale(${u})`);
      const num = c === 'x' ? '?' : sc.j[id].n;
      if (g.num !== c + num) { g.num = c + num; nu.innerHTML = `<circle r="${r}" fill="${BONNET[c][0]}" stroke="${BONNET[c][1]}" stroke-width=".11"/>` + txt(0, r * 0.42, r * 1.25, num, BONNET[c][2]); }
    }
    let sous = '', sur = '', noms = '';
    if (s.zone) sous += `<rect x="${s.zone[0]}" y="${s.zone[1]}" width="${s.zone[2]}" height="${s.zone[3]}" fill="#ffd21f" fill-opacity="${0.24 + 0.08 * Math.sin(S.tps / 300)}" stroke="#ffd21f" stroke-width=".12"/>`;
    if (s.ligne) sous += '<path d="M0 5H20" stroke="#ffd21f" stroke-width=".22"/>' + txt(17.6, 4.7, 0.95, '5 mètres', '#ffd21f');
    if (s.angle) { const q = p[s.angle]; sous += `<path d="M${q}L8.5 0L11.5 0Z" fill="#ffd21f" fill-opacity=".38" stroke="#ffd21f" stroke-width=".08"/>`; }
    if (cote) { for (const id in sc.j) sous += nageur(sc.j[id], p[id], calme ? 0 : S.tps); }
    const pulse = calme ? 0 : 0.12 * Math.sin(S.tps / 220);
    for (const id of s.vise || []) sous += `<circle cx="${p[id][0]}" cy="${p[id][1]}" r="${r * 1.9 + pulse}" fill="none" stroke="#ffd21f" stroke-width=".24"/>`;
    for (const [de, vers, c] of s.fl || []) {
      const A = p[de], B = typeof vers === 'string' ? p[vers] : vers, D = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / D, uy = (B[1] - A[1]) / D, d0 = r * 2.1, d1 = typeof vers === 'string' ? D - r * 1.7 : D;
      const f = [A[0] + ux * d1, A[1] + uy * d1], n = [-uy, ux];
      sur += `<path d="M${A[0] + ux * d0} ${A[1] + uy * d0}L${f}" stroke-dasharray=".05 .5" stroke-dashoffset="${calme ? 0 : -(S.tps / 500) % 0.55}"/><path d="M${f[0] - ux * 0.55 + n[0] * 0.4} ${f[1] - uy * 0.55 + n[1] * 0.4}L${f}L${f[0] - ux * 0.55 - n[0] * 0.4} ${f[1] - uy * 0.55 - n[1] * 0.4}"/>`.replace(/<path/g, `<path fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width=".24" stroke="${FLECHE[c]}"`);
      if (c === 'r') { const x = lerp(A[0], f[0], 0.62), y = lerp(A[1], f[1], 0.62); sur += `<path d="M${x - 0.42} ${y - 0.42}l.84 .84m0 -.84l-.84 .84" fill="none" stroke="#c2372b" stroke-width=".28" stroke-linecap="round"/>`; }
    }
    // ballon : suit le porteur, ou vole de l'un à l'autre
    const A = pos(a.b), B = pos(z.b), kb = change ? (s.lin ? brut : 1 - (1 - brut) ** 1.35) : 1, bx = lerp(A[0], B[0], kb), by = lerp(A[1], B[1], kb);
    const D = Math.hypot(B[0] - A[0], B[1] - A[1]), haut = change && D > 2 ? Math.sin(Math.PI * kb) : 0, eb = (cote ? 0.85 : sc.vue === 'plein' ? 0.52 : 0.43) * (cote ? 1 : 1 + 0.35 * haut);
    const saut = cote && change && D > 3 ? haut * 0.8 : 0;
    $('ballon').innerHTML = (haut > 0.05 && !cote ? `<ellipse cx="${bx + 0.25 * haut}" cy="${by + 0.6 * haut}" rx=".4" ry=".3" fill="#04324a" fill-opacity=".35"/>` : '') + `<g transform="translate(${bx.toFixed(3)} ${(by - saut).toFixed(3)}) scale(${eb.toFixed(3)}) rotate(${((bx + by) * 40).toFixed(0)})">${ballonSvg}</g>`;
    // noms (étape, sinon joueur) : sous le bonnet, ou au-dessus en bas de l'image
    for (const id in sc.j) {
      const n = (s.nom && s.nom[id]) || sc.j[id].nom;
      if (!n) continue;
      const q = p[id];
      if (q[0] > v[0] + v[2] || q[0] < v[0]) continue; // hors de l'image
      const T = sc.vue === 'plein' ? 1.35 : 0.98, lg = n.length * T * 0.3 + 0.2;
      const x = Math.max(v[0] + lg, Math.min(v[0] + v[2] - lg, q[0]));
      const leve = cote && Math.min(q[3], q[5]) < -1.5;
      noms += txt(x, cote ? q[1] + (leve ? 2.75 : -1.5) : q[1] + r * 1.9 + T * 0.85, T, n, cote && !leve ? '#0b1d33' : '#ffffff', cote && !leve ? 'num' : 'num nom');
    }
    if (cote) sur += '<rect y="6" width="22" height="6.9" fill="#0b7fa8" fill-opacity=".25"/><path transform="translate(' + (calme ? 0 : (-(S.tps / 900) % 4.4).toFixed(2)) + ' 0)" d="M0 6q1.1-.35 2.2 0' + 't2.2 0'.repeat(12) + '" fill="none" stroke="#fff" stroke-width=".15"/>';
    if (s.ck) {
      const n = Math.max(0, Math.round(lerp(s.ck[0], s.ck[1], calme ? 1 : Math.min(1, S.t / duree(s))))), w = 3.4, x = v[0] + v[2] - w - 0.5, y = sc.vue === 'plein' ? 17 : v[1] + v[3] - 2.3;
      noms += `<rect x="${x}" y="${y}" width="${w}" height="2.1" rx=".35" fill="#0b1d33"/>` + txt(x + w / 2, y + 1.67, 1.75, n, n <= 5 ? '#ff7a1a' : '#ffd21f', 'ban');
    }
    if (s.ban && (calme || S.t >= (s.banT || 0))) {
      const [f, c] = COUL[s.ban[1]], T = sc.vue === 'plein' ? 2.1 : 1.45, w = s.ban[0].length * T * 0.47 + 1.2, y = sc.vue === 'plein' ? 16.9 : cote ? 10.6 : v[1] + v[3] - 2.2;
      // vue de côté : à droite, pour laisser voir les jambes
      const x = cote ? v[2] - 0.6 - w / 2 : v[0] + v[2] / 2 - (s.ck ? 1.8 : 0);
      const g = calme ? 1 : Math.min(1, 0.7 + (S.t - (s.banT || 0)) / 400);
      noms += `<g transform="translate(${x} ${y + T * 0.67}) scale(${g})"><rect x="${-w / 2}" y="${-T * 0.67}" width="${w}" height="${T * 1.35}" rx=".4" fill="${f}"/>${txt(0, T * 0.36, T, s.ban[0], c, 'ban')}</g>`;
    }
    $('dessous').innerHTML = sous; $('dessus').innerHTML = sur; $('noms').innerHTML = noms;
  }
  function avance(dt) {
    S.tps += dt; S.t += dt;
    const s = S.pas[S.i], fin = S.attend ? S.arret - 1 : S.pas.length - 1;
    if (s.devoile) S.devoile = true;
    if (S.t >= duree(s) && S.i < fin) { S.i++; S.t = 0; }
    dessine(dt);
  }

  // ───── Partie ─────
  const scores = { ...DEJA };
  let partie = null; // { serie, qs, n, bons, fautes }
  const NOMBRE = 10, SERIES = [1, 2, 3, 4, 5];
  const envoie = (m) => {
    const t = JSON.stringify({ slimQuiz: 1, ...m });
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(t); else if (window.parent !== window) window.parent.postMessage(t, '*');
  };
  const pied = (h) => ($('bas').innerHTML = h);
  function accueil() {
    partie = null;
    const suivante = SERIES.find((n) => scores[n] === undefined), total = SERIES.filter((n) => scores[n] !== undefined).length;
    $('app').className = 'accueil';
    $('tete').innerHTML = '';
    monte({ vue: 'demi', b: 'a3', j: jeu33(), av: [{ b: 'a4', tw: 900, ms: 1700 }, { b: 'a5', tw: 900, ms: 1700 }, { b: 'a4', tw: 900, ms: 1500 }, { b: 'a3', tw: 900, ms: 1500 }, { b: 'a2', tw: 900, ms: 1700 }, { b: 'a1', tw: 900, ms: 1700 }, { b: 'a2', tw: 900, ms: 1500 }, { b: 'a3', tw: 900, ms: 1700 }], ap: [] });
    S.boucle = true;
    $('texte').innerHTML = `<h1 tabindex="-1">Quiz water-polo</h1><p class="intro">10 questions animées par série : le règlement, la stratégie et les postes.${total ? ` <b>${total} série${total > 1 ? 's' : ''} sur 5.</b>` : ''}</p>
      <div class="series">${SERIES.map((n) => `<button data-serie="${n}" class="${scores[n] !== undefined ? 'faite' : n === suivante ? 'suite' : ''}"><b>Série ${n}</b><span>${scores[n] !== undefined ? `${scores[n]} / 10` : n === suivante ? 'À jouer' : 'Nouvelle'}</span></button>`).join('')}</div>
      <p class="src">Règles d’après le règlement publié par la FFN (8 octobre 2025). Chez les plus jeunes, certaines règles sont adaptées : demande à ton entraîneur.</p>`;
    pied(`<button class="go" data-serie="${suivante || 1}">${suivante ? `Jouer la série ${suivante}` : 'Rejouer la série 1'}</button>`);
  }
  function lance(serie) {
    partie = { serie, qs: melange(Q.filter((q) => q.serie === serie)).map((q) => ({ ...q, ordre: melange([0, 1, 2]) })), n: 0, rep: [] };
    question();
  }
  function question() {
    const q = partie.qs[partie.n];
    $('app').className = 'question';
    $('tete').innerHTML = `<button id="sortir" aria-label="Quitter la série">✕</button><div id="barre" role="img" aria-label="Question ${partie.n + 1} sur ${NOMBRE}">${partie.qs.map((_, i) => `<i class="${i < partie.n ? (partie.rep[i] ? 'on' : 'ko') : i === partie.n ? 'ici' : ''}"></i>`).join('')}</div><b>${partie.n + 1}/${NOMBRE}</b>`;
    monte(q.sc);
    S.attend = true;
    $('texte').innerHTML = `<p class="theme ${q.th}">${THEMES[q.th]}</p><h1 tabindex="-1">${q.q}</h1><div class="choix">${q.ordre.map((k, i) => `<button data-k="${k}"><i>${'ABC'[i]}</i><span>${q.r[k]}</span></button>`).join('')}</div>`;
    $('texte').scrollTop = 0;
    pied('<p>Choisis ta réponse</p>');
    $('texte').querySelector('h1').focus({ preventScroll: true });
  }
  function repond(k) {
    const q = partie.qs[partie.n];
    if (partie.rep.length > partie.n) return;
    const bon = k === 0;
    partie.rep.push(bon);
    for (const b of $('texte').querySelectorAll('[data-k]')) { const n = +b.dataset.k; b.disabled = true; b.className = n === 0 ? 'bon' : n === k ? 'faux' : 'non'; if (n === 0) b.firstChild.textContent = '✓'; else if (n === k) b.firstChild.textContent = '✕'; }
    $('barre').children[partie.n].className = bon ? 'on' : 'ko';
    $('texte').insertAdjacentHTML('beforeend', `<div class="exp" role="status"><b>${bon ? 'Bravo !' : 'Pas tout à fait.'}</b> ${q.exp}<p class="src">${q.src}</p></div>`);
    pied(`<button id="revoir">↻ Revoir</button><button class="go" id="suite">${partie.n === NOMBRE - 1 ? 'Voir mon score' : 'Question suivante'}</button>`);
    // la réponse se joue tout de suite, à partir de la situation montrée
    S.attend = false; S.i = S.arret; S.t = 0;
    $('texte').querySelector('.exp').scrollIntoView({ block: 'nearest', behavior: calme ? 'auto' : 'smooth' });
  }
  function resultat() {
    const { serie, qs, rep } = partie, n = rep.filter(Boolean).length, rate = qs.filter((_, i) => !rep[i]);
    scores[serie] = Math.max(n, scores[serie] || 0);
    envoie({ serie, score: n });
    const suite = SERIES.find((x) => scores[x] === undefined);
    $('app').className = 'resultat';
    $('tete').innerHTML = '';
    $('scene').innerHTML = ''; S = null;
    $('texte').innerHTML = `<p class="theme">Série ${serie} terminée</p><p class="score" aria-label="${n} bonnes réponses sur 10"><b>${n}</b><span>/ 10</span></p><div class="ballons" aria-hidden="true">${rep.map((b, i) => `<svg viewBox="-1.2 -1.2 2.4 2.4" class="${b ? 'on' : ''}" style="animation-delay:${i * 90}ms">${ballonSvg}</svg>`).join('')}</div>
      <h1 tabindex="-1">${n === 10 ? 'Sans faute !' : n >= 7 ? 'Très solide.' : n >= 4 ? 'Bon début.' : 'On apprend en jouant.'}</h1>
      ${rate.length ? `<p class="intro">À revoir avant de rejouer :</p><ul class="revoir">${rate.map((q) => `<li><b>${q.q}</b><span>${q.r[0]}</span></li>`).join('')}</ul>` : '<p class="intro">Tu peux expliquer ces règles à un coéquipier.</p>'}`;
    $('texte').scrollTop = 0;
    pied(`<button data-serie="${serie}">Rejouer</button><button class="go" ${suite ? `data-serie="${suite}"` : 'data-accueil="1"'}>${suite ? `Jouer la série ${suite}` : 'Choisir une série'}</button>`);
  }

  $('app').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) { if (ev.target.closest('#scene') && partie && S) { S.i = 0; S.t = 0; S.devoile = false; } return; } // toucher l'image : revoir l'action
    if (b.dataset.serie) lance(+b.dataset.serie);
    else if (b.dataset.k) repond(+b.dataset.k);
    else if (b.dataset.accueil || b.id === 'sortir') accueil();
    else if (b.id === 'revoir') { S.i = 0; S.t = 0; S.devoile = false; }
    else if (b.id === 'suite') { partie.n++; if (partie.n < NOMBRE) question(); else resultat(); }
  });

  let avant = 0;
  function image(m) {
    const dt = Math.min(60, m - avant); avant = m;
    if (S && !S.fige) {
      if (S.boucle && S.i === S.pas.length - 1 && S.t >= duree(S.pas[S.i]) - 1) { S.i = 0; S.t = 0; }
      avance(dt);
    }
    requestAnimationFrame(image);
  }
  // pour les essais automatiques : montrer une question, figer une étape à un instant donné
  window.quizTest = {
    Q, repond, lance, accueil, partie: () => partie,
    fige: (id, i, t) => { const q = Q.find((x) => x.id === id); $('app').className = 'question'; monte(q.sc); const n = q.sc.av.length + q.sc.ap.length; for (let x = 0; x <= Math.min(i, n - 1); x++) { S.i = x; if (S.pas[x].devoile) S.devoile = true; const f = x === i && t !== undefined ? t : duree(S.pas[x]); for (S.t = 0; S.t < f; S.t += 40) { S.tps += 40; dessine(40); } S.t = f; dessine(40); } S.fige = true; return n; },
  };
  // ───── Une seule question, ouverte par un lien (page /question/<id>/ du site) ─────
  // Remplace le démarrage du quiz (scripts/build-questions.js). Aucun score, aucun stockage, aucun nom, aucun envoi.
  partie = { serie: 0, qs: [{ ...Q[0], ordre: melange([0, 1, 2]) }], n: 0, rep: [] };
  question();
  $('tete').innerHTML = '<a class="marque" href="/">SLIM<span>BOARD</span></a><b>Question water-polo</b><div id="barre" hidden><i></i></div>';
  // ce qui part dans le message : la question et son lien, jamais la réponse donnée
  const message = () => `🤽 À toi de jouer : ${Q[0].q}`;
  // partage du téléphone, sinon copie, sinon texte à sélectionner (le navigateur d'Instagram peut refuser les deux premiers)
  async function partage(b) {
    const url = document.querySelector('link[rel=canonical]').href, texte = `${message()}\n👉 ${url}`;
    if (navigator.share) { try { await navigator.share({ text: message(), url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(texte); b.textContent = 'Message copié !'; return; } catch (e) { /* copie refusée */ }
    if (!$('acopier')) $('texte').insertAdjacentHTML('beforeend', '<label class="acopier" for="acopier">Copie ce message et colle-le dans ton groupe :</label><textarea id="acopier" readonly rows="4"></textarea>');
    $('acopier').value = texte; $('acopier').focus(); $('acopier').select(); $('acopier').scrollIntoView({ block: 'end' });
  }
  // passe après le clic du moteur (même élément) : la réponse est déjà affichée
  $('app').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (b && b.dataset.k) {
      pied('<button class="go" id="envoyer">Envoyer à mon équipe</button><a class="coach" href="/demo/#entraineur"><span>Entraîneur ?</span><span>Crée ta tactique</span></a>');
      $('texte').insertAdjacentHTML('beforeend', `<p class="suites"><button id="revoir">↻ Revoir</button><a href="../${APRES}/">Une autre question</a></p><p class="src">Aucun compte, rien n’est enregistré par le quiz. <a href="/confidentialite.html">Confidentialité</a></p>`);
    } else if (b && b.id === 'envoyer') partage(b);
  });
  requestAnimationFrame(image);
}
