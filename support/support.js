// Site support de SlimBoard (ordinateur d'abord) : séparé de l'application, sans copie locale ni synchronisation.
import * as api from './api.js';
import { PLAN_LABEL, dateFr } from './abonnements.js';
import { RELATIONS, SANTE, TYPES_ECHANGE, depuis, relanceTexte, verifierFiche } from './clients.js';
import { FILTRES, JOURS_ESSAI, PANNES, ROLES, accesOuvert, analyserClub, dansIso, enEssai, estPayant, etatCode, fusionner, offreTexte, poids, visibles } from './regles.js';

const page = document.getElementById('page');
// Textes venus du serveur : toujours posés en texte, jamais en HTML.
function h(nom, props, ...enfants) {
  const e = document.createElement(nom);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...enfants.flat().filter((x) => x != null && x !== false));
  return e;
}
const msg = (e) => (e && e.message) || String(e);
let minuterie;
function taire() {
  document.querySelector('.etat')?.remove();
  clearTimeout(minuterie);
}
function dire(texte, mal) {
  taire();
  document.body.append(h('div', { class: `etat${mal ? ' mal' : ''}`, role: mal ? 'alert' : 'status' }, texte));
  minuterie = setTimeout(taire, mal ? 9000 : 4000);
}
// Bouton d'action : bloqué pendant l'envoi, erreur affichée.
const bouton = (label, action, props = {}) =>
  h('button', { type: 'button', ...props, onclick: async (ev) => {
    const b = ev.currentTarget;
    b.disabled = true;
    try {
      await action();
    } catch (e) {
      dire(msg(e), true);
    } finally {
      b.disabled = false;
    }
  } }, label);
const ton = (t, texte) => h('span', { class: `ton t-${t}` }, texte);
const copier = async (texte) => {
  try {
    await navigator.clipboard.writeText(texte);
    dire('Message copié.');
  } catch (e) {
    dire('Copie refusée par le navigateur : sélectionne le texte et copie-le.', true);
  }
};
const heure = (iso) => new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

const etat = { lignes: [], choisi: null, onglet: 'contact', filtre: 'tous', recherche: '', vu: null };
const ligne = () => etat.lignes.find((l) => l.club_id === etat.choisi);

// ---------- Connexion ----------
function ecranConnexion(info) {
  clearInterval(veille);
  Object.assign(etat, { lignes: [], choisi: null, vu: null });
  const email = h('input', { type: 'email', autocomplete: 'email', required: true });
  const code = h('input', { inputmode: 'numeric', autocomplete: 'one-time-code' });
  const suite = h('div', { hidden: true },
    h('label', {}, 'Code reçu par mail', code),
    bouton('Entrer', async () => {
      if (!code.value.trim()) throw new Error('Saisis le code reçu par mail.');
      await api.validerCode(email.value, code.value);
      await entrer();
    }, { class: 'fort' }));
  page.replaceChildren(h('main', { class: 'entree' },
    h('h1', {}, 'Support SlimBoard'),
    h('p', { class: 'gris' }, info || 'Réservé au support. Les clubs se connectent sur slimboard.fr/app.'),
    h('label', {}, 'Adresse du compte support', email),
    bouton('Recevoir le code', async () => {
      if (!email.checkValidity()) throw new Error('Adresse mail illisible.');
      await api.demanderCode(email.value);
      suite.hidden = false;
      code.focus();
      dire('Code demandé. Regarde aussi dans les indésirables.');
    }),
    suite));
}
async function entrer() {
  if (!(await api.rpc('is_support'))) {
    await api.deconnecter();
    return ecranConnexion("Ce compte n'est pas un compte support.");
  }
  await charger();
  dessiner();
  clearInterval(veille);
  veille = setInterval(surveiller, 30000);
}

