import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Patient } from '../models/patient.model';
import { ReferentielService } from './referentiel.service';

function patient(id: number, nom: string, prenom: string): Patient {
  return { id, nom, prenom, email: `${prenom}@mail.com`, telephone: null, pointsPenalite: 0, bloque: false };
}

describe('ReferentielService', () => {
  let service: ReferentielService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ReferentielService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('charge les patients et résout leurs noms', () => {
    service.chargerPatients().subscribe();
    const req = http.expectOne((r) => r.url === '/api/patients');
    expect(req.request.params.get('size')).toBe('1000');
    req.flush({
      content: [patient(2, 'Sy', 'Khady'), patient(1, 'Diallo', 'Aminata')],
      page: { size: 1000, number: 0, totalElements: 2, totalPages: 1 },
    });
    expect(service.nomPatient(1)).toBe('Aminata Diallo');
    expect(service.nomPatient(99)).toBe('Patient n° 99');
    expect(service.patients().map((p) => p.nom)).toEqual(['Diallo', 'Sy']);
  });

  it('charge médecins et spécialités', () => {
    service.chargerCatalogue().subscribe();
    http.expectOne((r) => r.url === '/api/medecins').flush({
      content: [{ id: 2, nom: 'Ndiaye', prenom: 'Fatou', specialiteId: 1, specialiteNom: 'Cardiologie' }],
      page: { size: 1000, number: 0, totalElements: 1, totalPages: 1 },
    });
    http.expectOne((r) => r.url === '/api/specialites').flush({
      content: [{ id: 1, nom: 'Cardiologie' }],
      page: { size: 1000, number: 0, totalElements: 1, totalPages: 1 },
    });
    expect(service.nomMedecin(2)).toBe('Dr Fatou Ndiaye');
    expect(service.specialiteDuMedecin(2)).toBe('Cardiologie');
    expect(service.specialites()).toEqual([{ id: 1, nom: 'Cardiologie' }]);
  });

  it('ne charge un par un que les patients manquants et ignore les échecs', () => {
    service.enregistrerPatient(patient(1, 'Diallo', 'Aminata'));
    service.assurerPatients([1, 2, 3, 3]).subscribe();
    http.expectNone('/api/patients/1');
    http.expectOne('/api/patients/2').flush(patient(2, 'Sy', 'Khady'));
    http.expectOne('/api/patients/3').flush({ message: 'introuvable' }, { status: 404, statusText: 'Not Found' });
    expect(service.nomPatient(2)).toBe('Khady Sy');
    expect(service.patient(3)).toBeUndefined();
  });

  it('met en cache les créneaux et se vide à la déconnexion', () => {
    service.assurerCreneaux([5]).subscribe();
    http.expectOne('/api/creneaux/5').flush({
      id: 5, medecinId: 2, medecinNom: 'Fatou Ndiaye', debut: '2026-11-18T09:30:00', fin: '2026-11-18T10:00:00', libre: false,
    });
    expect(service.creneau(5)?.medecinId).toBe(2);
    service.assurerCreneaux([5]).subscribe();
    http.expectNone('/api/creneaux/5');
    service.vider();
    expect(service.creneau(5)).toBeUndefined();
  });
});
