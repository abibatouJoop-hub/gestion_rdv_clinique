import { Routes } from '@angular/router';

export default [
  { path: '', pathMatch: 'full', redirectTo: 'agenda' },
  {
    path: 'agenda',
    title: 'Mon agenda · Teranga RDV',
    loadComponent: () => import('./agenda/agenda').then((m) => m.AgendaComponent),
  },
  {
    path: 'notifications',
    title: 'Mes notifications · Teranga RDV',
    loadComponent: () => import('./notifications/mes-notifications').then((m) => m.MesNotificationsComponent),
  },
] satisfies Routes;
