/**
 * Erreur du back, normalisée par l'intercepteur d'erreurs.
 * `code` vaut une chaîne pour les erreurs de sécurité (`NON_AUTHENTIFIE`, `IDENTIFIANTS_INVALIDES`,
 * `ACCES_REFUSE`) et `null` pour les erreurs métier, qui ne portent que le statut HTTP.
 */
export interface ErreurApi {
  /** Statut HTTP ; 0 si le serveur est injoignable. */
  statut: number;
  code: string | null;
  /** Message en français, affichable tel quel. */
  message: string;
  /** Détails de validation (`champ : message`) pour les erreurs 400. */
  details: string[];
}
