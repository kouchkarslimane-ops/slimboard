// Site support : accès au serveur. Aucune donnée de club n'est enregistrée sur l'ordinateur ; la session vit dans l'onglet et disparaît avec lui.
// Toutes les autorisations sont vérifiées par le serveur (support_agents, migrations 35, 36, 39 et 41).
import { URL_SERVEUR, CLE_PUBLIQUE } from './config.js';

const CLE = 'slimboard-support/session'; // distincte de la session de l'application
let session = null;
let enCours = null;
let surFin = () => {};
export const quandSessionFinie = (fn) => (surFin = fn);

const lire = () => {
  try {
    const v = JSON.parse(sessionStorage.getItem(CLE));
    if (v && v.refresh_token) return v;
  } catch (e) {}
  return null;
};
function noter(s) {
  session = s;
  // onglet seulement, jamais localStorage : ce stockage serait lisible par toute page du même domaine, dont l'application
  if (s) sessionStorage.setItem(CLE, JSON.stringify(s));
  else sessionStorage.removeItem(CLE);
}

class Erreur extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}
async function appel(chemin, { method = 'POST', corps, jeton } = {}) {
  let r;
  try {
    r = await fetch(URL_SERVEUR + chemin, {
      method, cache: 'no-store', signal: AbortSignal.timeout(20000),
      headers: { apikey: CLE_PUBLIQUE, 'Content-Type': 'application/json', ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}) },
      ...(corps === undefined ? {} : { body: JSON.stringify(corps) }),
    });
  } catch (e) {
    throw new Erreur('Le serveur ne répond pas. Vérifie ta connexion internet, puis réessaie.', 0);
  }
  const t = await r.text();
  let j = null;
  try {
    j = t ? JSON.parse(t) : null;
  } catch (e) {}
  if (!r.ok) throw new Erreur((j && (j.message || j.msg || j.error_description)) || `Erreur ${r.status}`, r.status);
  return j;
}
const enSession = (j) => ({ access_token: j.access_token, refresh_token: j.refresh_token, expire: Date.now() + (j.expires_in || 3600) * 1000, email: (j.user && j.user.email) || (session && session.email) || '' });

export const demanderCode = (email) => appel('/auth/v1/otp', { corps: { email: email.trim().toLowerCase(), create_user: false } });
export async function validerCode(email, code) {
  const j = await appel('/auth/v1/verify', { corps: { type: 'email', email: email.trim().toLowerCase(), token: code.trim() } });
  noter(enSession(j));
}
export function reprendre() {
  session = lire();
  return !!session;
}
export const compte = () => (session ? session.email : '');
export async function deconnecter() {
  const s = session;
  noter(null);
  if (s) await appel('/auth/v1/logout?scope=local', { jeton: s.access_token }).catch(() => {});
}

// refuse : jeton que le serveur vient de refuser ; s'il a déjà été remplacé entre-temps, le nouveau suffit
async function jetonValide(refuse) {
  if (!session) throw new Erreur('Session terminée.', 401);
  if (session.access_token !== refuse && session.expire - Date.now() > 60000) return session.access_token;
  // un seul renouvellement à la fois : le jeton de renouvellement ne sert qu'une fois
  enCours ??= (async () => {
    noter(enSession(await appel('/auth/v1/token?grant_type=refresh_token', { corps: { refresh_token: session.refresh_token } })));
  })().finally(() => (enCours = null));
  try {
    await enCours;
  } catch (e) {
    if (e.status >= 400 && e.status < 500 && e.status !== 429) {
      noter(null);
      surFin();
      throw new Erreur('Session terminée : reconnecte-toi.', 401);
    }
    throw e;
  }
  return session.access_token;
}
async function connecte(chemin, options) {
  const jeton = await jetonValide();
  try {
    return await appel(chemin, { ...options, jeton });
  } catch (e) {
    if (e.status !== 401 || !session) throw e;
    return appel(chemin, { ...options, jeton: await jetonValide(jeton) });
  }
}
export const rpc = (nom, corps = {}) => connecte(`/rest/v1/rpc/${nom}`, { corps });
export const invitations = (club) =>
  connecte(`/rest/v1/invitations?club_id=eq.${encodeURIComponent(club)}&select=code,role,created_at,expires_at,used_at&order=created_at.desc&limit=30`, { method: 'GET' });
