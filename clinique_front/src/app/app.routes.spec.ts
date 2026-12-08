import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Route, Routes } from '@angular/router';
import { Role } from './core/models/utilisateur.model';
import { routes } from './app.routes';
import { deposerSession } from './testing/session';

type ModuleRoutes = { default: Routes };
type Redirection = (route: ActivatedRouteSnapshot) => string;

async function routesEnfants(route: Route): Promise<Routes> {
  const charge = (await route.loadChildren!()) as ModuleRoutes;
  return charge.default;
}

function redirectionRacine(role: Role | null): string {
  sessionStorage.clear();
  if (role) {
    deposerSession(role);
  }
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [provideHttpClient()] });
  const racine = routes.find((r) => r.path === '')!;
  return TestBed.runInInjectionContext(() => (racine.redirectTo as Redirection)({} as ActivatedRouteSnapshot));
}

describe('Routes de l’application', () => {
  afterEach(() => sessionStorage.clear());

  it('redirige la racine selon la session et le rôle', () => {
    expect(redirectionRacine(null)).toBe('/connexion');
    expect(redirectionRacine('SECRETAIRE')).toBe('/accueil');
    expect(redirectionRacine('MEDECIN')).toBe('/medecin/agenda');
  });

  it('protège chaque fonctionnalité sauf la connexion', () => {
    for (const route of routes.filter((r) => r.loadChildren)) {
      expect(route.canActivate?.length ?? 0).toBeGreaterThan(0);
    }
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

  it('réserve les comptes au rôle ADMIN', async () => {
    const admin = routes.find((r) => r.path === 'admin')!;
    const enfants = await routesEnfants(admin);
    expect(enfants.map((r) => r.path)).toEqual(['', 'medecins', 'creneaux', 'notifications', 'comptes']);
    expect(enfants.find((r) => r.path === 'comptes')?.canActivate?.length).toBe(1);
  });
});
