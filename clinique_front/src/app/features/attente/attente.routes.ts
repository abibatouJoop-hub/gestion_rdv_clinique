import { Routes } from '@angular/router';

export default [
  {
    path: '',
    title: "Liste d'attente · Teranga RDV",
    data: { titre: "Liste d'attente" },
    loadComponent: () => import('../../shared/components/en-construction/en-construction').then((m) => m.EnConstructionComponent),
  },
] satisfies Routes;
