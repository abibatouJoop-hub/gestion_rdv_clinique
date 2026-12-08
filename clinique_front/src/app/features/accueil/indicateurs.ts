import { Attente } from '../../core/models/attente.model';
import { Notification } from '../../core/models/notification.model';
import { Patient } from '../../core/models/patient.model';
import { RendezVous } from '../../core/models/rendez-vous.model';
import { estAujourdHui, estPasse } from '../../core/utils/dates';

/** Calculs du tableau de bord, faits côté client faute d'endpoint dédié. */

export function rendezVousDuJour(rdvs: readonly RendezVous[], maintenant: Date): RendezVous[] {
  return rdvs.filter((r) => estAujourdHui(r.debut, maintenant));
}

/** Rendez-vous du jour qui ont lieu ou ont eu lieu (les annulations ne comptent pas). */
export function nombreRendezVousDuJour(rdvs: readonly RendezVous[], maintenant: Date): number {
  return rendezVousDuJour(rdvs, maintenant).filter((r) => r.statut !== 'ANNULE').length;
}

/** Un patient inscrit sur plusieurs créneaux ne compte qu'une fois. */
export function nombrePatientsEnAttente(attentes: readonly Attente[]): number {
  return new Set(attentes.map((a) => a.patientId)).size;
}

export function patientsBloques(patients: readonly Patient[]): Patient[] {
  return patients.filter((p) => p.bloque);
}

/** Rendez-vous passés toujours confirmés : présence ou absence à saisir. */
export function rendezVousAPointer(rdvs: readonly RendezVous[], maintenant: Date): RendezVous[] {
  return rdvs.filter((r) => r.statut === 'CONFIRME' && estPasse(r.debut, maintenant));
}

/** Rappels J-1 adressés aux patients aujourd'hui. */
export function nombreRappelsDuJour(notifications: readonly Notification[], maintenant: Date): number {
  return notifications.filter(
    (n) => n.type === 'RDV_RAPPEL' && n.patientId !== null && estAujourdHui(n.creeLe, maintenant),
  ).length;
}
