import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { erreurInterceptor } from '../../../core/interceptors/erreur.interceptor';
import { HORLOGE } from '../../../core/services/horloge';
import { ReferentielService } from '../../../core/services/referentiel.service';
import { MAINTENANT_TEST, medecin, page, patient, rdv } from '../../../testing/donnees';
import { PlanningComponent } from './planning';

describe('PlanningComponent', () => {
  let fixture: ComponentFixture<PlanningComponent>;
  let element: HTMLElement;
  let http: HttpTestingController;

  const RDVS = [
    rdv(1, '2026-11-16T08:30:00', 'CONFIRME', 1, 2),
    rdv(2, '2026-11-16T09:30:00', 'ABSENT', 2, 2),
    rdv(3, '2026-11-17T08:00:00', 'CONFIRME', 1, 3),
    rdv(4, '2026-11-20T09:30:00', 'CONFIRME', 2, 3),
    rdv(5, '2026-11-17T10:00:00', 'ANNULE', 2, 3),
  ];

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [PlanningComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([erreurInterceptor])),
        provideHttpClientTesting(),
        { provide: HORLOGE, useValue: () => MAINTENANT_TEST },
      ],
    });
    const referentiel = TestBed.inject(ReferentielService);
    referentiel.enregistrerPatient(patient(1, 'Aminata', 'Diallo'));
    referentiel.enregistrerPatient(patient(2, 'Cheikh', 'Mbaye'));
    referentiel.enregistrerMedecin(medecin(2, 'Fatou', 'Ndiaye'));
    referentiel.enregistrerMedecin(medecin(3, 'Moussa', 'Sow', 'Dermatologie'));
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PlanningComponent);
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  function requeteRdv() {
    return http.expectOne((r) => r.url === '/api/rendez-vous');
  }

  function lignes(): HTMLTableRowElement[] {
    return [...element.querySelectorAll<HTMLTableRowElement>('tbody tr')];
  }

  function actions(ligne: HTMLTableRowElement): string[] {
    return [...ligne.querySelectorAll('.actions-ligne > *')].map((a) => a.textContent?.trim() ?? '');
  }

  it('charge une page serveur puis filtre par statut', async () => {
    const req = requeteRdv();
    expect(req.request.params.toString()).toBe('page=0&size=10&sort=debut,asc');
    req.flush(page(RDVS));
    await fixture.whenStable();
    expect(lignes().length).toBe(5);
    expect(element.querySelector('.resume')?.textContent).toContain('5 résultats · page 1 sur 1');

    [...element.querySelectorAll<HTMLButtonElement>('.pastille')].find((b) => b.textContent?.trim() === 'Annulés')!.click();
    expect(requeteRdv().request.params.get('statut')).toBe('ANNULE');
  });

  it('filtre par médecin côté client', async () => {
    requeteRdv().flush(page(RDVS));
    await fixture.whenStable();
    const select = element.querySelector<HTMLSelectElement>('#planning-medecin')!;
    select.value = select.options[2]!.value; // Dr Moussa Sow
    select.dispatchEvent(new Event('change'));
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    const req = requeteRdv();
    expect(req.request.params.get('size')).toBe('1000');
    req.flush(page(RDVS));
    await fixture.whenStable();
    expect(lignes().map((l) => l.cells[0]!.textContent?.trim())).toEqual([
      'Mar. 17 nov. · 08:00',
      'Mar. 17 nov. · 10:00',
      'Ven. 20 nov. · 09:30',
    ]);
  });

  it('propose les actions selon le statut et l’heure', async () => {
    requeteRdv().flush(page(RDVS));
    await fixture.whenStable();
    const parId = (id: number) => lignes()[RDVS.findIndex((r) => r.id === id)]!;
    expect(actions(parId(1))).toEqual(['Présent', 'Marquer absent']);
    expect(actions(parId(2))).toEqual(['Fiche patient']);
    expect(actions(parId(3))).toEqual(['Annuler']);
    expect(actions(parId(5))).toEqual(['Fiche patient']);
    expect(parId(2).textContent).toContain('Absent (+2)');
  });

  it('confirme l’annulation en signalant la pénalité, puis recharge', async () => {
    requeteRdv().flush(page(RDVS));
    await fixture.whenStable();
    lignes()[2]!.querySelector<HTMLButtonElement>('button')!.click();
    await fixture.whenStable();
    const dialogue = element.querySelector('[role=alertdialog]')!;
    expect(dialogue.textContent).toContain('Annuler ce rendez-vous ?');
    expect(dialogue.textContent).toContain('Aminata Diallo, mar. 17 nov. · 08:00.');
    expect(dialogue.textContent).toContain('moins de 24 h : 1 point de pénalité');
    expect(dialogue.textContent).toContain('le premier sera confirmé automatiquement');

    dialogue.querySelector<HTMLButtonElement>('.bouton-primaire')!.click();
    http.expectOne({ method: 'POST', url: '/api/rendez-vous/3/annulation' }).flush(rdv(3, '2026-11-17T08:00:00', 'ANNULE', 1, 3));
    http.expectOne('/api/patients/1').flush(patient(1, 'Aminata', 'Diallo', 1));
    requeteRdv().flush(page(RDVS));
    await fixture.whenStable();
    expect(element.querySelector('[role=alertdialog]')).toBeNull();
  });

  it('signale l’absence de pénalité au-delà de 24 h', async () => {
    requeteRdv().flush(page(RDVS));
    await fixture.whenStable();
    lignes()[3]!.querySelector<HTMLButtonElement>('button')!.click();
    await fixture.whenStable();
    expect(element.querySelector('[role=alertdialog]')?.textContent).toContain('aucune pénalité');
  });

  it('revient à la page précédente quand la dernière ligne d’une page disparaît', async () => {
    requeteRdv().flush(page(RDVS));
    await fixture.whenStable();
    // Filtre « Confirmés » : pagination serveur, deux pages.
    [...element.querySelectorAll<HTMLButtonElement>('.pastille')].find((b) => b.textContent?.trim() === 'Confirmés')!.click();
    requeteRdv().flush({ content: RDVS.slice(0, 10), page: { size: 10, number: 0, totalElements: 11, totalPages: 2 } });
    await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('[aria-label="Page 2"]')!.click();
    // La seule ligne de la page 2 a disparu entre-temps (annulée) : le back renvoie une page vide.
    const page2 = requeteRdv();
    expect(page2.request.params.get('page')).toBe('1');
    page2.flush({ content: [], page: { size: 10, number: 1, totalElements: 10, totalPages: 1 } });
    const page1 = requeteRdv();
    expect(page1.request.params.get('page')).toBe('0');
    page1.flush({ content: RDVS, page: { size: 10, number: 0, totalElements: 5, totalPages: 1 } });
    await fixture.whenStable();
    expect(lignes().length).toBe(5);
  });
});
