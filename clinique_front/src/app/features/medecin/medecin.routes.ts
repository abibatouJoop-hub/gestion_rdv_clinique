import { Routes } from '@angular/router';

export default [
  { path: '', pathMatch: 'full', redirectTo: 'agenda' },
  {
    path: 'agenda',
    title: 'Mon agenda · Teranga RDV',
    data: { titre: 'Mon agenda' },
    loadComponent: () => import('../../shared/components/en-construction/en-construction').then((m) => m.EnConstructionComponent),
  },
  {
    path: 'notifications',
    title: 'Mes notifications · Teranga RDV',
    data: { titre: 'Mes notifications' },
    loadComponent: () => import('../../shared/components/en-construction/en-construction').then((m) => m.EnConstructionComponent),
  },
] satisfies Routes;