// ---------- Données ----------
let veille;
async function charger() {
  const [clients, abos, acces] = await Promise.all([api.rpc('support_clients'), api.rpc('support_subscriptions'), api.rpc('support_clubs')]);
  etat.lignes = fusionner(clients, abos, acces);
}
// Le club attend une réponse du support : seul l'état des accès est relu (petite réponse, pas les données des clubs).
async function surveiller() {
  if (document.hidden || etat.onglet !== 'depannage' || !ligne() || !api.compte()) return;
  try {
    const l = ligne();
    const avant = accesOuvert(l);
    await relireAcces();
    if (accesOuvert(ligne()) !== avant) {
      if (avant) etat.vu = null; // accès refermé : ce qui était affiché disparaît
      dessiner();
    }
  } catch (e) {}
}
async function relireAcces() {
  const acces = new Map((await api.rpc('support_clubs')).map((x) => [x.club_id, x.access_until || null]));
  etat.lignes = etat.lignes.map((l) => ({ ...l, acces_jusqua: acces.get(l.club_id) || null }));
}
async function recharger(texte) {
  await charger();
  dessiner();
  if (texte) dire(texte);
}

// ---------- Écran principal ----------
function dessiner() {
  taire(); // le message d'une action précédente ne reste pas sur un autre écran
  const zone = h('div');
  const remplir = () => {
    const v = visibles(etat.lignes, etat.filtre, etat.recherche);
    zone.replaceChildren(...(v.length ? v.map(carte) : [h('p', { class: 'vide' }, 'Aucun club ici.')]));
  };
  remplir();
  const position = page.querySelector('.liste')?.scrollTop || 0;
  page.replaceChildren(
    h('header', { class: 'haut' }, h('h1', {}, 'Support SlimBoard'), h('span', {}, api.compte()),
      bouton('Actualiser', () => recharger('À jour.')),
      bouton('Se déconnecter', async () => { await api.deconnecter(); ecranConnexion(); })),
    h('div', { class: `cadre${ligne() ? ' ouvert' : ''}` },
      h('nav', { class: 'liste', 'aria-label': 'Clubs' },
        h('input', { type: 'search', placeholder: 'Club, nom, mail, téléphone', 'aria-label': 'Rechercher un club', value: etat.recherche, oninput: (e) => { etat.recherche = e.target.value; remplir(); } }),
        h('div', { class: 'puces' }, FILTRES.map((f) => h('button', { type: 'button', 'aria-pressed': String(etat.filtre === f.id), onclick: () => { etat.filtre = f.id; dessiner(); } }, `${f.label} (${etat.lignes.filter(f.garde).length})`))),
        zone),
      h('main', { class: 'fiche' }, ligne() ? fiche(ligne()) : h('p', { class: 'vide' }, 'Choisis un club dans la liste.'))));
  page.querySelector('.liste').scrollTop = position;
}
function carte(l) {
  const o = offreTexte(l);
  const relance = relanceTexte(l.jours_avant_relance);
  return h('button', { type: 'button', class: 'club', 'aria-current': l.club_id === etat.choisi ? 'true' : null, onclick: () => { if (etat.choisi !== l.club_id) etat.vu = null; etat.choisi = l.club_id; dessiner(); } },
    h('b', {}, l.club_name),
    h('small', {}, [l.contact_nom, l.contact_tel || 'téléphone manquant'].filter(Boolean).join(' · ')),
    accesOuvert(l) && ton('success', 'Accès ouvert'), ton(o.ton, o.texte), relance && l.jours_avant_relance <= 0 && ton('danger', relance));
}
const ONGLETS = [['contact', 'Contact et essai'], ['depannage', 'Dépannage'], ['echanges', 'Échanges']];
function fiche(l) {
  const s = SANTE[l.sante] || SANTE.jamais;
  return [
    h('button', { type: 'button', class: 'retour', onclick: () => { etat.choisi = null; etat.vu = null; dessiner(); } }, '← Tous les clubs'),
    h('h2', {}, l.club_name),
    h('p', { class: 'gris' }, `Compte du club : ${l.owner_email || 'inconnu'} · créé le ${dateFr(l.club_created)}`),
    h('p', { class: 'gris' }, `${s.label} · dernière connexion ${depuis(l.derniere_connexion)} · données modifiées ${depuis(l.derniere_modif)} · ${l.members} membre${l.members > 1 ? 's' : ''}`),
    h('div', { class: 'onglets', role: 'tablist' }, ONGLETS.map(([id, nom]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(etat.onglet === id), onclick: () => { etat.onglet = id; dessiner(); } }, nom))),
    ...(etat.onglet === 'depannage' ? depannage(l) : etat.onglet === 'echanges' ? echanges(l) : contact(l)),
  ];
}

