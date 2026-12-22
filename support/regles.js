// Site support de SlimBoard : règles pures (sans page ni réseau). Essais : node tests/support-web.test.js
// abonnements.js et clients.js viennent de l'application : scripts/build-support.sh les copie à côté de ce fichier.
import { ETATS, joursTexte } from './abonnements.js';
import { aRelancer } from './clients.js';

export const CLUB_K = 'waterpolo-tactique/club/v1';
export const JOURS_ESSAI = 42; // 6 semaines, durée annoncée aux clubs

const pad = (n) => String(n).padStart(2, '0');
// Jour civil local (et non UTC : après minuit, l'essai doit partir du bon jour).
export const isoLocal = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dansIso = (n, maintenant = new Date()) => isoLocal(new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + n));

// Un essai = offre ouverte, période « offert », avec une date de fin.
export const enEssai = (l) => l.plan !== 'free' && l.periode === 'offert' && !!l.fin;
// Un abonnement payant ne doit jamais être remplacé par un essai.
export const estPayant = (l) => l.plan !== 'free' && l.periode !== 'offert';

// Réunit les trois listes du serveur, une ligne par club.
export function fusionner(clients, abonnements, acces) {
  const abo = new Map((abonnements || []).map((x) => [x.club_id, x]));
  const acc = new Map((acces || []).map((x) => [x.club_id, x]));
  return (clients || []).map((c) => {
    const a = abo.get(c.club_id) || {};
    const x = acc.get(c.club_id) || {};
    return { ...c, plan: a.plan || c.plan, periode: a.periode || 'offert', debut: a.debut || null, fin: a.fin || null, jours_restants: a.jours_restants ?? null, etat: a.etat || c.etat_abo, statut_abo: a.statut || 'actif', montant_cents: a.montant_cents ?? null, note_abo: a.note || null, acces_jusqua: x.access_until || null };
  });
}

export function offreTexte(l) {
  if (enEssai(l)) return l.jours_restants < 0 ? { texte: `Essai terminé depuis ${-l.jours_restants} j`, ton: 'danger' } : { texte: l.jours_restants === 0 ? "Essai : dernier jour" : `Essai : ${joursTexte(l.jours_restants)}`, ton: l.jours_restants <= 7 ? 'warn' : 'info' };
  const e = ETATS[l.etat] || ETATS.gratuit;
  return { texte: e.label, ton: e.ton };
}

export const accesOuvert = (l, maintenant = Date.now()) => !!l.acces_jusqua && new Date(l.acces_jusqua).getTime() > maintenant;
export const essaiASuivre = (l) => enEssai(l) && l.jours_restants <= 7;

export const FILTRES = [
  { id: 'tous', label: 'Tous', garde: () => true },
  { id: 'agir', label: 'À traiter', garde: (l) => accesOuvert(l) || aRelancer(l) || essaiASuivre(l) },
  { id: 'essais', label: 'Essais', garde: enEssai },
  { id: 'contact', label: 'Sans téléphone', garde: (l) => !l.contact_tel },
];

const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// Ordre : accès ouvert (le club attend), relance due, essai qui finit, puis le nom.
const rang = (l) => (accesOuvert(l) ? 0 : aRelancer(l) ? 1 : essaiASuivre(l) ? 2 : 3);
export function visibles(lignes, filtre = 'tous', recherche = '') {
  const f = FILTRES.find((x) => x.id === filtre) || FILTRES[0];
  const q = norm(recherche).trim();
  return (lignes || [])
    .filter(f.garde)
    .filter((l) => !q || [l.club_name, l.owner_email, l.contact_nom, l.contact_email, l.contact_tel].some((v) => norm(v).includes(q)))
    .sort((a, b) => rang(a) - rang(b) || String(a.club_name || '').localeCompare(String(b.club_name || ''), 'fr'));
}

