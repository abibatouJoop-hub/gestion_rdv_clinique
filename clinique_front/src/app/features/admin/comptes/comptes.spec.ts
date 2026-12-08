import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Utilisateur } from '../../../core/models/utilisateur.model';
import { erreurInterceptor } from '../../../core/interceptors/erreur.interceptor';
import { ReferentielService } from '../../../core/services/referentiel.service';
import { ToastService } from '../../../core/services/toast.service';
import { medecin, page } from '../../../testing/donnees';
import { deposerSession } from '../../../testing/session';
import { ComptesComponent } from './comptes';

/** Valeur factice propre aux tests, jamais un vrai mot de passe. */
const MOT_DE_PASSE_FACTICE = 'factice-pour-test';

describe('ComptesComponent', () => {
  let fixture: ComponentFixture<ComptesComponent>;
  let element: HTMLElement;
  let http: HttpTestingController;

  const COMPTES: Utilisateur[] = [
    { id: 1, email: 'personnel@clinique.sn', role: 'ADMIN', medecinId: null, actif: true },
    { id: 2, email: 'f.ndiaye@clinique.sn', role: 'MEDECIN', medecinId: 2, actif: true },
    { id: 3, email: 'accueil@clinique.sn', role: 'SECRETAIRE', medecinId: null, actif: false },
  ];

  beforeEach(async () => {
    sessionStorage.clear();
    deposerSession('ADMIN');
    TestBed.configureTestingModule({
      imports: [ComptesComponent],
      providers: [provideHttpClient(withInterceptors([erreurInterceptor])), provideHttpClientTesting()],
    });
    TestBed.inject(ReferentielService).enregistrerMedecin(medecin(2, 'Fatou', 'Ndiaye'));
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ComptesComponent);
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    const req = http.expectOne((r) => r.url === '/api/utilisateurs');
    expect(req.request.params.toString()).toBe('page=0&size=10&sort=email,asc');
    req.flush(page(COMPTES));
    await fixture.whenStable();
  });

  afterEach(() => sessionStorage.clear());

  function bouton(texte: string, racine: ParentNode = element): HTMLButtonElement {
    return [...racine.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === texte)!;
  }

  function saisir(selecteur: string, valeur: string): void {
    const champ = element.querySelector<HTMLInputElement | HTMLSelectElement>(selecteur)!;
    champ.value = valeur;
    champ.dispatchEvent(new Event(champ instanceof HTMLSelectElement ? 'change' : 'input'));
  }

  it('liste les comptes sans proposer de désactiver le sien', () => {
    const lignes = [...element.querySelectorAll('tbody tr')];
    expect(lignes[0]!.textContent).toContain('(vous)');
    expect(lignes[0]!.querySelector('button')).toBeNull();
    expect(lignes[1]!.textContent).toContain('Médecin');
    expect(lignes[1]!.textContent).toContain('Dr Fatou Ndiaye');
    expect(lignes[1]!.querySelector('button')!.textContent).toContain('Désactiver');
    expect(lignes[2]!.textContent).toContain('Désactivé');
    expect(lignes[2]!.querySelector('button')!.textContent).toContain('Réactiver');
  });

  it('désactive après confirmation et réactive', async () => {
    bouton('Désactiver').click();
    await fixture.whenStable();
    bouton('Oui, désactiver', element.querySelector('app-confirm-dialog')!).click();
    http.expectOne({ method: 'PATCH', url: '/api/utilisateurs/2/desactivation' }).flush({ ...COMPTES[1], actif: false });
    await fixture.whenStable();
    expect(element.querySelector('app-confirm-dialog')).toBeNull();
    expect(element.querySelectorAll('tbody tr')[1]!.textContent).toContain('Désactivé');

    [...element.querySelectorAll<HTMLButtonElement>('tbody button')][1]!.click();
    http.expectOne({ method: 'PATCH', url: '/api/utilisateurs/3/activation' }).flush({ ...COMPTES[2], actif: true });
    await fixture.whenStable();
    expect(TestBed.inject(ToastService).toasts().at(-1)?.message).toBe('Compte accueil@clinique.sn réactivé.');
  });

  it('crée un compte médecin : médecin obligatoire, mots de passe identiques', async () => {
    bouton('Nouveau compte').click();
    await fixture.whenStable();
    expect(element.querySelector('#compte-medecin')).toBeNull();
    expect(element.querySelector<HTMLInputElement>('#compte-mot-de-passe')!.type).toBe('password');

    saisir('#compte-email', 'm.sow@clinique.sn');
    saisir('#compte-role', 'MEDECIN');
    saisir('#compte-mot-de-passe', MOT_DE_PASSE_FACTICE);
    saisir('#compte-confirmation', `${MOT_DE_PASSE_FACTICE}-autre`);
    await fixture.whenStable();
    bouton('Créer le compte').click();
    await fixture.whenStable();
    expect(element.textContent).toContain('Les deux mots de passe sont différents.');
    expect(element.textContent).toContain('Un compte médecin doit être lié à un médecin.');
    http.expectNone((r) => r.method === 'POST');

    saisir('#compte-confirmation', MOT_DE_PASSE_FACTICE);
    const choix = element.querySelector<HTMLSelectElement>('#compte-medecin')!;
    choix.value = choix.options[1]!.value;
    choix.dispatchEvent(new Event('change'));
    bouton('Créer le compte').click();
    const post = http.expectOne({ method: 'POST', url: '/api/utilisateurs' });
    expect(post.request.body).toEqual({ email: 'm.sow@clinique.sn', motDePasse: MOT_DE_PASSE_FACTICE, role: 'MEDECIN', medecinId: 2 });
    post.flush({ statut: 409, code: null, message: 'Ce médecin possède déjà un compte' }, { status: 409, statusText: 'Conflict' });
    await fixture.whenStable();
    expect(element.querySelector('app-formulaire-compte [role=alert]')!.textContent).toContain('déjà un compte');
  });

  it('n’envoie pas de médecin pour un compte secrétaire', async () => {
    bouton('Nouveau compte').click();
    await fixture.whenStable();
    saisir('#compte-email', 'accueil2@clinique.sn');
    saisir('#compte-mot-de-passe', MOT_DE_PASSE_FACTICE);
    saisir('#compte-confirmation', MOT_DE_PASSE_FACTICE);
    bouton('Créer le compte').click();
    const post = http.expectOne({ method: 'POST', url: '/api/utilisateurs' });
    expect(post.request.body).toEqual({ email: 'accueil2@clinique.sn', motDePasse: MOT_DE_PASSE_FACTICE, role: 'SECRETAIRE', medecinId: null });
    post.flush({ id: 4, email: 'accueil2@clinique.sn', role: 'SECRETAIRE', medecinId: null, actif: true });
    await fixture.whenStable();
    expect(element.querySelector('app-formulaire-compte')).toBeNull();
    http.expectOne((r) => r.url === '/api/utilisateurs');
  });
});