// ---------- Contact, relance et essai ----------
const valeursFiche = (l, changes) => ({ p_club: l.club_id, p_relation: l.relation_choisie ? l.relation : null, p_contact_nom: l.contact_nom, p_contact_tel: l.contact_tel, p_contact_email: l.contact_email, p_prochaine_action: l.prochaine_action, p_relance_le: l.relance_le, ...changes });
function contact(l) {
  const nom = h('input', { value: l.contact_nom || '', maxlength: 120, autocomplete: 'off' });
  const tel = h('input', { type: 'tel', value: l.contact_tel || '', maxlength: 40, autocomplete: 'off' });
  const mail = h('input', { type: 'email', value: l.contact_email || '', maxlength: 200, autocomplete: 'off', placeholder: l.owner_email || '' });
  const rel = h('select', {}, h('option', { value: '' }, `Automatique${l.relation_choisie ? '' : ` (${(RELATIONS[l.relation] || RELATIONS.prospect).label})`}`), Object.entries(RELATIONS).map(([k, v]) => h('option', { value: k }, v.label)));
  rel.value = l.relation_choisie ? l.relation : '';
  const action = h('input', { value: l.prochaine_action || '', maxlength: 300, placeholder: "ex. l'appeler avant la fin de l'essai" });
  const date = h('input', { type: 'date', value: l.relance_le || '' });
  const adresse = l.contact_email || l.owner_email;
  return [
    h('section', { class: 'bloc' }, h('h3', {}, 'Coordonnées du responsable'),
      h('div', { class: 'grille' }, h('label', {}, 'Nom', nom), h('label', {}, 'Téléphone', tel), h('label', {}, 'Mail', mail)),
      h('div', { class: 'grille' }, h('label', {}, 'Relation', rel), h('label', {}, 'À faire', action), h('label', {}, 'Le', date)),
      h('div', { class: 'rang' },
        bouton('Enregistrer', async () => {
          const v = verifierFiche({ relation: rel.value || null, contactNom: nom.value, contactTel: tel.value, contactEmail: mail.value, prochaineAction: action.value, relanceLe: date.value });
          if (v.erreur) throw new Error(v.erreur);
          await api.rpc('support_set_client', { p_club: l.club_id, ...v.valeurs });
          await recharger('Coordonnées enregistrées.');
        }, { class: 'fort' }),
        l.contact_tel && h('a', { class: 'lien', href: `tel:${l.contact_tel.replace(/[^+\d]/g, '')}` }, 'Appeler'),
        adresse && h('a', { class: 'lien', href: `mailto:${encodeURIComponent(adresse)}` }, 'Écrire un mail'),
        h('button', { type: 'button', onclick: () => { etat.onglet = 'echanges'; dessiner(); } }, "Noter l'échange"))),
    essai(l),
  ];
}
function essai(l) {
  const o = offreTexte(l);
  const titre = h('h3', {}, 'Essai gratuit');
  if (estPayant(l)) return h('section', { class: 'bloc' }, titre, h('p', {}, ton(o.ton, o.texte), ` Offre ${PLAN_LABEL[l.plan]}, fin le ${dateFr(l.fin)}.`), h('p', { class: 'gris' }, "Ce club a un abonnement : l'essai n'est pas proposé."));
  const actif = enEssai(l);
  const fin = h('input', { type: 'date', min: dansIso(0), value: actif ? l.fin : dansIso(JOURS_ESSAI) });
  const envoyer = async (plan, dateFin, texte) => {
    await api.rpc('support_set_subscription', { p_club: l.club_id, p_plan: plan, p_periode: 'offert', p_debut: plan === 'free' ? null : (actif && l.debut) || dansIso(0), p_fin: dateFin, p_statut: 'actif', p_montant_cents: null, p_note: l.note_abo });
    let suite = '';
    if (plan !== 'free' && l.relation !== 'essai')
      await api.rpc('support_set_client', valeursFiche(l, { p_relation: 'essai' })).catch(() => (suite = " La relation n'a pas pu passer à « Essai »."));
    await recharger(texte + suite);
  };
  return h('section', { class: 'bloc' }, titre,
    h('p', {}, ton(o.ton, o.texte), actif ? ` Du ${dateFr(l.debut)} au ${dateFr(l.fin)}, offre ${PLAN_LABEL[l.plan]}.` : ` Offre actuelle : ${PLAN_LABEL[l.plan] || l.plan}.`),
    h('div', { class: 'grille' }, h('label', {}, "Dernier jour de l'essai", fin)),
    h('div', { class: 'rang' },
      bouton(actif ? 'Changer la date' : "Démarrer l'essai", async () => {
        if (!fin.value || fin.value < dansIso(0)) throw new Error("Choisis une date de fin à partir d'aujourd'hui.");
        if (!confirm(`Ouvrir l'offre Club à « ${l.club_name} » jusqu'au ${dateFr(fin.value)} ?`)) return;
        await envoyer('club', fin.value, "Essai enregistré.");
      }, { class: 'fort' }),
      actif && bouton('Arrêter et repasser en Gratuit', async () => {
        if (confirm(`Repasser « ${l.club_name} » à l'offre gratuite ? Ses données sont conservées.`)) await envoyer('free', null, 'Le club est repassé en Gratuit.');
      })),
    h('p', { class: 'gris' }, "Rien ne se coupe tout seul à la date de fin : c'est toi qui décides."));
}

