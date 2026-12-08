import { Page } from '../../../core/models/page.model';
import { RendezVous, StatutRendezVous } from '../../../core/models/rendez-vous.model';
import { jourDe } from '../../../core/utils/dates';
import { contient } from '../../../core/utils/texte';

export interface FiltresPlanning {
  statut: StatutRendezVous | null;
  /** Texte libre sur le nom du patient. */
  patient: string;
  medecinId: number | null;
  /** `AAAA-MM-JJ` ou chaîne vide. */
  date: string;
}

export const FILTRES_VIDES: FiltresPlanning = { statut: null, patient: '', medecinId: null, date: '' };

/** Le back ne filtre que par patient (identifiant) et statut : médecin, date et nom se filtrent ici. */
export function necessiteFiltrageLocal(filtres: FiltresPlanning): boolean {
  return filtres.patient.trim() !== '' || filtres.medecinId !== null || filtres.date !== '';
}

export function filtrerRendezVous(
  rdvs: readonly RendezVous[],
  filtres: FiltresPlanning,
  nomPatient: (id: number) => string,
): RendezVous[] {
  const texte = filtres.patient.trim();
  return rdvs.filter(
    (r) =>
      (filtres.statut === null || r.statut === filtres.statut) &&
      (filtres.medecinId === null || r.medecinId === filtres.medecinId) &&
      (filtres.date === '' || jourDe(r.debut) === filtres.date) &&
      (texte === '' || contient(nomPatient(r.patientId), texte)),
  );
}

/** Découpe une liste en page, au même format que le back. */
export function paginer<T>(elements: readonly T[], numero: number, taille: number): Page<T> {
  const totalPages = Math.ceil(elements.length / taille);
  const page = Math.min(Math.max(numero, 0), Math.max(totalPages - 1, 0));
  return {
    content: elements.slice(page * taille, (page + 1) * taille),
    page: { size: taille, number: page, totalElements: elements.length, totalPages },
  };
}
