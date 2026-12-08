import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Notification } from '../../../core/models/notification.model';
import { HORLOGE } from '../../../core/services/horloge';
import { ReferentielService } from '../../../core/services/referentiel.service';
import { ToastService } from '../../../core/services/toast.service';
import { MAINTENANT_TEST, medecin, page, patient } from '../../../testing/donnees';
import { NotificationsComponent } from './notifications';

function notification(id: number, type: Notification['type'], patientId: number | null, lue = false): Notification {
  return {
    id,
    patientId,
    medecinId: patientId === null ? 2 : null,
    type,
    message: `Message ${id}`,
    lue,
    creeLe: '2026-11-16T08:00:00',
  };
}

describe('NotificationsComponent', () => {
  let fixture: ComponentFixture<NotificationsComponent>;
  let element: HTMLElement;
  let http: HttpTestingController;

  const LISTE = [
    notification(1, 'RDV_CONFIRME', 1),
    notification(2, 'RDV_RAPPEL', 1, true),
    notification(3, 'RDV_CONFIRME', null),
  ];

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [NotificationsComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: HORLOGE, useValue: () => MAINTENANT_TEST }],
    });
    const referentiel = TestBed.inject(ReferentielService);
    referentiel.enregistrerPatient(patient(1, 'Aminata', 'Diallo'));
    referentiel.enregistrerMedecin(medecin(2, 'Fatou', 'Ndiaye'));
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(NotificationsComponent);
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  function bouton(texte: string): HTMLButtonElement {
    return [...element.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === texte)!;
  }

  function choisir(selecteur: string, index: number): void {
    const liste = element.querySelector<HTMLSelectElement>(selecteur)!;
    liste.value = liste.options[index]!.value;
    liste.dispatchEvent(new Event('change'));
  }

  it('affiche le journal avec le destinataire et l’état de lecture', async () => {
    const req = http.expectOne((r) => r.url === '/api/notifications');
    expect(req.request.params.toString()).toBe('page=0&size=20&sort=creeLe,desc');
    req.flush(page(LISTE));
    await fixture.whenStable();
    const lignes = [...element.querySelectorAll('.ligne')];
    expect(lignes.length).toBe(3);
    expect(lignes[0]!.textContent).toContain('Patient : Aminata Diallo');
    expect(lignes[0]!.textContent).toContain('Non lue');
    expect(lignes[1]!.textContent).toContain('Lue par le patient');
    expect(lignes[2]!.textContent).toContain('Médecin : Dr Fatou Ndiaye');
    expect(element.textContent).not.toContain('Marquer comme lue');
  });

  it('filtre par patient et par lecture côté serveur, par type côté client', async () => {
    http.expectOne((r) => r.url === '/api/notifications').flush(page(LISTE));
    await fixture.whenStable();

    bouton('Non lues').click();
    expect(http.expectOne((r) => r.url === '/api/notifications').request.params.get('nonLues')).toBe('true');

    choisir('#notifications-patient', 1);
    choisir('#notifications-type', 1);
    bouton('Filtrer').click();
    const req = http.expectOne((r) => r.url === '/api/notifications');
    expect(req.request.params.get('patientId')).toBe('1');
    expect(req.request.params.get('nonLues')).toBe('true');
    expect(req.request.params.get('size')).toBe('1000');
    expect(req.request.params.has('type')).toBe(false);
    req.flush(page(LISTE));
    await fixture.whenStable();
    const lignes = [...element.querySelectorAll('.ligne')];
    expect(lignes.map((l) => l.querySelector('.message')?.textContent)).toEqual(['Message 1', 'Message 3']);
    expect(element.querySelector('app-pagination')!.textContent).toContain('2');
  });

  it('envoie les rappels J-1 et recharge le journal', async () => {
    http.expectOne((r) => r.url === '/api/notifications').flush(page(LISTE));
    await fixture.whenStable();
    bouton('Envoyer les rappels J-1').click();
    http.expectOne({ method: 'POST', url: '/api/rendez-vous/rappels' }).flush({ rappelsEnvoyes: 2 });
    await fixture.whenStable();
    expect(TestBed.inject(ToastService).toasts()[0]?.message).toBe('2 rappels envoyés.');
    http.expectOne((r) => r.url === '/api/notifications').flush(page(LISTE));

    bouton('Envoyer les rappels J-1').click();
    http.expectOne({ method: 'POST', url: '/api/rendez-vous/rappels' }).flush({ rappelsEnvoyes: 0 });
    await fixture.whenStable();
    expect(TestBed.inject(ToastService).toasts().at(-1)?.message).toContain('Aucun rappel');
    http.expectNone((r) => r.url === '/api/notifications');
  });
});
