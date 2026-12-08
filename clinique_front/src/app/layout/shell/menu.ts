import { Role } from '../../core/models/utilisateur.model';
import { NomIcone } from '../../shared/components/icone/icones';

export interface EntreeMenu {
  libelle: string;
  lien: string;
  icone: NomIcone;
  roles: readonly Role[];
  /** Actif seulement sur ce chemin exact (évite que « Planning » s'allume sur « Nouveau rendez-vous »). */
  exact?: boolean;
}

export interface SectionMenu {
  titre: string;
  entrees: readonly EntreeMenu[];
}

const PERSONNEL: readonly Role[] = ['ADMIN', 'SECRETAIRE'];

/**
 * Menu de l'application. Écart volontaire avec la maquette : la secrétaire gère aussi médecins,
 * spécialités et créneaux (le back l'autorise), d'où le titre « Gestion » au lieu d'« Administrateur ».
 */
export const MENU: readonly SectionMenu[] = [
  {
    titre: 'Secrétariat',
    entrees: [
      { libelle: 'Tableau de bord', lien: '/accueil', icone: 'accueil', roles: PERSONNEL },
      { libelle: 'Nouveau rendez-vous', lien: '/rendez-vous/nouveau', icone: 'plus', roles: PERSONNEL },
      { libelle: 'Planning des rendez-vous', lien: '/rendez-vous', icone: 'liste', roles: PERSONNEL, exact: true },
      { libelle: 'Liste d’attente', lien: '/attente', icone: 'horloge', roles: PERSONNEL },
      { libelle: 'Patients', lien: '/patients', icone: 'patients', roles: PERSONNEL },
    ],
  },
  {
    titre: 'Gestion',
    entrees: [
      { libelle: 'Médecins et spécialités', lien: '/admin/medecins', icone: 'medecin', roles: PERSONNEL },
      { libelle: 'Créneaux', lien: '/admin/creneaux', icone: 'calendrier', roles: PERSONNEL },
      { libelle: 'Notifications envoyées', lien: '/admin/notifications', icone: 'cloche', roles: PERSONNEL },
      { libelle: 'Comptes', lien: '/admin/comptes', icone: 'comptes', roles: ['ADMIN'] },
    ],
  },
  {
    titre: 'Mon espace',
    entrees: [
      { libelle: 'Mon agenda', lien: '/medecin/agenda', icone: 'calendrier', roles: ['MEDECIN'] },
      { libelle: 'Mes notifications', lien: '/medecin/notifications', icone: 'cloche', roles: ['MEDECIN'] },
    ],
  },
];

/** Sections et entrées visibles pour un rôle (confort d'affichage : le back contrôle les droits). */
export function menuPourRole(role: Role): SectionMenu[] {
  return MENU.map((section) => ({
    titre: section.titre,
    entrees: section.entrees.filter((e) => e.roles.includes(role)),
  })).filter((section) => section.entrees.length > 0);
}
