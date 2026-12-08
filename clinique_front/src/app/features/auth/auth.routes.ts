import { Routes } from '@angular/router';

export default [
  {
    path: '',
    title: 'Connexion · Teranga RDV',
    loadComponent: () => import('./connexion/connexion').then((m) => m.LoginComponent),
  },
] satisfies Routes;
