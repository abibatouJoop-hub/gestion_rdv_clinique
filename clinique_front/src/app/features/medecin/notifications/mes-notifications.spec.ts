import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { HORLOGE } from '../../../core/services/horloge';
import { MAINTENANT_TEST, page } from '../../../testing/donnees';
import { MesNotificationsComponent } from './mes-notifications';

describe('MesNotificationsComponent', () => {
  it('liste, filtre les non lues et marque comme lue', async () => {
    TestBed.configureTestingModule({
      imports: [MesNotificationsComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: HORLOGE, useValue: () => MAINTENANT_TEST }],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(MesNotificationsComponent);
    const element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    const notification = {
      id: 4, patientId: null, medecinId: 2, type: 'RDV_CONFIRME', lue: false,
      message: 'Nouveau rendez-vous le 18/11 à 09:30.', creeLe: '2026-11-16T08:00:00',
    };
    http.expectOne((r) => r.url === '/api/notifications').flush(page([notification]));
    await fixture.whenStable();
    expect(element.textContent).toContain('Confirmation');
    expect(element.textContent).toContain('Il y a 2 h');
    expect(element.textContent).toContain('Non lue');

    [...element.querySelectorAll<HTMLButtonElement>('.bouton-lien')].find((b) => b.textContent?.includes('lue'))!.click();
    http.expectOne({ method: 'PATCH', url: '/api/notifications/4/lue' }).flush({ ...notification, lue: true });
    await fixture.whenStable();
    expect(element.textContent).toContain('Lue par vous');

    [...element.querySelectorAll<HTMLButtonElement>('.pastille')][1]!.click();
    expect(http.expectOne((r) => r.url === '/api/notifications').request.params.get('nonLues')).toBe('true');
  });
});
