export type Role = 'ADMIN' | 'SECRETAIRE' | 'MEDECIN';

/** Utilisateur authentifié, tel que renvoyé par `GET /api/auth/moi`. */
export interface UtilisateurConnecte {
  id: number;
  email: string;
  role: Role;
  medecinId: number | null;
}

/** Compte du personnel (`/api/utilisateurs`). */
export interface Utilisateur {
  id: number;
  email: string;
  role: Role;
  medecinId: number | null;
  actif: boolean;
}

export interface UtilisateurRequete {
  email: string;
  motDePasse: string;
  role: Role;
  /** Obligatoire pour le rôle MEDECIN, interdit pour les autres. */
  medecinId: number | null;
}
