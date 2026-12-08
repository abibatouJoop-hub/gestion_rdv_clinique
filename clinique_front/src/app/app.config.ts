import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import localeFr from '@angular/common/locales/fr';
import {
  ApplicationConfig,
  LOCALE_ID,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { erreurInterceptor } from './core/interceptors/erreur.interceptor';
import { AuthService } from './core/services/auth.service';

registerLocaleData(localeFr);

/** Le service d'authentification ignore le routeur : on lui fournit la redirection ici. */
function brancherRedirectionDeconnexion(): void {
  const router = inject(Router);
  inject(AuthService).definirRedirectionDeconnexion(() => void router.navigateByUrl('/connexion'));
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    // Ordre voulu : l'intercepteur d'authentification voit l'erreur HTTP brute (401)
    // avant que l'intercepteur d'erreurs ne la normalise.
    provideHttpClient(withFetch(), withInterceptors([erreurInterceptor, authInterceptor])),
    provideAppInitializer(brancherRedirectionDeconnexion),
    { provide: LOCALE_ID, useValue: 'fr-FR' },
  ],
};
