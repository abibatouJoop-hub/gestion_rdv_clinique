import { Routes } from '@angular/router';

export default [
  { path: '', pathMatch: 'full', redirectTo: 'medecins' },
  {
    path: 'medecins',
    title: 'Médecins et spécialités · Teranga RDV',
    data: { titre: 'Médecins et spécialités' },
    loadComponent: () => import('../../shared/components/en-construction/en-construction').then((m) => m.EnConstruction),
  },
  {
    path: 'creneaux',
    title: 'Créneaux · Teranga RDV',
    data: { titre: 'Créneaux' },
    loadComponent: () => import('../../shared/components/en-construction/en-construction').then((m) => m.EnConstruction),
  },
  {
    path: 'notifications',
    title: 'Notifications envoyées · Teranga RDV',
    data: { titre: 'Notifications envoyées' },
    loadComponent: () => import('../../shared/components/en-construction/en-construction').then((m) => m.EnConstruction),
  },
  {
    path: 'comptes',
    title: 'Comptes · Teranga RDV',
    data: { titre: 'Comptes' },
    loadComponent: () => import('../../shared/components/en-construction/en-construction').then((m) => m.EnConstruction),
  },
] satisfies Routes;
