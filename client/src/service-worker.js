import { clientsClaim } from 'workbox-core';
import { createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';

clientsClaim();
// Workbox InjectManifest replaces this service worker global at build time.
// eslint-disable-next-line no-restricted-globals
precacheAndRoute(self.__WB_MANIFEST);
registerRoute(new NavigationRoute(
  createHandlerBoundToURL(`${import.meta.env.BASE_URL}index.html`),
  { denylist: [/^\/_/, /\/[^/?]+\.[^/]+$/] }
));
