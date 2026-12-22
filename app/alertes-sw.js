// SlimBoard · alertes appli fermée (version web). Installé seulement chez les personnes qui activent les alertes.
// Ne garde RIEN en cache et n'intercepte aucune requête : il ne peut ni bloquer une mise à jour ni montrer une vieille version.
// Texte préparé par le serveur (supabase/functions/web-push) : type, équipe, date ; jamais de nom d'enfant.
// Un seul service worker par adresse : si le mode hors ligne (PR 17, sw.js) arrive un jour, réunir les deux dans un même fichier.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let n = {};
  try {
    n = (e.data && e.data.json().notification) || {};
  } catch (x) {}
  // toujours montrer quelque chose : une alerte invisible ferait retirer l'autorisation par l'iPhone
  e.waitUntil(
    self.registration.showNotification(n.title || 'SlimBoard', {
      body: n.body || 'Ouvre SlimBoard pour voir ce qui a changé.',
      tag: n.tag || 'slimboard',
      renotify: true,
      lang: 'fr',
      icon: new URL('icon-512.png', self.registration.scope).href,
    }),
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((all) => {
      const open = all.find((c) => c.url.startsWith(self.registration.scope));
      return open ? open.focus() : self.clients.openWindow(self.registration.scope);
    }),
  );
});
