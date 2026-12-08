import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { normaliserErreur } from '../utils/erreurs';

/** Transforme toute erreur HTTP en `ErreurApi` : les composants n'affichent que `message`. */
export const erreurInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    catchError((erreur: unknown) =>
      throwError(() => (erreur instanceof HttpErrorResponse ? normaliserErreur(erreur) : erreur)),
    ),
  );
