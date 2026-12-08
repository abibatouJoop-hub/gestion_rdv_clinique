import { Routes } from '@angular/router';

export default [
  {
    path: '',
    title: 'Tableau de bord · Teranga RDV',
    data: { titre: 'Tableau de bord' },
    loadComponent: () => import('../../shared/components/en-construction/en-construction').then((m) => m.EnConstructionComponent),
  },
] satisfies Routes;
