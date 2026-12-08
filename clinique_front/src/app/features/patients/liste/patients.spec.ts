import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { erreurInterceptor } from '../../../core/interceptors/erreur.interceptor';
import { ReferentielService } from '../../../core/services/referentiel.service';
import { medecin, page, patient, rdv } from '../../../testing/donnees';
import { PatientListComponent } from './patients';

describe('PatientListComponent', () => {
  let harnais: RouterTestingHarness;
  let http: HttpTestingController;

  const PATIENTS = [
    patient(1, 'Aminata', 'Diallo', 1),
    patient(2, 'Rokhaya', 'Faye', 5),
  ];

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'patients', component: PatientListComponent }], withComponentInputBinding()),
        provideHttpClient(withInterceptors([erreurInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    TestBed.inject(ReferentielService).enregistrerMedecin(medecin(2, 'Fatou', 'Ndiaye'));
    http = TestBed.inject(HttpTestingController);
    harnais = await RouterTestingHarness.create();
  });

  const element = (): HTMLElement => harnais.routeNativeElement!;

  async function ouvrir(url = '/patients'): Promise<void> {
    await harnais.navigateByUrl(url, PatientListComponent);
    const req = http.expectOne((r) => r.url === '/api/patients');
    expect(req.request.params.get('sort')).toBe('nom,asc');
    req.flush(page(PATIENTS));
    await harnais.fixture.whenStable();
  }

  function repondreFiche(): void {
    http.expectOne('/api/patients/1').flush(PATIENTS[0]!);
    http.expectOne((r) => r.url === '/api/rendez-vous').flush(
      page([rdv(5, '2026-11-18T09:30:00', 'CONFIRME', 1, 2), rdv(4, '2026-10-06T10:00:00', 'HONORE', 1, 2)]),
    );
    http.expectOne((r) => r.url === '/api/notifications').flush(
      page([{ id: 1, patientId: 1, medecinId: null, type: 'RDV_RAPPEL', message: 'Rappel', lue: true, creeLe: '2026-11-17T08:00:00' }]),
    );
  }

  it('affiche pénalités et état, et recherche côté serveur', async () => {
    await ouvrir();
    const lignes = [...element().querySelectorAll('tbody tr')].map((tr) => tr.textContent ?? '');
    expect(lignes[0]).toContain('1 / 5');
    expect(lignes[0]).toContain('Actif');
    expect(lignes[1]).toContain('5 / 5');
    expect(lignes[1]).toContain('Bloqué');

    const champ = element().querySelector<HTMLInputElement>('input[type=search]')!;
    champ.value = 'faye';
    champ.dispatchEvent(new Event('input'));
    element().querySelector('form[role=search]')!.dispatchEvent(new Event('submit'));
    const req = http.expectOne((r) => r.url === '/api/patients');
    expect(req.request.params.get('recherche')).toBe('faye');
    expect(req.request.params.get('page')).toBe('0');
    req.flush(page([]));
    await harnais.fixture.whenStable();
    expect(element().textContent).toContain('Aucun patient ne correspond à « faye »');
  });

  it('ouvre la fiche depuis l’URL avec historique et notifications', async () => {
    await ouvrir('/patients?fiche=1');
    repondreFiche();
    await harnais.fixture.whenStable();
    const fiche = element().querySelector('app-fiche-patient')!;
    expect(fiche.querySelector('h2')?.textContent).toContain('Fiche patient : Aminata Diallo');
    expect(fiche.textContent).toContain('18/11 09:30 Cardiologie');
    expect(fiche.textContent).toContain('Honoré');
    expect(fiche.textContent).toContain('Rappel J-1 17/11');
    expect(fiche.querySelector('a.bouton-primaire')?.getAttribute('href')).toBe('/rendez-vous/nouveau?patientId=1');

    fiche.querySelector<HTMLButtonElement>('.fermer')!.click();
    await harnais.fixture.whenStable();
    expect(element().querySelector('app-fiche-patient')).toBeNull();
  });

  it('ouvre la fiche avec le bouton « Fiche »', async () => {
    await ouvrir();
    element().querySelector<HTMLButtonElement>('tbody tr .bouton-lien')!.click();
    await harnais.fixture.whenStable();
    repondreFiche();
    await harnais.fixture.whenStable();
    expect(element().querySelector('app-fiche-patient')?.textContent).toContain('aminata@mail.com');
  });

  it('modifie un patient puis recharge la liste', async () => {
    await ouvrir();
    element().querySelectorAll<HTMLButtonElement>('tbody tr .bouton-lien')[1]!.click();
    await harnais.fixture.whenStable();
    const telephone = element().querySelector<HTMLInputElement>('#patient-telephone')!;
    expect(element().querySelector<HTMLInputElement>('#patient-prenom')!.value).toBe('Aminata');
    telephone.value = '78 000 00 00';
    telephone.dispatchEvent(new Event('input'));
    element().querySelector('app-formulaire-patient form')!.dispatchEvent(new Event('submit'));
    const req = http.expectOne({ method: 'PUT', url: '/api/patients/1' });
    expect(req.request.body.telephone).toBe('78 000 00 00');
    req.flush({ ...PATIENTS[0]!, telephone: '78 000 00 00' });
    http.expectOne((r) => r.url === '/api/patients').flush(page(PATIENTS));
    await harnais.fixture.whenStable();
    expect(element().querySelector('app-formulaire-patient')).toBeNull();
  });

  it('ouvre la création depuis l’URL (?nouveau=1)', async () => {
    await ouvrir('/patients?nouveau=1');
    expect(element().querySelector('app-formulaire-patient h2')?.textContent).toContain('Nouveau patient');
  });
});
