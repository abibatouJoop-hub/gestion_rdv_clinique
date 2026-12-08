import { Routes } from '@angular/router';

export default [
  {
    path: '',
    title: 'Connexion · Teranga RDV',
    data: { titre: 'Connexion' },
    loadComponent: () => import('../../shared/components/en-construction/en-construction').then((m) => m.EnConstruction),
  },
] satisfies Routes;
