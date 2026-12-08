import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HORLOGE } from '../../../core/services/horloge';
import { MAINTENANT_TEST, page, patient, rdv } from '../../../testing/donnees';
import { AgendaComponent } from './agenda';

describe('AgendaComponent', () => {
  let fixture: ComponentFixture<AgendaComponent>;
  let element: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [AgendaComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: HORLOGE, useValue: () => MAINTENANT_TEST },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AgendaComponent);
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    http.expectOne((r) => r.url === '/api/rendez-vous').flush(
      page([
        rdv(1, '2026-11-13T09:00:00', 'CONFIRME', 7),
        rdv(2, '2026-11-16T08:30:00', 'CONFIRME', 7),
        rdv(3, '2026-11-16T15:00:00', 'CONFIRME', 8),
        rdv(4, '2026-11-18T09:30:00', 'CONFIRME', 8),
        rdv(5, '2026-11-19T10:00:00', 'ANNULE', 8),
      ]),
    );
    const nonLues = http.expectOne((r) => r.url === '/api/notifications');
    expect(nonLues.request.params.get('nonLues')).toBe('true');
    nonLues.flush({ content: [], page: { size: 1, number: 0, totalElements: 2, totalPages: 2 } });
    http.expectOne('/api/patients/7').flush(patient(7, 'Aminata', 'Diallo'));
    http.expectOne('/api/patients/8').flush(patient(8, 'Khady', 'Sy'));
    await fixture.whenStable();
  });

  function section(id: string): HTMLElement {
    return element.querySelector<HTMLElement>(`[aria-labelledby=${id}]`)!;
  }

  it('répartit les rendez-vous : à pointer, aujourd’hui, à venir', () => {
    expect(section('titre-a-pointer').textContent).toContain('09:00 · Aminata Diallo');
    const aujourdHui = section('titre-aujourdhui');
    expect(aujourdHui.textContent).toContain('08:30 · Aminata Diallo');
    expect(aujourdHui.textContent).toContain('15:00 · Khady Sy');
    const aVenir = section('titre-a-venir').textContent ?? '';
    expect(aVenir).toContain('Mercredi 18 novembre 2026');
    expect(aVenir).not.toContain('19 novembre');
    expect(element.querySelector('.page-entete a')?.textContent).toContain('2 notifications non lues');
  });

  it('marque un patient absent et relit ses pénalités', async () => {
    const ligne = section('titre-aujourdhui').querySelector<HTMLElement>('.ligne')!;
    expect([...ligne.querySelectorAll('button')].map((b) => b.textContent?.trim())).toEqual(['Présent', 'Marquer absent']);
    expect(section('titre-aujourdhui').querySelectorAll('.ligne')[1]!.querySelectorAll('button').length).toBe(0);
    ligne.querySelectorAll('button')[1]!.click();
    http.expectOne({ method: 'POST', url: '/api/rendez-vous/2/absence' }).flush(rdv(2, '2026-11-16T08:30:00', 'ABSENT', 7));
    http.expectOne('/api/patients/7').flush(patient(7, 'Aminata', 'Diallo', 2));
    await fixture.whenStable();
    expect(section('titre-aujourdhui').querySelector('.ligne')?.textContent).toContain('Absent (+2)');
    http.verify();
  });
});
