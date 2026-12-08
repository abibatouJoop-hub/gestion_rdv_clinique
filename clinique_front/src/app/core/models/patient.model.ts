export interface Patient {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string | null;
  pointsPenalite: number;
  /** Vrai à partir de 5 points de pénalité. */
  bloque: boolean;
}

/** Les points de pénalité ne se modifient pas : ils découlent des rendez-vous. */
export interface PatientRequete {
  nom: string;
  prenom: string;
  email: string;
  telephone: string | null;
}
