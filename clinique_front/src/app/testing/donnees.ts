import { Medecin } from '../core/models/medecin.model';
import { Page } from '../core/models/page.model';
import { Patient } from '../core/models/patient.model';
import { RendezVous, StatutRendezVous } from '../core/models/rendez-vous.model';

/** « Maintenant » des tests : lundi 16 novembre 2026, 10:00. */
export const MAINTENANT_TEST = new Date(2026, 10, 16, 10, 0, 0);

export function page<T>(content: T[]): Page<T> {
  return { content, page: { size: 20, number: 0, totalElements: content.length, totalPages: content.length ? 1 : 0 } };
}

export function rdv(id: number, debut: string, statut: StatutRendezVous = 'CONFIRME', patientId = 1, medecinId = 2): RendezVous {
  const fin = debut.replace(/T(\d{2}):(\d{2})/, (_, h: string, m: string) => `T${h}:${String(Number(m) + 29).padStart(2, '0')}`);
  return { id, patientId, creneauId: id, medecinId, debut, fin, statut };
}

export function patient(id: number, prenom: string, nom: string, pointsPenalite = 0): Patient {
  return {
    id,
    prenom,
    nom,
    email: `${prenom.toLowerCase()}@mail.com`,
    telephone: '77 123 45 67',
    pointsPenalite,
    bloque: pointsPenalite >= 5,
  };
}

export function medecin(id: number, prenom: string, nom: string, specialiteNom = 'Cardiologie'): Medecin {
  return { id, prenom, nom, specialiteId: 1, specialiteNom };
}
