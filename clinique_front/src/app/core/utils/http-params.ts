import { HttpParams } from '@angular/common/http';
import { ParametresPage } from '../models/page.model';

type ValeurCritere = string | number | boolean | readonly string[] | null | undefined;

/**
 * Construit les paramètres de requête en ignorant les critères vides
 * (`null`, `undefined`, chaîne blanche) : le back les traite alors comme absents.
 */
export function construireParams(
  criteres: Readonly<Record<string, ValeurCritere>>,
  pagination: ParametresPage = {},
): HttpParams {
  let params = new HttpParams();
  const tout: Record<string, ValeurCritere> = {
    ...criteres,
    page: pagination.page,
    size: pagination.size,
    sort: pagination.sort,
  };
  for (const [cle, valeur] of Object.entries(tout)) {
    if (valeur === null || valeur === undefined) {
      continue;
    }
    if (typeof valeur === 'string') {
      if (valeur.trim() !== '') {
        params = params.set(cle, valeur.trim());
      }
    } else if (typeof valeur === 'number' || typeof valeur === 'boolean') {
      params = params.set(cle, String(valeur));
    } else {
      for (const element of valeur) {
        params = params.append(cle, element);
      }
    }
  }
  return params;
}
