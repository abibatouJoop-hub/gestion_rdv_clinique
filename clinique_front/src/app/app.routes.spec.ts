import { Route, Routes } from '@angular/router';
import { routes } from './app.routes';

type ModuleRoutes = { default: Routes };

async function routesEnfants(route: Route): Promise<Routes> {
  const charge = (await route.loadChildren!()) as ModuleRoutes;
  return charge.default;
}

describe('Routes de l’application', () => {
  it('redirige la racine vers l’accueil', () => {
    const racine = routes.find((r) => r.path === '');
    expect(racine?.redirectTo).toBe('accueil');
  });

  it('charge chaque fonctionnalité paresseusement', async () => {
    const paresseuses = routes.filter((r) => r.loadChildren);
    expect(paresseuses.map((r) => r.path)).toEqual([
      'connexion',
      'accueil',
      'rendez-vous',
      'attente',
      'patients',
      'admin',
      'medecin',
    ]);
    for (const route of paresseuses) {
      const enfants = await routesEnfants(route);
      for (const enfant of enfants.filter((e) => e.loadComponent)) {
        expect(await enfant.loadComponent!()).toBeTruthy();
      }
    }
  });

  it('déclare les chemins de l’administration', async () => {
    const admin = routes.find((r) => r.path === 'admin')!;
    const chemins = (await routesEnfants(admin)).map((r) => r.path);
    expect(chemins).toEqual(['', 'medecins', 'creneaux', 'notifications', 'comptes']);
  });
});
