import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

const pageRoute = new URLSearchParams(window.location.search).get('p');
if (pageRoute?.startsWith('/') && !pageRoute.startsWith('//')) {
  window.history.replaceState(null, '', new URL(document.baseURI).pathname.replace(/\/$/, '') + pageRoute);
}

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));
