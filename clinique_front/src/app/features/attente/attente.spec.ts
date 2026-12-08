import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ReferentielService } from '../../core/services/referentiel.service';
import { medecin, patient } from '../../testing/donnees';
import { AttenteComponent } from './attente';

describe('AttenteComponent', () => {
  let fixture: ComponentFixture<AttenteComponent>;
  let element: HTMLElement;
  let http: HttpTestingController;

  const creneau = (id: number, debut: string, medecinId: number) => ({
    id, medecinId, medecinNom: '', debut, fin: debut, libre: false,
  });

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [AttenteComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const referentiel = TestBed.inject(ReferentielService);
    referentiel.enregistrerPatient(patient(1, 'Cheikh', 'Mbaye'));
    referentiel.enregistrerPatient(patient(2, 'Ousmane', 'Ndoye'));
    referentiel.enregistrerPatient(patient(3, 'Khady', 'Sy'));
    referentiel.enregistrerMedecin(medecin(2, 'Fatou', 'Ndiaye'));
    referentiel.enregistrerMedecin(medecin(4, 'Ibrahima', 'Fall'));
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AttenteComponent);
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    http.expectOne('/api/rendez-vous/attente').flush([
      { id: 12, patientId: 3, creneauId: 9, position: 1 },
      { id: 11, patientId: 2, creneauId: 5, position: 2 },
      { id: 10, patientId: 1, creneauId: 5, position: 1 },
    ]);
    http.expectOne('/api/creneaux/9').flush(creneau(9, '2026-11-19T14:00:00', 4));
    http.expectOne('/api/creneaux/5').flush(creneau(5, '2026-11-18T09:30:00', 2));
    await fixture.whenStable();
  });

  function cellules(): string[][] {
    return [...element.querySelectorAll('tbody tr')].map((tr) =>
      [...tr.querySelectorAll('td')].slice(0, 4).map((td) => td.textContent?.trim() ?? ''),
    );
  }

  it('affiche les inscriptions triées par créneau puis position', () => {
    expect(element.querySelector('.encart-info')?.textContent).toContain('position 1 est confirmé et notifié');
    expect(cellules()).toEqual([
      ['1', 'Cheikh Mbaye', 'Mer. 18 nov. · 09:30', 'Dr Fatou Ndiaye'],
      ['2', 'Ousmane Ndoye', 'Mer. 18 nov. · 09:30', 'Dr Fatou Ndiaye'],
      ['1', 'Khady Sy', 'Jeu. 19 nov. · 14:00', 'Dr Ibrahima Fall'],
    ]);
  });

  it('retire un patient après confirmation puis recharge', async () => {
    element.querySelector<HTMLButtonElement>('tbody tr button')!.click();
    await fixture.whenStable();
    const dialogue = element.querySelector('[role=alertdialog]')!;
    expect(dialogue.textContent).toContain('Cheikh Mbaye ne sera plus en attente');
    dialogue.querySelector<HTMLButtonElement>('.bouton-primaire')!.click();
    http.expectOne({ method: 'DELETE', url: '/api/rendez-vous/attente/10' }).flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne('/api/rendez-vous/attente').flush([]);
    await fixture.whenStable();
    expect(element.querySelector('[role=alertdialog]')).toBeNull();
    expect(element.textContent).toContain('Aucun patient en liste d’attente.');
  });
});
