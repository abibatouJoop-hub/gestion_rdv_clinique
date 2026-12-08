import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { accueilDuRole } from '../utils/roles';

/** Exige une session ouverte. Confort d'affichage seulement : le back reste seul juge. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.estConnecte() || inject(Router).parseUrl('/connexion');
};

/** Écran de connexion : un utilisateur déjà connecté est renvoyé vers son accueil. */
export const sansSessionGuard: CanActivateFn = () => {
  const role = inject(AuthService).role();
  return role === null || inject(Router).parseUrl(accueilDuRole(role));
};
