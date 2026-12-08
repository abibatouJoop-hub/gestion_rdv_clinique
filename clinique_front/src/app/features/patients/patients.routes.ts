import { Routes } from '@angular/router';

export default [
  {
    path: '',
    title: 'Patients · Teranga RDV',
    data: { titre: 'Patients' },
    loadComponent: () => import('../../shared/components/en-construction/en-construction').then((m) => m.EnConstructionComponent),
  },
] satisfies Routes;
