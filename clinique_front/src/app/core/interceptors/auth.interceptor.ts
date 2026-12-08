import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

/**
 * Ajoute `Authorization: Bearer <jeton>` aux appels de l'API (sauf la connexion)
 * et déconnecte l'utilisateur quand le back répond 401.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const estApi = req.url.startsWith(environment.apiBase);
  const estConnexion = req.url === auth.urlConnexion;
  const jeton = auth.jeton();

  const requete =
    estApi && !estConnexion && jeton && !req.headers.has('Authorization')
      ? req.clone({ setHeaders: { Authorization: `Bearer ${jeton}` } })
      : req;

  return next(requete).pipe(
    catchError((erreur: unknown) => {
      if (erreur instanceof HttpErrorResponse && erreur.status === 401 && estApi && !estConnexion) {
        auth.expirer();
      }
      return throwError(() => erreur);
    }),
  );
};