// ---------- Dépannage ----------
function depannage(l) {
  const ouvert = accesOuvert(l);
  return [
    h('section', { class: 'bloc' }, h('h3', {}, 'Regarder le club'),
      ouvert
        ? [h('p', {}, ton('success', 'Accès ouvert'), ` jusqu'au ${heure(l.acces_jusqua)}.`),
          h('p', { class: 'gris' }, 'Ton ouverture est inscrite dans le journal du club.'),
          h('div', { class: 'rang' }, bouton(etat.vu ? 'Contrôler de nouveau' : 'Ouvrir et contrôler', () => controler(l), { class: 'fort' }))]
        : [h('p', {}, ton('muted', 'Accès fermé'), " Le responsable doit t'ouvrir l'accès pour 24 h. Envoie-lui le premier message ci-dessous."),
          h('div', { class: 'rang' }, bouton("Vérifier l'accès", async () => { await relireAcces(); dessiner(); if (!accesOuvert(ligne())) dire("L'accès est toujours fermé."); }))]),
    ouvert && etat.vu && etat.vu.club === l.club_id ? resultat(etat.vu) : null,
    h('section', { class: 'bloc' }, h('h3', {}, 'Répondre au club'), ...messages(l)),
  ].filter(Boolean);
}
async function controler(l) {
  await api.rpc('support_open', { p_club: l.club_id });
  const [doc, membres, codes] = await Promise.all([
    api.rpc('club_data_read', { p_club: l.club_id }),
    api.rpc('club_members', { p_club: l.club_id }),
    api.invitations(l.club_id).catch(() => null),
  ]);
  if (etat.choisi !== l.club_id) return; // un autre club a été choisi entre-temps
  // le document complet n'est pas gardé : seulement les nombres et les constats
  etat.vu = { club: l.club_id, a: Date.now(), bilan: analyserClub(doc && doc[0] && doc[0].data, membres), membres, codes };
  dessiner();
}
function resultat({ a, bilan, membres, codes }) {
  return h('section', { class: 'bloc' }, h('h3', {}, `Contrôle de ${new Date(a).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`),
    h('p', { class: 'gris' }, `${[[bilan.joueurs, 'joueur'], [bilan.equipes, 'équipe'], [bilan.evenements, 'événement'], [bilan.membres, 'compte']].map(([n, mot]) => `${n} ${mot}${n > 1 ? 's' : ''}`).join(', ')}, ${poids(bilan.total)}.`),
    bilan.constats.map((c) => h('div', { class: `constat t-${c.ton}` }, c.texte)),
    h('details', {}, h('summary', {}, `Comptes du club (${membres.length})`),
      h('table', {}, h('tr', {}, h('th', {}, 'Adresse'), h('th', {}, 'Rôle'), h('th', {}, 'Depuis')),
        membres.map((m) => h('tr', {}, h('td', {}, m.email || 'sans adresse'), h('td', {}, ROLES[m.role] || m.role), h('td', {}, dateFr(m.created_at)))))),
    h('details', {}, h('summary', {}, codes ? `Codes d'invitation récents (${codes.length})` : "Codes d'invitation : lecture impossible"),
      codes && h('table', {}, h('tr', {}, h('th', {}, 'Code'), h('th', {}, 'Pour'), h('th', {}, 'État'), h('th', {}, 'Limite')),
        codes.map((c) => { const e = etatCode(c); return h('tr', {}, h('td', {}, e.valable ? c.code : `…${c.code.slice(-4)}`), h('td', {}, ROLES[c.role] || c.role), h('td', {}, ton(e.ton, e.texte)), h('td', {}, dateFr(c.expires_at))); })),
      h('p', { class: 'gris' }, 'Seul le compte du club peut créer un nouveau code.')));
}
function messages(l) {
  const zone = h('div', { class: 'message' });
  const adresse = l.contact_email || l.owner_email;
  const lien = adresse && h('a', { class: 'lien' }, 'Écrire dans ma messagerie');
  const choix = h('div', { class: 'puces' });
  let courant;
  const choisir = (p) => {
    courant = p;
    zone.textContent = p.texte;
    if (lien) lien.href = `mailto:${encodeURIComponent(adresse)}?subject=${encodeURIComponent(`Aide SlimBoard : ${l.club_name}`)}&body=${encodeURIComponent(p.texte)}`;
    for (const b of choix.children) b.setAttribute('aria-pressed', String(b.dataset.id === p.id));
  };
  // une fois l'accès ouvert, le demander n'a plus de sens
  const utiles = PANNES.filter((p) => p.id !== 'acces' || !accesOuvert(l));
  choix.append(...utiles.map((p) => h('button', { type: 'button', 'data-id': p.id, onclick: () => choisir(p) }, p.titre)));
  choisir(utiles[0]);
  return [choix, zone, h('div', { class: 'rang' }, bouton('Copier le message', () => copier(courant.texte), { class: 'fort' }), lien)];
}

