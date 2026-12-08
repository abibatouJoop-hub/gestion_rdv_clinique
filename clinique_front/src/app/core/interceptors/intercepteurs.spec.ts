import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ErreurApi } from '../models/erreur-api.model';
import { AuthService, MESSAGE_SESSION_EXPIREE } from '../services/auth.service';
import { deposerSession } from '../../testing/session';
import { authInterceptor } from './auth.interceptor';
import { erreurInterceptor } from './erreur.interceptor';

describe('Intercepteurs', () => {
  let http: HttpClient;
  let controle: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    sessionStorage.clear();
    deposerSession('SECRETAIRE', 'jeton-123');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([erreurInterceptor, authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    controle = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => controle.verify());

  /** Lance une requête GET et renvoie l'erreur reçue par l'appelant. */
  function erreurPour(url: string, corps: object | null, status: number): ErreurApi | undefined {
    let recue: ErreurApi | undefined;
    http.get(url).subscribe({ error: (e: ErreurApi) => (recue = e) });
    controle.expectOne(url).flush(corps, { status, statusText: 'Erreur' });
    return recue;
  }

  describe('authInterceptor', () => {
    it('ajoute le jeton aux appels de l’API', () => {
      http.get('/api/patients').subscribe();
      const req = controle.expectOne('/api/patients');
      expect(req.request.headers.get('Authorization')).toBe('Bearer jeton-123');
      req.flush({});
    });

    it('n’ajoute pas le jeton à la connexion ni hors de l’API', () => {
      http.post('/api/auth/connexion', {}).subscribe();
      http.get('/assets/teranga-logo.svg').subscribe();
      expect(controle.expectOne('/api/auth/connexion').request.headers.has('Authorization')).toBe(false);
      expect(controle.expectOne('/assets/teranga-logo.svg').request.headers.has('Authorization')).toBe(false);
      controle.match(() => true).forEach((r) => r.flush({}));
    });

    it('déconnecte et redirige sur 401', () => {
      const redirection = vi.fn();
      auth.definirRedirectionDeconnexion(redirection);
      const erreur = erreurPour('/api/patients', { code: 'NON_AUTHENTIFIE', message: 'Authentification requise ou jeton invalide' }, 401);
      expect(auth.estConnecte()).toBe(false);
      expect(auth.messageConnexion()).toBe(MESSAGE_SESSION_EXPIREE);
      expect(redirection).toHaveBeenCalledTimes(1);
      expect(erreur?.code).toBe('NON_AUTHENTIFIE');
    });

    it('ne déconnecte pas sur un 401 de la connexion', () => {
      const expirer = vi.spyOn(auth, 'expirer');
      http.post('/api/auth/connexion', {}).subscribe({ error: () => undefined });
      controle
        .expectOne('/api/auth/connexion')
        .flush({ code: 'IDENTIFIANTS_INVALIDES', message: 'Identifiants invalides' }, { status: 401, statusText: 'Unauthorized' });
      expect(expirer).not.toHaveBeenCalled();
    });

    it('ne déconnecte pas sur un 403', () => {
      erreurPour('/api/utilisateurs', { code: 'ACCES_REFUSE', message: 'Refusé' }, 403);
      expect(auth.estConnecte()).toBe(true);
    });
  });

  describe('erreurInterceptor', () => {
    it('normalise une erreur métier dont le code est numérique', () => {
      expect(erreurPour('/api/rendez-vous', { code: 409, message: 'Quota atteint : 3 rendez-vous à venir au maximum par patient', details: [] }, 409)).toEqual({
        statut: 409,
        code: null,
        message: 'Quota atteint : 3 rendez-vous à venir au maximum par patient',
        details: [],
      });
    });

    it('conserve le code de sécurité et les détails de validation', () => {
      expect(erreurPour('/api/utilisateurs', { code: 'ACCES_REFUSE', message: 'Refusé' }, 403)?.code).toBe('ACCES_REFUSE');
      expect(erreurPour('/api/patients', { code: 400, message: 'Données invalides', details: ['email : doit être une adresse valide'] }, 400)?.details).toEqual([
        'email : doit être une adresse valide',
      ]);
    });

    it('fournit un message quand le corps est absent ou le serveur injoignable', () => {
      expect(erreurPour('/api/patients/9', null, 404)?.message).toBe('Élément introuvable.');
      let recue: ErreurApi | undefined;
      http.get('/api/medecins').subscribe({ error: (e: ErreurApi) => (recue = e) });
      controle.expectOne('/api/medecins').error(new ProgressEvent('error'), { status: 0 });
      expect(recue?.statut).toBe(0);
      expect(recue?.message).toContain('Serveur injoignable');
    });
  });
});
