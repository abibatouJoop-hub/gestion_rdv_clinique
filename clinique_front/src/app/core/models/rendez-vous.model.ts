export type StatutRendezVous = 'CONFIRME' | 'ANNULE' | 'ABSENT' | 'HONORE';

/** Le back ne renvoie que des identifiants : les noms se résolvent par le référentiel. */
export interface RendezVous {
  id: number;
  patientId: number;
  creneauId: number;
  medecinId: number;
  /** Date et heure locales, sans fuseau. */
  debut: string;
  fin: string;
  statut: StatutRendezVous;
}

export interface RendezVousRequete {
  patientId: number;
  creneauId: number;
}

export interface FiltresRendezVous {
  patientId?: number | null;
  statut?: StatutRendezVous | null;
}

export interface ResultatRappels {
  rappelsEnvoyes: number;
}
