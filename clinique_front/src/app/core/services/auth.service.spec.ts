import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { deposerSession } from '../../testing/session';
import { AuthService, MESSAGE_SESSION_EXPIREE } from './auth.service';

const CLE = 'teranga-rdv.session';

function creerService(): { auth: AuthService; http: HttpTestingController } {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { auth: TestBed.inject(AuthService), http: TestBed.inject(HttpTestingController) };
}

function connecter(auth: AuthService, http: HttpTestingController, expireDansSecondes = 3600): void {
  auth.connexion({ email: 'secretaire@clinique.sn', motDePasse: 'motdepasse' }).subscribe();
  const post = http.expectOne('/api/auth/connexion');
  expect(post.request.method).toBe('POST');
  expect(post.request.body).toEqual({ email: 'secretaire@clinique.sn', motDePasse: 'motdepasse' });
  post.flush({
    token: 'abc.def.ghi',
    type: 'Bearer',
    expireDansSecondes,
    email: 'secretaire@clinique.sn',
    role: 'SECRETAIRE',
    medecinId: null,
  });
  const moi = http.expectOne('/api/auth/moi');
  expect(moi.request.headers.get('Authorization')).toBe('Bearer abc.def.ghi');
  moi.flush({ id: 4, email: 'secretaire@clinique.sn', role: 'SECRETAIRE', medecinId: null });
}

describe('AuthService', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('se connecte, expose l’utilisateur en signals et conserve la session sans mot de passe', () => {
    const { auth, http } = creerService();
    expect(auth.estConnecte()).toBe(false);
    connecter(auth, http);
    expect(auth.estConnecte()).toBe(true);
    expect(auth.jeton()).toBe('abc.def.ghi');
    expect(auth.utilisateur()).toEqual({ id: 4, email: 'secretaire@clinique.sn', role: 'SECRETAIRE', medecinId: null });
    const stocke = sessionStorage.getItem(CLE) ?? '';
    expect(stocke).toContain('abc.def.ghi');
    expect(stocke).not.toContain('motdepasse');
    http.verify();
  });

  it('restaure la session au rechargement', () => {
    deposerSession('MEDECIN', 'jeton-restaure', 3);
    const { auth } = creerService();
    expect(auth.jeton()).toBe('jeton-restaure');
    expect(auth.role()).toBe('MEDECIN');
    expect(auth.utilisateur()?.medecinId).toBe(3);
  });

  it('ignore une session expirée ou mal formée', () => {
    sessionStorage.setItem(CLE, JSON.stringify({ jeton: 'x', expireLe: Date.now() - 1, utilisateur: { id: 1, email: 'a', role: 'ADMIN', medecinId: null } }));
    expect(creerService().auth.estConnecte()).toBe(false);
    expect(sessionStorage.getItem(CLE)).toBeNull();

    TestBed.resetTestingModule();
    sessionStorage.setItem(CLE, '{pas du json');
    expect(creerService().auth.estConnecte()).toBe(false);
  });

  it('reste utilisable si le stockage est indisponible', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('stockage bloqué');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('stockage bloqué');
    });
    const { auth, http } = creerService();
    expect(auth.estConnecte()).toBe(false);
    connecter(auth, http);
    expect(auth.estConnecte()).toBe(true);
  });

  it('se déconnecte et efface la session', () => {
    deposerSession();
    const { auth } = creerService();
    auth.deconnexion();
    expect(auth.estConnecte()).toBe(false);
    expect(auth.jeton()).toBeNull();
    expect(sessionStorage.getItem(CLE)).toBeNull();
    expect(auth.messageConnexion()).toBeNull();
  });

  it('expire la session à l’échéance du jeton et redirige', () => {
    vi.useFakeTimers();
    const { auth, http } = creerService();
    const redirection = vi.fn();
    auth.definirRedirectionDeconnexion(redirection);
    connecter(auth, http, 60);
    vi.advanceTimersByTime(59_000);
    expect(auth.estConnecte()).toBe(true);
    vi.advanceTimersByTime(1_000);
    expect(auth.estConnecte()).toBe(false);
    expect(auth.messageConnexion()).toBe(MESSAGE_SESSION_EXPIREE);
    expect(redirection).toHaveBeenCalledTimes(1);
  });

  it('n’expire pas une session déjà fermée', () => {
    const { auth } = creerService();
    const redirection = vi.fn();
    auth.definirRedirectionDeconnexion(redirection);
    auth.expirer();
    expect(redirection).not.toHaveBeenCalled();
  });
});
