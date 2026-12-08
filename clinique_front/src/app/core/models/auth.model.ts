import { Role } from './utilisateur.model';

export interface ConnexionRequete {
  email: string;
  motDePasse: string;
}

export interface ConnexionReponse {
  token: string;
  /** Toujours `Bearer`. */
  type: string;
  expireDansSecondes: number;
  email: string;
  role: Role;
  medecinId: number | null;
}
