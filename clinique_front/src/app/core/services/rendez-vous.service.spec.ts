import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { RendezVous } from '../models/rendez-vous.model';
import { RendezVousService } from './rendez-vous.service';

const RDV: RendezVous = {
  id: 7,
  patientId: 1,
  creneauId: 3,
  medecinId: 2,
  debut: '2026-11-18T09:30:00',
  fin: '2026-11-18T10:00:00',
  statut: 'CONFIRME',
};

describe('RendezVousService', () => {
  let service: RendezVousService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(RendezVousService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('liste avec filtres et pagination, sans les critères vides', () => {
    service.lister({ patientId: 1, statut: 'CONFIRME' }, { page: 2, size: 10, sort: 'debut,desc' }).subscribe();
    const req = http.expectOne((r) => r.url === '/api/rendez-vous');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.toString()).toBe('patientId=1&statut=CONFIRME&page=2&size=10&sort=debut,desc');
    req.flush({ content: [], page: { size: 10, number: 2, totalElements: 0, totalPages: 0 } });

    service.lister({ patientId: null, statut: null }).subscribe();
    expect(http.expectOne('/api/rendez-vous').request.params.keys()).toEqual([]);
  });

  it('charge les 1000 rendez-vous les plus récents, rendus du plus ancien au plus récent', async () => {
    const resultat = firstValueFrom(service.listerTous({ statut: 'CONFIRME' }));
    const req = http.expectOne((r) => r.url === '/api/rendez-vous');
    expect(req.request.params.get('size')).toBe('1000');
    expect(req.request.params.get('sort')).toBe('debut,desc');
    expect(req.request.params.get('statut')).toBe('CONFIRME');
    const recent = { ...RDV, id: 2, debut: '2026-11-20T09:00:00' };
    req.flush({ content: [recent, RDV], page: { size: 1000, number: 0, totalElements: 2, totalPages: 1 } });
    expect(await resultat).toEqual([RDV, recent]);
  });

  it('prend un rendez-vous et inscrit en liste d’attente', () => {
    service.prendre({ patientId: 1, creneauId: 3 }).subscribe();
    const prise = http.expectOne('/api/rendez-vous');
    expect(prise.request.method).toBe('POST');
    expect(prise.request.body).toEqual({ patientId: 1, creneauId: 3 });
    prise.flush(RDV);

    service.inscrireAttente({ patientId: 1, creneauId: 3 }).subscribe();
    const attente = http.expectOne('/api/rendez-vous/attente');
    expect(attente.request.method).toBe('POST');
    attente.flush({ id: 1, patientId: 1, creneauId: 3, position: 1 });
  });

  it('appelle les actions sur un rendez-vous', () => {
    service.annuler(7).subscribe();
    service.marquerAbsent(7).subscribe();
    service.marquerPresent(7).subscribe();
    for (const action of ['annulation', 'absence', 'presence']) {
      const req = http.expectOne(`/api/rendez-vous/7/${action}`);
      expect(req.request.method).toBe('POST');
      req.flush({ ...RDV });
    }
  });

  it('gère la liste d’attente et les rappels', async () => {
    service.listerAttente().subscribe();
    const liste = http.expectOne('/api/rendez-vous/attente');
    expect(liste.request.method).toBe('GET');
    liste.flush([]);

    service.retirerAttente(4).subscribe();
    const retrait = http.expectOne('/api/rendez-vous/attente/4');
    expect(retrait.request.method).toBe('DELETE');
    retrait.flush(null, { status: 204, statusText: 'No Content' });

    const rappels = firstValueFrom(service.envoyerRappels());
    const req = http.expectOne('/api/rendez-vous/rappels');
    expect(req.request.method).toBe('POST');
    req.flush({ rappelsEnvoyes: 3 });
    expect(await rappels).toEqual({ rappelsEnvoyes: 3 });
  });

  it('consulte un rendez-vous', () => {
    service.trouver(7).subscribe();
    http.expectOne({ method: 'GET', url: '/api/rendez-vous/7' }).flush(RDV);
  });
});