// ---------- Échanges ----------
function echanges(l) {
  const type = h('select', {}, Object.entries(TYPES_ECHANGE).map(([k, v]) => h('option', { value: k }, v.label)));
  const note = h('textarea', { maxlength: 2000, placeholder: "Ce qui s'est dit, ce qui est prévu" });
  const liste = h('div', {}, h('p', { class: 'gris' }, 'Chargement…'));
  const lire = async () => {
    try {
      const evs = await api.rpc('support_client_events', { p_club: l.club_id });
      liste.replaceChildren(...(evs.length ? [h('table', {}, evs.map((e) => h('tr', {}, h('td', {}, dateFr(e.at)), h('td', {}, (TYPES_ECHANGE[e.type] || TYPES_ECHANGE.note).label), h('td', {}, e.note || ''))))] : [h('p', { class: 'gris' }, 'Aucun échange noté.')]));
    } catch (e) {
      liste.replaceChildren(h('p', { class: 'constat t-danger' }, msg(e)));
    }
  };
  lire();
  return [h('section', { class: 'bloc' }, h('h3', {}, 'Noter un échange'),
    h('div', { class: 'grille' }, h('label', {}, 'Type', type)), h('label', { class: 'grille' }, 'Note', note),
    h('p', { class: 'gris' }, "N'écris ici aucune information sur un joueur."),
    h('div', { class: 'rang' }, bouton('Ajouter', async () => {
      if (!note.value.trim()) throw new Error('Écris la note.');
      await api.rpc('support_add_client_event', { p_club: l.club_id, p_type: type.value, p_note: note.value.trim() });
      note.value = '';
      await lire();
      dire('Échange noté.');
    }, { class: 'fort' }))),
  h('section', { class: 'bloc' }, h('h3', {}, 'Historique'), liste)];
}

// Une page étrangère ne doit pas pouvoir afficher le support dans un cadre et piéger les clics.
if (window.top !== window.self) page.replaceChildren(h('p', { class: 'vide' }, 'Ouvre le support dans son propre onglet.'));
else {
  api.quandSessionFinie(() => ecranConnexion('Session terminée : reconnecte-toi.'));
  if (api.reprendre()) entrer().catch((e) => (api.compte() ? (page.replaceChildren(h('div', { class: 'vide' }, h('p', {}, msg(e)), bouton('Réessayer', entrer))), null) : ecranConnexion(msg(e))));
  else ecranConnexion();
}
