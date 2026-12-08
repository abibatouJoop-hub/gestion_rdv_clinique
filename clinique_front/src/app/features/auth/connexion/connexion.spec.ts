import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { authInterceptor } from '../../../core/interceptors/auth.interceptor';
import { erreurInterceptor } from '../../../core/interceptors/erreur.interceptor';
import { LoginComponent } from './connexion';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let element: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([erreurInterceptor, authInterceptor])),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(LoginComponent);
    element = fixture.nativeElement as HTMLElement;
    http = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  function saisir(selecteur: string, valeur: string): void {
    const champ = element.querySelector<HTMLInputElement>(selecteur)!;
    champ.value = valeur;
    champ.dispatchEvent(new Event('input'));
  }

  async function soumettre(): Promise<void> {
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  it('affiche les erreurs de validation sans appeler l’API', async () => {
    await soumettre();
    const erreurs = [...element.querySelectorAll('.champ-erreur')].map((e) => e.textContent?.trim());
    expect(erreurs).toEqual(['L’adresse e-mail est obligatoire.', 'Le mot de passe est obligatoire.']);

    saisir('#connexion-email', 'pas-un-email');
    await soumettre();
    expect(element.querySelector('#connexion-email-erreur')?.textContent).toContain('adresse e-mail valide');
    http.expectNone('/api/auth/connexion');
  });

  it('affiche le message du back sur 401 et vide le mot de passe', async () => {
    saisir('#connexion-email', 'secretaire@clinique.sn');
    saisir('#connexion-mot-de-passe', 'mauvais');
    await soumettre();
    expect(element.querySelector<HTMLButtonElement>('button[type=submit]')?.textContent).toContain('Connexion…');
    http
      .expectOne('/api/auth/connexion')
      .flush({ code: 'IDENTIFIANTS_INVALIDES', message: 'Identifiants invalides' }, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable();
    expect(element.querySelector('[role=alert]')?.textContent).toContain('Identifiants invalides');
    expect(element.querySelector<HTMLInputElement>('#connexion-mot-de-passe')?.value).toBe('');
    expect(element.querySelector<HTMLButtonElement>('button[type=submit]')?.disabled).toBe(false);
  });

  it('redirige vers l’accueil du rôle après la connexion', async () => {
    const navigation = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    saisir('#connexion-email', 'medecin@clinique.sn');
    saisir('#connexion-mot-de-passe', 'motdepasse');
    await soumettre();
    http.expectOne('/api/auth/connexion').flush({
      token: 't', type: 'Bearer', expireDansSecondes: 3600, email: 'medecin@clinique.sn', role: 'MEDECIN', medecinId: 2,
    });
    http.expectOne('/api/auth/moi').flush({ id: 9, email: 'medecin@clinique.sn', role: 'MEDECIN', medecinId: 2 });
    expect(navigation).toHaveBeenCalledWith('/medecin/agenda');
  });

  it('garde les liens inactifs avec l’infobulle et sans encart « Maquette »', () => {
    const liens = [...element.querySelectorAll<HTMLButtonElement>('.lien-inactif')];
    expect(liens.map((l) => l.title)).toEqual(['Bientôt disponible', 'Bientôt disponible']);
    expect(liens.every((l) => l.getAttribute('aria-disabled') === 'true')).toBe(true);
    expect(element.textContent).not.toContain('Maquette');
    expect(element.textContent).toContain('Teranga RDV');
  });
});
