import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { erreurInterceptor } from '../../../core/interceptors/erreur.interceptor';
import { HORLOGE } from '../../../core/services/horloge';
import { ReferentielService } from '../../../core/services/referentiel.service';
import { MAINTENANT_TEST, medecin, page, patient, rdv } from '../../../testing/donnees';
import { DashboardComponent } from './tableau-de-bord';

describe('DashboardComponent', () => {
  let fixture: ComponentFixture<DashboardComponent>;
  let element: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([erreurInterceptor])),
        provideHttpClientTesting(),
        { provide: HORLOGE, useValue: () => MAINTENANT_TEST },
      ],
    });
    const referentiel = TestBed.inject(ReferentielService);
    referentiel.enregistrerPatient(patient(1, 'Aminata', 'Diallo', 1));
    referentiel.enregistrerPatient(patient(2, 'Cheikh', 'Mbaye'));
    referentiel.enregistrerPatient(patient(3, 'Rokhaya', 'Faye', 5));
    referentiel.enregistrerMedecin(medecin(2, 'Fatou', 'Ndiaye'));
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(DashboardComponent);
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  function repondre(): void {
    http.expectOne((r) => r.url === '/api/rendez-vous').flush(
      page([
        rdv(1, '2026-11-16T08:30:00', 'CONFIRME', 1),
        rdv(2, '2026-11-16T11:00:00', 'CONFIRME', 2),
        rdv(3, '2026-11-16T09:30:00', 'ABSENT', 3),
        rdv(4, '2026-11-16T09:00:00', 'ANNULE', 2),
        rdv(5, '2026-11-18T09:30:00', 'CONFIRME', 1),
      ]),
    );
    http.expectOne('/api/rendez-vous/attente').flush([
      { id: 1, patientId: 1, creneauId: 5, position: 1 },
      { id: 2, patientId: 2, creneauId: 5, position: 2 },
    ]);
    const creneaux = http.match((r) => r.url === '/api/creneaux');
    expect(creneaux.map((r) => r.request.params.get('date'))).toEqual([
      '2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22',
    ]);
    creneaux.forEach((req, i) => {
      const jour = req.request.params.get('date')!;
      const contenu = [{ id: 100 + i, medecinId: 2, medecinNom: 'Fatou Ndiaye', debut: `${jour}T14:00:00`, fin: `${jour}T14:30:00`, libre: true }];
      if (i === 0) {
        contenu.push({ ...contenu[0]!, id: 99, debut: `${jour}T09:00:00` }); // déjà passé : non compté
      }
      req.flush(page(contenu));
    });
    http.expectOne((r) => r.url === '/api/notifications').flush(
      page([
        { id: 1, patientId: 2, medecinId: null, type: 'RDV_RAPPEL', message: '', lue: false, creeLe: '2026-11-16T07:00:00' },
        { id: 2, patientId: 1, medecinId: null, type: 'RDV_RAPPEL', message: '', lue: false, creeLe: '2026-11-16T07:00:00' },
      ]),
    );
  }

  function lignes(): HTMLElement[] {
    return [...element.querySelectorAll<HTMLElement>('app-liste-rendez-vous .ligne')];
  }

  it('affiche les quatre indicateurs et la date du jour', async () => {
    expect(element.querySelector('[role=status]')?.textContent).toContain('Chargement');
    repondre();
    await fixture.whenStable();
    expect(element.querySelector('.page-sous-titre')?.textContent).toContain('lundi 16 novembre 2026');
    const valeurs = [...element.querySelectorAll('.valeur')].map((v) => v.textContent?.trim());
    expect(valeurs).toEqual(['3', '7', '2', '1']);
    const aTraiter = element.querySelector('app-a-traiter')?.textContent ?? '';
    expect(aTraiter).toContain('2 rappels J-1 envoyés aujourd’hui');
    expect(aTraiter).toContain('1 rendez-vous passé à pointer');
    expect(aTraiter).toContain('Patient bloqué : Rokhaya Faye (5 pts)');
  });

  it('n’affiche « Présent » que pour un rendez-vous confirmé dont l’heure est passée', async () => {
    repondre();
    await fixture.whenStable();
    expect(lignes().map((l) => l.querySelector('.titre')?.textContent?.trim())).toEqual([
      '08:30 · Aminata Diallo',
      '11:00 · Cheikh Mbaye',
      '09:30 · Rokhaya Faye',
      '09:00 · Cheikh Mbaye',
    ]);
    const boutons = lignes().map((l) => [...l.querySelectorAll('button')].map((b) => b.textContent?.trim()));
    expect(boutons).toEqual([['Présent', 'Marquer absent'], [], [], []]);
  });

  it('enregistre la présence et met la ligne à jour', async () => {
    repondre();
    await fixture.whenStable();
    lignes()[0]!.querySelector<HTMLButtonElement>('button')!.click();
    const req = http.expectOne('/api/rendez-vous/1/presence');
    expect(req.request.method).toBe('POST');
    req.flush(rdv(1, '2026-11-16T08:30:00', 'HONORE', 1));
    await fixture.whenStable();
    expect(lignes()[0]!.textContent).toContain('Honoré');
    expect(lignes()[0]!.querySelectorAll('button').length).toBe(0);
  });

  it('affiche l’erreur et permet de réessayer', async () => {
    http.expectOne((r) => r.url === '/api/rendez-vous').flush({ message: 'Erreur interne' }, { status: 500, statusText: 'Erreur' });
    await fixture.whenStable();
    expect(element.querySelector('[role=alert]')?.textContent).toContain('Erreur interne');
    http.match(() => true); // requêtes annulées par forkJoin après l'échec
    element.querySelector<HTMLButtonElement>('app-etat-erreur button')!.click();
    repondre();
    await fixture.whenStable();
    expect(element.querySelectorAll('.valeur').length).toBe(4);
  });
});
