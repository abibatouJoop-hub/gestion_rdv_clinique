import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';

export default [
  { path: '', pathMatch: 'full', redirectTo: 'medecins' },
  {
    path: 'medecins',
    title: 'Médecins et spécialités · Teranga RDV',
    data: { titre: 'Médecins et spécialités' },
    loadComponent: () => import('../../shared/components/en-construction/en-construction').then((m) => m.EnConstructionComponent),
  },
  {
    path: 'creneaux',
    title: 'Créneaux · Teranga RDV',
    data: { titre: 'Créneaux' },
    loadComponent: () => import('../../shared/components/en-construction/en-construction').then((m) => m.EnConstructionComponent),
  },
  {
    path: 'notifications',
    title: 'Notifications envoyées · Teranga RDV',
    data: { titre: 'Notifications envoyées' },
    loadComponent: () => import('../../shared/components/en-construction/en-construction').then((m) => m.EnConstructionComponent),
  },
  {
    path: 'comptes',
    canActivate: [roleGuard('ADMIN')],
    title: 'Comptes · Teranga RDV',
    data: { titre: 'Comptes' },
    loadComponent: () => import('../../shared/components/en-construction/en-construction').then((m) => m.EnConstructionComponent),
  },
] satisfies Routes;
