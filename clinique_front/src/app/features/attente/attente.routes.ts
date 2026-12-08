import { Routes } from '@angular/router';

export default [
  {
    path: '',
    title: "Liste d'attente · Teranga RDV",
    loadComponent: () => import('./attente').then((m) => m.AttenteComponent),
  },
] satisfies Routes;
