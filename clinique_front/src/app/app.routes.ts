import { Routes } from '@angular/router';

/** Routes racines : chaque fonctionnalité charge son propre fichier de routes à la demande. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'accueil' },
  { path: 'connexion', loadChildren: () => import('./features/auth/auth.routes') },
  { path: 'accueil', loadChildren: () => import('./features/accueil/accueil.routes') },
  { path: 'rendez-vous', loadChildren: () => import('./features/rendez-vous/rendez-vous.routes') },
  { path: 'attente', loadChildren: () => import('./features/attente/attente.routes') },
  { path: 'patients', loadChildren: () => import('./features/patients/patients.routes') },
  { path: 'admin', loadChildren: () => import('./features/admin/admin.routes') },
  { path: 'medecin', loadChildren: () => import('./features/medecin/medecin.routes') },
  { path: '**', redirectTo: 'accueil' },
];