// ---------- Contrôle d'un club (seulement quand son responsable a ouvert l'accès) ----------
const octets = (v) => new TextEncoder().encode(typeof v === 'string' ? v : JSON.stringify(v ?? null)).length;
export const poids = (n) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} Ko` : `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`);

function poidsImages(v) {
  if (typeof v === 'string') return v.startsWith('data:image/') ? v.length : 0;
  if (Array.isArray(v)) return v.reduce((s, x) => s + poidsImages(x), 0);
  if (v && typeof v === 'object') return Object.values(v).reduce((s, x) => s + poidsImages(x), 0);
  return 0;
}

// Renvoie des nombres et des constats : aucun nom ni aucune donnée de joueur ne sort d'ici.
export function analyserClub(data, membres) {
  const club = (data && data[CLUB_K]) || {};
  const joueurs = Array.isArray(club.players) ? club.players : [];
  const equipes = Array.isArray(club.groups) ? club.groups : [];
  const ids = new Set(joueurs.map((p) => p.id));
  const idsEquipes = new Set(equipes.map((g) => g.id));
  const liste = membres || [];
  const total = octets(data);
  const images = poidsImages(data);
  const constats = [];
  const n = (k, un, plusieurs) => `${k} ${k > 1 ? plusieurs : un}`;
  if (total > 2 * 1024 * 1024) constats.push({ ton: 'warn', texte: `Club lourd (${poids(total)}, dont ${poids(images)} de photos) : l'ouverture peut être lente.` });
  const sansEquipe = equipes.length ? joueurs.filter((p) => !(p.groups || []).some((g) => idsEquipes.has(g))).length : 0;
  if (sansEquipe) constats.push({ ton: 'warn', texte: `${n(sansEquipe, "joueur n'est", 'joueurs ne sont')} dans aucune équipe : invisible pour un entraîneur limité à une équipe.` });
  const perdus = liste.filter((m) => (m.player_ids || []).length && !(m.player_ids || []).some((id) => ids.has(id))).length;
  if (perdus) constats.push({ ton: 'danger', texte: `${n(perdus, 'compte est relié', 'comptes sont reliés')} à une fiche joueur introuvable : l'espace correspondant est vide. Le club doit refaire une invitation.` });
  const coachs = liste.filter((m) => (m.role === 'coach' || m.role === 'assistant') && !m.all_teams && !(m.team_ids || []).some((g) => idsEquipes.has(g))).length;
  if (coachs) constats.push({ ton: 'danger', texte: `${n(coachs, "membre de l'encadrement n'a", "membres de l'encadrement n'ont")} aucune équipe : l'appli leur paraît vide. Le responsable leur attribue une équipe dans Membres.` });
  if (!joueurs.length) constats.push({ ton: 'warn', texte: "Aucun joueur en ligne : le club n'a rien saisi, ou ses saisies sont restées sur l'appareil." });
  if (!constats.length) constats.push({ ton: 'success', texte: 'Rien d’anormal dans les données en ligne.' });
  return { joueurs: joueurs.length, equipes: equipes.length, membres: liste.length, evenements: (club.events || []).length, total, images, constats };
}

export const ROLES = { owner: 'Compte du club', coach: 'Entraîneur', assistant: 'Adjoint', player: 'Joueur', parent: 'Parent' };

export function etatCode(inv, maintenant = Date.now()) {
  if (inv.used_at) return { texte: 'déjà utilisé', ton: 'muted', valable: false };
  if (new Date(inv.expires_at).getTime() <= maintenant) return { texte: 'expiré', ton: 'danger', valable: false };
  return { texte: 'valable', ton: 'success', valable: true };
}

// ---------- Messages prêts à envoyer au club ----------
const APP = 'https://slimboard.fr/app/';
export const PANNES = [
  {
    id: 'acces', titre: "J'ai besoin de voir le club",
    texte: `Bonjour,\n\nPour que je puisse t'aider, ouvre-moi l'accès à ton club :\n1. Va sur ${APP} et connecte-toi avec le compte du club.\n2. Ouvre Compte, puis « Plus d'options ».\n3. Dans « Accès du support SlimBoard », touche « Ouvrir l'accès pour 24 h ».\n\nL'accès se referme tout seul, et tu peux le refermer avant. Tu vois dans le journal quand je l'ouvre.\n\nSlim`,
  },
  {
    id: 'code', titre: 'Le code de connexion n’arrive pas',
    texte: `Bonjour,\n\nPour recevoir ton code de connexion :\n1. Vérifie que l'adresse est bien celle de ton compte, sans faute de frappe.\n2. Regarde dans les courriers indésirables.\n3. Demande un seul nouveau code, attends quelques minutes, et utilise le dernier reçu.\n\nSi rien n'arrive, réponds-moi avec l'adresse utilisée et l'heure de ta demande. Ne m'envoie jamais le code.\n\nSlim`,
  },
  {
    id: 'maj', titre: 'Mise à jour demandée ou page bloquée',
    texte: `Bonjour,\n\nN'efface pas les données du navigateur et ne désinstalle pas l'appli : des saisies peuvent encore être sur ton appareil.\n1. Ferme tous les onglets SlimBoard.\n2. Rouvre un seul onglet sur ${APP}\n3. Si un bandeau propose « Recharger », touche-le.\n\nSi ça bloque encore, envoie-moi une photo de l'écran.\n\nSlim`,
  },
  {
    id: 'verrou', titre: '« Appareil verrouillé »',
    texte: `Bonjour,\n\nTes données ne sont pas effacées. L'appareil attend le compte qui a servi à les saisir.\n1. Reconnecte-toi avec cette même adresse, pas une autre.\n2. Ne désinstalle pas l'appli et n'efface pas ses données.\n\nSi tu ne sais plus quelle adresse c'était, ou si le message reste, envoie-moi une photo de l'écran.\n\nSlim`,
  },
];
