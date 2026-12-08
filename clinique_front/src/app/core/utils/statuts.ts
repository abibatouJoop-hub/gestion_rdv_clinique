import { TypeNotification } from '../models/notification.model';
import { StatutRendezVous } from '../models/rendez-vous.model';

/** Règles du back, rappelées à l'écran (le back reste seul à les appliquer). */
export const SEUIL_BLOCAGE = 5;
export const QUOTA_RDV_A_VENIR = 3;
export const PENALITE_ANNULATION_TARDIVE = 1;
export const PENALITE_ABSENCE = 2;

export type GenreBadge = 'succes' | 'avertissement' | 'danger' | 'info' | 'neutre';

export interface Badge {
  libelle: string;
  genre: GenreBadge;
}

const BADGES_RENDEZ_VOUS: Readonly<Record<StatutRendezVous, Badge>> = {
  CONFIRME: { libelle: 'Confirmé', genre: 'succes' },
  ANNULE: { libelle: 'Annulé', genre: 'avertissement' },
  ABSENT: { libelle: `Absent (+${PENALITE_ABSENCE})`, genre: 'danger' },
  HONORE: { libelle: 'Honoré', genre: 'info' },
};

const BADGES_NOTIFICATION: Readonly<Record<TypeNotification, Badge>> = {
  RDV_CONFIRME: { libelle: 'Confirmation', genre: 'succes' },
  RDV_RAPPEL: { libelle: 'Rappel', genre: 'info' },
  RDV_ANNULE: { libelle: 'Annulation', genre: 'avertissement' },
};

/** Libellés des pastilles de filtre du planning. */
export const FILTRES_STATUT: readonly { valeur: StatutRendezVous | null; libelle: string }[] = [
  { valeur: null, libelle: 'Tous' },
  { valeur: 'CONFIRME', libelle: 'Confirmés' },
  { valeur: 'ANNULE', libelle: 'Annulés' },
  { valeur: 'ABSENT', libelle: 'Absents' },
  { valeur: 'HONORE', libelle: 'Honorés' },
];

export function badgeRendezVous(statut: StatutRendezVous): Badge {
  return BADGES_RENDEZ_VOUS[statut];
}

export function badgeNotification(type: TypeNotification): Badge {
  return BADGES_NOTIFICATION[type];
}

/** `n / 5` : vert sans pénalité, jaune en dessous du seuil, rouge au seuil. */
export function badgePenalites(points: number): Badge {
  const genre: GenreBadge = points >= SEUIL_BLOCAGE ? 'danger' : points > 0 ? 'avertissement' : 'succes';
  return { libelle: `${points} / ${SEUIL_BLOCAGE}`, genre };
}

export function badgeEtatPatient(bloque: boolean): Badge {
  return bloque ? { libelle: 'Bloqué', genre: 'danger' } : { libelle: 'Actif', genre: 'succes' };
}

export function badgeCreneau(libre: boolean): Badge {
  return libre ? { libelle: 'Libre', genre: 'succes' } : { libelle: 'Réservé', genre: 'neutre' };
}

export function badgeLecture(lue: boolean, destinataire = 'le patient'): Badge {
  return lue ? { libelle: `Lue par ${destinataire}`, genre: 'neutre' } : { libelle: 'Non lue', genre: 'info' };
}

export function badgeCompte(actif: boolean): Badge {
  return actif ? { libelle: 'Actif', genre: 'succes' } : { libelle: 'Désactivé', genre: 'neutre' };
}
