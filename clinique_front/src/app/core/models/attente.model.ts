/** Inscription en liste d'attente sur un créneau déjà réservé. */
export interface Attente {
  id: number;
  patientId: number;
  creneauId: number;
  /** Position dans la file du créneau, à partir de 1. */
  position: number;
}
