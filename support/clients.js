// Suivi client des clubs (écran support) : règles pures, sans React ni réseau.
// Les lignes viennent de support_clients() (migration 39), le journal de support_client_events().
import { dateIso } from './abonnements.js';

export const RELATIONS = {
  prospect: { label: 'Prospect', ton: 'info' },
  essai: { label: 'Essai', ton: 'info' },
  client: { label: 'Client', ton: 'success' },
  a_risque: { label: 'À risque', ton: 'warn' },
  perdu: { label: 'Perdu', ton: 'muted' },
};

export const SANTE = {
  actif: { label: 'Actif', ton: 'success', icone: '🟢' },
  calme: { label: 'Calme', ton: 'warn', icone: '🟡' },
  endormi: { label: 'Endormi', ton: 'danger', icone: '🔴' },
  jamais: { label: 'Jamais utilisé', ton: 'muted', icone: '⚪' },
};

export const TYPES_ECHANGE = {
  appel: { label: 'Appel', icone: '📞' },
  mail: { label: 'Mail', icone: '✉️' },
  demo: { label: 'Démo', icone: '🎬' },
  probleme: { label: 'Problème', icone: '🛠' },
  retour: { label: 'Retour', icone: '💬' },
  note: { label: 'Note', icone: '📝' },
};

// Une relance est « à faire » si sa date est aujourd'hui ou passée.
export const aRelancer = (r) => r.jours_avant_relance != null && r.jours_avant_relance <= 0;

export const FILTRES_CLIENTS = [
  { id: 'tous', label: 'Tous', garde: () => true },
  { id: 'relancer', label: 'À relancer', garde: aRelancer },
  { id: 'endormis', label: 'Endormis', garde: (r) => r.sante === 'endormi' || r.sante === 'jamais' },
  { id: 'risque', label: 'À risque', garde: (r) => r.relation === 'a_risque' },
  { id: 'clients', label: 'Clients', garde: (r) => r.relation === 'client' },
  { id: 'prospects', label: 'Prospects / essais', garde: (r) => r.relation === 'prospect' || r.relation === 'essai' },
];

const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Tri : relances échues d'abord (la plus ancienne en tête), puis relances à venir (la plus proche),
// puis sans relance : endormis, calmes, actifs ; enfin le nom.
const ORDRE_SANTE = { endormi: 0, jamais: 1, calme: 2, actif: 3 };
export function clientsVisibles(rows, filtre = 'tous', recherche = '') {
  const f = FILTRES_CLIENTS.find((x) => x.id === filtre) || FILTRES_CLIENTS[0];
  const q = norm(recherche).trim();
  return (rows || [])
    .filter(f.garde)
    .filter((r) => !q || [r.club_name, r.owner_email, r.contact_nom, r.contact_email].some((v) => norm(v).includes(q)))
    .slice()
    .sort((a, b) => {
      const ja = a.jours_avant_relance ?? Infinity, jb = b.jours_avant_relance ?? Infinity;
      if (ja !== jb) return ja - jb;
      const sa = ORDRE_SANTE[a.sante] ?? 9, sb = ORDRE_SANTE[b.sante] ?? 9;
      if (sa !== sb) return sa - sb;
      return String(a.club_name || '').localeCompare(String(b.club_name || ''), 'fr');
    });
}

export function resumeClients(rows) {
  const r = rows || [];
  return {
    total: r.length,
    aRelancer: r.filter(aRelancer).length,
    actifs: r.filter((x) => x.sante === 'actif').length,
    endormis: r.filter((x) => x.sante === 'endormi' || x.sante === 'jamais').length,
    clients: r.filter((x) => x.relation === 'client').length,
    risque: r.filter((x) => x.relation === 'a_risque').length,
  };
}

// « il y a 3 jours », « aujourd'hui », « jamais ». maintenant injectable pour les essais.
export function depuis(ts, maintenant = Date.now()) {
  if (!ts) return 'jamais';
  const j = Math.floor((maintenant - new Date(ts).getTime()) / 86400000);
  if (j <= 0) return "aujourd'hui";
  if (j === 1) return 'hier';
  if (j < 60) return `il y a ${j} jours`;
  const mois = Math.round(j / 30);
  return `il y a ${mois} mois`;
}

export function relanceTexte(j) {
  if (j == null) return null;
  if (j < 0) return `relance en retard de ${-j} jour${-j > 1 ? 's' : ''}`;
  if (j === 0) return "relance aujourd'hui";
  if (j === 1) return 'relance demain';
  return `relance dans ${j} jours`;
}

// Contrôle de la fiche avant envoi : { erreur } ou { valeurs } prêtes pour support_set_client.
// relation vide (null) = laisser le statut proposé automatiquement.
export function verifierFiche({ relation, contactNom, contactTel, contactEmail, prochaineAction, relanceLe }) {
  if (relation != null && !RELATIONS[relation]) return { erreur: 'Statut inconnu.' };
  const mail = String(contactEmail || '').trim();
  if (mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return { erreur: 'Adresse mail du contact illisible.' };
  const d = dateIso(relanceLe);
  if (d === undefined) return { erreur: 'Date de relance illisible (jj/mm/aaaa).' };
  const action = String(prochaineAction || '').trim();
  if (d && !action) return { erreur: 'Indique ce qu’il faudra faire à la relance.' };
  const t = (s) => String(s || '').trim() || null;
  return {
    valeurs: { p_relation: relation || null, p_contact_nom: t(contactNom), p_contact_tel: t(contactTel), p_contact_email: mail || null, p_prochaine_action: action || null, p_relance_le: d },
  };
}

// Date proposée pour une relance : dans n jours (format jj/mm/aaaa pour le champ de saisie).
export function dansJours(n, maintenant = new Date()) {
  const d = new Date(Date.UTC(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + n));
  return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;
}
