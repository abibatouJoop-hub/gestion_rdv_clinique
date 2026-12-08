import { Routes } from '@angular/router';

export default [
  {
    path: '',
    title: 'Planning des rendez-vous · Teranga RDV',
    data: { titre: 'Planning des rendez-vous' },
    loadComponent: () => import('../../shared/components/en-construction/en-construction').then((m) => m.EnConstructionComponent),
  },
  {
    path: 'nouveau',
    title: 'Nouveau rendez-vous · Teranga RDV',
    data: { titre: 'Nouveau rendez-vous' },
    loadComponent: () => import('../../shared/components/en-construction/en-construction').then((m) => m.EnConstructionComponent),
  },
] satisfies Routes;
