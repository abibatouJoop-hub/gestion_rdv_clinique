import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Creneau } from '../../../core/models/creneau.model';
import { erreurInterceptor } from '../../../core/interceptors/erreur.interceptor';
import { HORLOGE } from '../../../core/services/horloge';
import { ReferentielService } from '../../../core/services/referentiel.service';
import { MAINTENANT_TEST, medecin, page, patient, rdv } from '../../../testing/donnees';
import { NouveauRdvComponent } from './nouveau-rdv';

function creneau(id: number, heure: string, libre: boolean): Creneau {
  const [h, m] = heure.split(':').map(Number) as [number, number];
  const fin = `${String(m === 30 ? h + 1 : h).padStart(2, '0')}:${m === 30 ? '00' : '30'}`;
  return { id, medecinId: 2, medecinNom: 'Fatou Ndiaye', debut: `2026-11-16T${heure}:00`, fin: `2026-11-16T${fin}:00`, libre };
}

describe('NouveauRdvComponent', () => {
  let fixture: ComponentFixture<NouveauRdvComponent>;
  let element: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [NouveauRdvComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([erreurInterceptor])),
        provideHttpClientTesting(),
        { provide: HORLOGE, useValue: () => MAINTENANT_TEST },
      ],
    });
    TestBed.inject(ReferentielService).enregistrerMedecin(medecin(2, 'Fatou', 'Ndiaye'));
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(NouveauRdvComponent);
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  function bouton(texte: string): HTMLButtonElement {
    return [...element.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim().startsWith(texte))!;
  }

  /** Recherche « Diallo », choisit le patient, le Dr Ndiaye, et affiche les créneaux du jour. */
  async function preparer(): Promise<void> {
    const recherche = element.querySelector<HTMLInputElement>('#rdv-recherche-patient')!;
    recherche.value = 'Diallo';
    recherche.dispatchEvent(new Event('input'));
    element.querySelector('form[role=search]')!.dispatchEvent(new Event('submit'));
    const req = http.expectOne((r) => r.url === '/api/patients');
    expect(req.request.params.get('recherche')).toBe('Diallo');
    req.flush(page([patient(1, 'Aminata', 'Diallo', 1)]));
    await fixture.whenStable();

    element.querySelector<HTMLButtonElement>('.carte-patient')!.click();
    const quota = http.expectOne((r) => r.url === '/api/rendez-vous');
    expect(quota.request.params.get('patientId')).toBe('1');
    quota.flush(page([rdv(10, '2026-11-18T09:00:00'), rdv(11, '2026-11-20T09:00:00'), rdv(12, '2026-11-10T09:00:00')]));

    const select = element.querySelector<HTMLSelectElement>('#rdv-medecin')!;
    select.value = select.options[1]!.value;
    select.dispatchEvent(new Event('change'));
    const creneaux = http.expectOne((r) => r.url === '/api/creneaux');
    expect(creneaux.request.params.get('medecinId')).toBe('2');
    expect(creneaux.request.params.get('date')).toBe('2026-11-16');
    creneaux.flush(page([creneau(1, '08:30', true), creneau(2, '11:00', true), creneau(3, '11:30', false)]));
    await fixture.whenStable();
  }

  it('affiche pénalités, quota et créneaux à venir (complets barrés)', async () => {
    await preparer();
    const carte = element.querySelector('.carte-patient')!;
    expect(carte.textContent).toContain('1 pénalité');
    expect(carte.textContent).toContain('2 / 3 RDV à venir');
    const creneaux = [...element.querySelectorAll<HTMLButtonElement>('.creneau')];
    expect(creneaux.map((c) => c.textContent?.trim())).toEqual(['11:00', '11:30']);
    expect(creneaux[1]!.classList).toContain('complet');
    expect(element.querySelectorAll('.etapes li.terminee').length).toBe(1);
  });

  it('confirme un rendez-vous sur un créneau libre', async () => {
    await preparer();
    expect(bouton('Confirmer le rendez-vous').disabled).toBe(true);
    element.querySelectorAll<HTMLButtonElement>('.creneau')[0]!.click();
    await fixture.whenStable();
    expect(element.querySelector('#titre-recapitulatif')?.parentElement?.textContent).toContain('Lun. 16 nov. 2026, 11:00 – 11:30');
    expect(bouton('Inscrire en liste').disabled).toBe(true);
    bouton('Confirmer le rendez-vous').click();
    const prise = http.expectOne({ method: 'POST', url: '/api/rendez-vous' });
    expect(prise.request.body).toEqual({ patientId: 1, creneauId: 2 });
    prise.flush(rdv(20, '2026-11-16T11:00:00'));
    http.expectOne((r) => r.url === '/api/rendez-vous').flush(page([]));
    http.expectOne((r) => r.url === '/api/creneaux').flush(page([]));
  });

  it('affiche l’erreur 409 du back dans l’encart rouge', async () => {
    await preparer();
    element.querySelectorAll<HTMLButtonElement>('.creneau')[0]!.click();
    await fixture.whenStable();
    bouton('Confirmer le rendez-vous').click();
    http
      .expectOne({ method: 'POST', url: '/api/rendez-vous' })
      .flush({ code: 409, message: 'Ce patient est bloqué : 5 points de pénalité (seuil : 5)' }, { status: 409, statusText: 'Conflict' });
    await fixture.whenStable();
    expect(element.querySelector('.encart-erreur[role=alert]')?.textContent).toContain(
      'Ce patient est bloqué : 5 points de pénalité (seuil : 5)',
    );
  });

  it('inscrit en liste d’attente sur un créneau complet', async () => {
    await preparer();
    element.querySelectorAll<HTMLButtonElement>('.creneau')[1]!.click();
    await fixture.whenStable();
    expect(bouton('Confirmer le rendez-vous').disabled).toBe(true);
    bouton('Inscrire en liste').click();
    const req = http.expectOne({ method: 'POST', url: '/api/rendez-vous/attente' });
    expect(req.request.body).toEqual({ patientId: 1, creneauId: 3 });
    req.flush({ id: 1, patientId: 1, creneauId: 3, position: 2 });
  });

  it('crée un patient depuis la fenêtre « Nouveau patient »', async () => {
    bouton('+ Nouveau patient').click();
    await fixture.whenStable();
    const saisir = (id: string, valeur: string) => {
      const champ = element.querySelector<HTMLInputElement>(id)!;
      champ.value = valeur;
      champ.dispatchEvent(new Event('input'));
    };
    saisir('#patient-prenom', 'Khady');
    saisir('#patient-nom', 'Sy');
    saisir('#patient-email', 'khady@mail.com');
    element.querySelector('app-formulaire-patient form')!.dispatchEvent(new Event('submit'));
    const creation = http.expectOne({ method: 'POST', url: '/api/patients' });
    expect(creation.request.body).toEqual({ prenom: 'Khady', nom: 'Sy', email: 'khady@mail.com', telephone: null });
    creation.flush({ code: 409, message: 'Un patient existe déjà avec cet e-mail' }, { status: 409, statusText: 'Conflict' });
    await fixture.whenStable();
    expect(element.querySelector('app-formulaire-patient [role=alert]')?.textContent).toContain('existe déjà');
  });
});
