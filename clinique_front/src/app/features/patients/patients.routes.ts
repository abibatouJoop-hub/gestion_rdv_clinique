import { Routes } from '@angular/router';

export default [
  {
    path: '',
    title: 'Patients · Teranga RDV',
    loadComponent: () => import('./liste/patients').then((m) => m.PatientListComponent),
  },
] satisfies Routes;
