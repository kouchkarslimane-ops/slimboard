// Suivi des abonnements des clubs (écran support) : règles pures, sans React ni réseau.
// Les lignes viennent de support_subscriptions() (migration 36).

export const PLAN_LABEL = { free: 'Gratuit', coach: 'Entraîneur Pro', club: 'Club' };
export const PERIODE_LABEL = { offert: 'Offert', mensuel: 'Mensuel', annuel: 'Annuel' };

// Prix affichés dans l'appli (Club.js, OffersList), en centimes : proposés par défaut à la saisie.
export const PRIX = { coach: { mensuel: 499, annuel: 3900 }, club: { mensuel: 1999, annuel: 17900 } };
export const prixConseille = (plan, periode) => (PRIX[plan] && PRIX[plan][periode]) ?? null;

// États calculés par le serveur (_subscription_state) : libellé, ton (couleur) et ordre d'urgence.
export const ETATS = {
  expire: { label: 'Expiré', ton: 'danger', ordre: 0 },
  bientot: { label: 'Expire bientôt', ton: 'warn', ordre: 1 },
  resilie: { label: 'Résilié', ton: 'warn', ordre: 2 },
  actif: { label: 'Actif', ton: 'success', ordre: 3 },
  offert: { label: 'Offert', ton: 'info', ordre: 4 },
  gratuit: { label: 'Gratuit', ton: 'muted', ordre: 5 },
};

export const FILTRES = [
  { id: 'tous', label: 'Tous', garde: () => true },
  { id: 'attention', label: 'À surveiller', garde: (r) => ['expire', 'bientot', 'resilie'].includes(r.etat) },
  { id: 'payants', label: 'Payants', garde: (r) => ['actif', 'bientot', 'resilie'].includes(r.etat) },
  { id: 'offerts', label: 'Offerts', garde: (r) => r.etat === 'offert' },
  { id: 'gratuits', label: 'Gratuits', garde: (r) => r.etat === 'gratuit' },
  { id: 'testeurs', label: 'Testeurs', garde: (r) => !!r.testeur },
];

const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Filtre + recherche (nom du club ou adresse), puis tri : le plus urgent d'abord, puis la date de fin la plus proche, puis le nom.
export function lignesVisibles(rows, filtre = 'tous', recherche = '') {
  const f = FILTRES.find((x) => x.id === filtre) || FILTRES[0];
  const q = norm(recherche).trim();
  return (rows || [])
    .filter(f.garde)
    .filter((r) => !q || norm(r.club_name).includes(q) || norm(r.owner_email).includes(q))
    .slice()
    .sort((a, b) => {
      const oa = (ETATS[a.etat] || ETATS.gratuit).ordre, ob = (ETATS[b.etat] || ETATS.gratuit).ordre;
      if (oa !== ob) return oa - ob;
      const ja = a.jours_restants ?? Infinity, jb = b.jours_restants ?? Infinity;
      if (ja !== jb) return ja - jb;
      return String(a.club_name || '').localeCompare(String(b.club_name || ''), 'fr');
    });
}

// Compteurs du haut de l'écran.
export function resume(rows) {
  const r = rows || [];
  const n = (k) => r.filter((x) => x.etat === k).length;
  const payants = r.filter((x) => ['actif', 'bientot', 'resilie'].includes(x.etat));
  // revenu mensuel estimé : mensuel tel quel, annuel / 12
  const mensuel = payants.reduce((s, x) => s + (x.montant_cents ? (x.periode === 'annuel' ? x.montant_cents / 12 : x.montant_cents) : 0), 0);
  return { total: r.length, payants: payants.length, offerts: n('offert'), gratuits: n('gratuit'), attention: n('expire') + n('bientot') + n('resilie'), testeurs: r.filter((x) => x.testeur).length, mensuelCents: Math.round(mensuel) };
}

export const euros = (cents) => (cents == null ? '—' : (cents / 100).toLocaleString('fr-FR', { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 }) + ' €');

// « 2026-12-31 » → « 31/12/2026 » ; et l'inverse pour la saisie (accepte 31/12/2026 ou 2026-12-31).
export const dateFr = (iso) => {
  if (!iso) return '—';
  const [y, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
};
export function dateIso(saisie) {
  const s = String(saisie || '').trim();
  if (!s) return null;
  let y, m, d;
  let k = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (k) [, d, m, y] = k;
  else if ((k = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) [, y, m, d] = k;
  else return undefined; // illisible
  const dt = new Date(Date.UTC(+y, +m - 1, +d));
  if (dt.getUTCFullYear() !== +y || dt.getUTCMonth() !== +m - 1 || dt.getUTCDate() !== +d) return undefined;
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

// Fin proposée à partir du début : +1 mois ou +1 an (jour gardé, borné à la fin du mois).
export function finProposee(debutIso, periode) {
  if (!debutIso || (periode !== 'mensuel' && periode !== 'annuel')) return null;
  const [y, m, d] = debutIso.split('-').map(Number);
  const ty = periode === 'annuel' ? y + 1 : y + (m === 12 ? 1 : 0);
  const tm = periode === 'annuel' ? m : (m % 12) + 1;
  const last = new Date(Date.UTC(ty, tm, 0)).getUTCDate();
  return `${ty}-${String(tm).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}

export function joursTexte(j) {
  if (j == null) return 'sans date de fin';
  if (j < 0) return `expiré depuis ${-j} jour${-j > 1 ? 's' : ''}`;
  if (j === 0) return "expire aujourd'hui";
  return `encore ${j} jour${j > 1 ? 's' : ''}`;
}

// Contrôle de la saisie avant envoi : renvoie { erreur } ou { valeurs } prêtes pour support_set_subscription.
export function verifierSaisie({ plan, periode, debut, fin, statut, montant, note }) {
  if (!PLAN_LABEL[plan]) return { erreur: 'Choisis une offre.' };
  if (!PERIODE_LABEL[periode]) return { erreur: 'Choisis une période.' };
  const d = dateIso(debut), f = dateIso(fin);
  if (d === undefined) return { erreur: 'Date de début illisible (jj/mm/aaaa).' };
  if (f === undefined) return { erreur: 'Date de fin illisible (jj/mm/aaaa).' };
  if (d && f && f < d) return { erreur: 'La date de fin est avant le début.' };
  if (plan !== 'free' && periode !== 'offert' && !f) return { erreur: 'Indique la date de fin de l’abonnement.' };
  let cents = null;
  const m = String(montant ?? '').trim().replace(/\s|€/g, '').replace(',', '.');
  if (m) {
    if (!/^\d+(\.\d{1,2})?$/.test(m)) return { erreur: 'Montant illisible (ex. 179 ou 19,99).' };
    cents = Math.round(parseFloat(m) * 100);
  }
  return { valeurs: { p_plan: plan, p_periode: plan === 'free' ? 'offert' : periode, p_debut: d, p_fin: plan === 'free' ? null : f, p_statut: statut === 'resilie' ? 'resilie' : 'actif', p_montant_cents: plan === 'free' ? null : cents, p_note: String(note || '').trim() || null } };
}
