import { Role } from '../models/utilisateur.model';

export const LIBELLES_ROLES: Readonly<Record<Role, string>> = {
  ADMIN: 'Administrateur',
  SECRETAIRE: 'Secrétaire',
  MEDECIN: 'Médecin',
};

/** Page d'arrivée de chaque rôle après la connexion. */
export function accueilDuRole(role: Role): string {
  return role === 'MEDECIN' ? '/medecin/agenda' : '/accueil';
}
