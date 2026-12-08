import { HttpErrorResponse } from '@angular/common/http';
import { ErreurApi } from '../models/erreur-api.model';

const MESSAGES_PAR_STATUT: Readonly<Record<number, string>> = {
  0: "Serveur injoignable : vérifiez votre connexion ou que l'API est démarrée.",
  400: 'Requête invalide.',
  401: 'Authentification requise.',
  403: "Vous n'avez pas le droit d'effectuer cette action.",
  404: 'Élément introuvable.',
  409: 'Opération impossible dans l’état actuel.',
};
const MESSAGE_INCONNU = 'Une erreur inattendue est survenue. Veuillez réessayer.';

function estObjet(valeur: unknown): valeur is Record<string, unknown> {
  return typeof valeur === 'object' && valeur !== null;
}

export function estErreurApi(valeur: unknown): valeur is ErreurApi {
  return (
    estObjet(valeur) &&
    typeof valeur['statut'] === 'number' &&
    typeof valeur['message'] === 'string' &&
    Array.isArray(valeur['details'])
  );
}

/**
 * Ramène toute réponse d'erreur à `ErreurApi`.
 * Le back envoie `code` sous forme de chaîne (erreurs de sécurité) ou de nombre (statut HTTP) :
 * seule la chaîne est conservée, le statut étant déjà dans `statut`.
 */
export function normaliserErreur(erreur: HttpErrorResponse): ErreurApi {
  const corps: unknown = erreur.error;
  const message =
    estObjet(corps) && typeof corps['message'] === 'string' && corps['message'].trim() !== ''
      ? corps['message']
      : (MESSAGES_PAR_STATUT[erreur.status] ?? MESSAGE_INCONNU);
  const code = estObjet(corps) && typeof corps['code'] === 'string' ? corps['code'] : null;
  const details =
    estObjet(corps) && Array.isArray(corps['details'])
      ? corps['details'].filter((d): d is string => typeof d === 'string')
      : [];
  return { statut: erreur.status, code, message, details };
}

/** Message à afficher pour une erreur quelconque reçue dans un `subscribe`. */
export function messageErreur(erreur: unknown): string {
  return estErreurApi(erreur) ? erreur.message : MESSAGE_INCONNU;
}

/** Message suivi des détails de validation éventuels (« Données invalides : email : … »). */
export function messageDetaille(erreur: unknown): string {
  if (estErreurApi(erreur) && erreur.details.length > 0) {
    return `${erreur.message} : ${erreur.details.join(' ; ')}`;
  }
  return messageErreur(erreur);
}
