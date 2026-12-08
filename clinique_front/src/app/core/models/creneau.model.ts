export interface Creneau {
  id: number;
  medecinId: number;
  medecinNom: string;
  /** Date et heure locales, sans fuseau (`2026-11-18T09:30:00`). */
  debut: string;
  fin: string;
  libre: boolean;
}

export interface CreneauRequete {
  medecinId: number;
  debut: string;
  fin: string;
}

export interface FiltresCreneau {
  medecinId?: number | null;
  /** Jour au format `AAAA-MM-JJ`. */
  date?: string | null;
  libre?: boolean | null;
}
