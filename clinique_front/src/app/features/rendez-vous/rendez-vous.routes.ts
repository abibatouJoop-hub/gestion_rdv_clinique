import { Routes } from '@angular/router';

export default [
  {
    path: '',
    title: 'Planning des rendez-vous · Teranga RDV',
    loadComponent: () => import('./planning/planning').then((m) => m.PlanningComponent),
  },
  {
    path: 'nouveau',
    title: 'Nouveau rendez-vous · Teranga RDV',
    loadComponent: () => import('./nouveau/nouveau-rdv').then((m) => m.NouveauRdvComponent),
  },
] satisfies Routes;
