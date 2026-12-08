import { RendezVous } from '../models/rendez-vous.model';
import { estAVenir, estDansMoinsDe24h, estPasse } from './dates';

/**
 * Règles d'affichage des actions sur un rendez-vous, alignées sur celles du back
 * (qui refuse de toute façon une action invalide avec un 409).
 */

/** Annulation : rendez-vous confirmé et pas encore commencé. */
export function peutAnnuler(rdv: RendezVous, maintenant: Date = new Date()): boolean {
  return rdv.statut === 'CONFIRME' && estAVenir(rdv.debut, maintenant);
}

/** Présent ou absent : rendez-vous confirmé dont l'heure est passée. */
export function peutMarquerPresence(rdv: RendezVous, maintenant: Date = new Date()): boolean {
  return rdv.statut === 'CONFIRME' && estPasse(rdv.debut, maintenant);
}

/** Annulation tardive (moins de 24 h avant) : 1 point de pénalité pour le patient. */
export function annulationTardive(rdv: RendezVous, maintenant: Date = new Date()): boolean {
  return estDansMoinsDe24h(rdv.debut, maintenant);
}

/** Rendez-vous confirmé à venir : compte dans le quota du patient. */
export function compteDansQuota(rdv: RendezVous, maintenant: Date = new Date()): boolean {
  return rdv.statut === 'CONFIRME' && estAVenir(rdv.debut, maintenant);
}
