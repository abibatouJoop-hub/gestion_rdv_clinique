import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';

export default [
  { path: '', pathMatch: 'full', redirectTo: 'medecins' },
  {
    path: 'medecins',
    title: 'Médecins et spécialités · Teranga RDV',
    loadComponent: () => import('./medecins/medecins').then((m) => m.MedecinsComponent),
  },
  {
    path: 'creneaux',
    title: 'Créneaux · Teranga RDV',
    loadComponent: () => import('./creneaux/creneaux').then((m) => m.CreneauxComponent),
  },
  {
    path: 'notifications',
    title: 'Notifications envoyées · Teranga RDV',
    loadComponent: () => import('./notifications/notifications').then((m) => m.NotificationsComponent),
  },
  {
    path: 'comptes',
    canActivate: [roleGuard('ADMIN')],
    title: 'Comptes · Teranga RDV',
    data: { titre: 'Comptes' },
    loadComponent: () => import('../../shared/components/en-construction/en-construction').then((m) => m.EnConstructionComponent),
  },
] satisfies Routes;
