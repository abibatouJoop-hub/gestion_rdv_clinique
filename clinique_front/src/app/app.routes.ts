import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { authGuard, sansSessionGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { AuthService } from './core/services/auth.service';
import { accueilDuRole } from './core/utils/roles';

/** Accueil du rôle connecté, ou écran de connexion. */
function redirectionInitiale(): string {
  const role = inject(AuthService).role();
  return role === null ? '/connexion' : accueilDuRole(role);
}

const personnel = roleGuard('ADMIN', 'SECRETAIRE');

/** Routes racines : chaque fonctionnalité charge son propre fichier de routes à la demande. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: redirectionInitiale },
  {
    path: 'connexion',
    canActivate: [sansSessionGuard],
    loadChildren: () => import('./features/auth/auth.routes'),
  },
  {
    path: 'accueil',
    canActivate: [authGuard, personnel],
    loadChildren: () => import('./features/accueil/accueil.routes'),
  },
  {
    path: 'rendez-vous',
    canActivate: [authGuard, personnel],
    loadChildren: () => import('./features/rendez-vous/rendez-vous.routes'),
  },
  {
    path: 'attente',
    canActivate: [authGuard, personnel],
    loadChildren: () => import('./features/attente/attente.routes'),
  },
  {
    path: 'patients',
    canActivate: [authGuard, personnel],
    loadChildren: () => import('./features/patients/patients.routes'),
  },
  {
    path: 'admin',
    canActivate: [authGuard, personnel],
    loadChildren: () => import('./features/admin/admin.routes'),
  },
  {
    path: 'medecin',
    canActivate: [authGuard, roleGuard('MEDECIN')],
    loadChildren: () => import('./features/medecin/medecin.routes'),
  },
  { path: '**', redirectTo: redirectionInitiale },
];
