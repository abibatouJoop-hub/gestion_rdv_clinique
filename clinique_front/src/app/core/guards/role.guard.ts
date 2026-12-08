import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Role } from '../models/utilisateur.model';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { LIBELLES_ROLES, accueilDuRole } from '../utils/roles';

/**
 * Exige l'un des rôles donnés ; sinon, renvoie vers l'accueil du rôle avec un message.
 * Sans session, renvoie vers la connexion.
 */
export function roleGuard(...roles: Role[]): CanActivateFn {
  return () => {
    const router = inject(Router);
    const role = inject(AuthService).role();
    if (role === null) {
      return router.parseUrl('/connexion');
    }
    if (roles.includes(role)) {
      return true;
    }
    const autorises = roles.map((r) => LIBELLES_ROLES[r].toLowerCase()).join(', ');
    inject(ToastService).erreur(`Accès refusé : page réservée au rôle ${autorises}.`);
    return router.parseUrl(accueilDuRole(role));
  };
}
