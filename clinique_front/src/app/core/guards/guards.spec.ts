import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, GuardResult, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { Role } from '../models/utilisateur.model';
import { ToastService } from '../services/toast.service';
import { deposerSession } from '../../testing/session';
import { authGuard, sansSessionGuard } from './auth.guard';
import { roleGuard } from './role.guard';

function executer(garde: CanActivateFn, role: Role | null): GuardResult {
  sessionStorage.clear();
  if (role) {
    deposerSession(role);
  }
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
  return TestBed.runInInjectionContext(
    () => garde({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot) as GuardResult,
  );
}

function cible(resultat: GuardResult): string {
  return resultat instanceof UrlTree ? resultat.toString() : String(resultat);
}

describe('Gardes', () => {
  afterEach(() => sessionStorage.clear());

  it('authGuard : laisse passer un utilisateur connecté, renvoie les autres à la connexion', () => {
    expect(executer(authGuard, 'SECRETAIRE')).toBe(true);
    expect(cible(executer(authGuard, null))).toBe('/connexion');
  });

  it('sansSessionGuard : renvoie un utilisateur connecté vers l’accueil de son rôle', () => {
    expect(executer(sansSessionGuard, null)).toBe(true);
    expect(cible(executer(sansSessionGuard, 'ADMIN'))).toBe('/accueil');
    expect(cible(executer(sansSessionGuard, 'MEDECIN'))).toBe('/medecin/agenda');
  });

  it('roleGuard : accepte les rôles demandés', () => {
    expect(executer(roleGuard('ADMIN', 'SECRETAIRE'), 'SECRETAIRE')).toBe(true);
    expect(executer(roleGuard('ADMIN'), 'ADMIN')).toBe(true);
  });

  it('roleGuard : redirige un rôle insuffisant vers son accueil avec un message', () => {
    expect(cible(executer(roleGuard('ADMIN'), 'SECRETAIRE'))).toBe('/accueil');
    expect(TestBed.inject(ToastService).toasts()[0]?.message).toContain('administrateur');
    expect(cible(executer(roleGuard('ADMIN', 'SECRETAIRE'), 'MEDECIN'))).toBe('/medecin/agenda');
  });

  it('roleGuard : renvoie à la connexion sans session', () => {
    expect(cible(executer(roleGuard('ADMIN'), null))).toBe('/connexion');
  });
});
