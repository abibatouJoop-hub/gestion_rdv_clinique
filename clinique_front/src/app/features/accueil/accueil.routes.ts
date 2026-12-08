import { Routes } from '@angular/router';

export default [
  {
    path: '',
    title: 'Tableau de bord · Teranga RDV',
    loadComponent: () => import('./tableau-de-bord/tableau-de-bord').then((m) => m.DashboardComponent),
  },
] satisfies Routes;
