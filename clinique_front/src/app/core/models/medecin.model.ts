export interface Medecin {
  id: number;
  nom: string;
  prenom: string;
  specialiteId: number;
  specialiteNom: string;
}

export interface MedecinRequete {
  nom: string;
  prenom: string;
  specialiteId: number;
}

/** Critères de recherche multicritère (`GET /api/medecins`). */
export interface FiltresMedecin {
  nom?: string | null;
  specialiteId?: number | null;
  /** Jour au format `AAAA-MM-JJ`. */
  date?: string | null;
  /** Vrai : seulement les médecins ayant un créneau libre à venir. */
  disponible?: boolean | null;
}
