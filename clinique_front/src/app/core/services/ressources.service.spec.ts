import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CreneauService } from './creneau.service';
import { MedecinService } from './medecin.service';
import { NotificationService } from './notification.service';
import { PatientService } from './patient.service';
import { SpecialiteService } from './specialite.service';
import { UtilisateurService } from './utilisateur.service';

const PAGE_VIDE = { content: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } };

describe('Services des ressources', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('PatientService : recherche, création, modification', () => {
    const service = TestBed.inject(PatientService);
    service.rechercher('Diallo', { page: 0, size: 20 }).subscribe();
    const req = http.expectOne((r) => r.url === '/api/patients');
    expect(req.request.params.toString()).toBe('recherche=Diallo&page=0&size=20');
    req.flush(PAGE_VIDE);

    const requete = { nom: 'Diallo', prenom: 'Aminata', email: 'a@mail.com', telephone: null };
    service.creer(requete).subscribe();
    http.expectOne({ method: 'POST', url: '/api/patients' }).flush({});
    service.modifier(5, requete).subscribe();
    http.expectOne({ method: 'PUT', url: '/api/patients/5' }).flush({});
    service.trouver(5).subscribe();
    http.expectOne({ method: 'GET', url: '/api/patients/5' }).flush({});
  });

  it('MedecinService : recherche multicritère', () => {
    TestBed.inject(MedecinService)
      .rechercher({ nom: 'sow', specialiteId: 2, date: '2026-11-18', disponible: true })
      .subscribe();
    const req = http.expectOne((r) => r.url === '/api/medecins');
    expect(req.request.params.toString()).toBe('nom=sow&specialiteId=2&date=2026-11-18&disponible=true');
    req.flush(PAGE_VIDE);
  });

  it('CreneauService : filtres et suppression', () => {
    const service = TestBed.inject(CreneauService);
    service.lister({ medecinId: 2, date: '2026-11-18', libre: false }).subscribe();
    const req = http.expectOne((r) => r.url === '/api/creneaux');
    expect(req.request.params.toString()).toBe('medecinId=2&date=2026-11-18&libre=false');
    req.flush(PAGE_VIDE);
    service.supprimer(9).subscribe();
    http.expectOne({ method: 'DELETE', url: '/api/creneaux/9' }).flush(null);
  });

  it('NotificationService : tri par défaut et marquage lu', () => {
    const service = TestBed.inject(NotificationService);
    service.lister({ patientId: 1, nonLues: false }).subscribe();
    const req = http.expectOne((r) => r.url === '/api/notifications');
    expect(req.request.params.toString()).toBe('patientId=1&sort=creeLe,desc');
    req.flush(PAGE_VIDE);
    service.marquerLue(3).subscribe();
    http.expectOne({ method: 'PATCH', url: '/api/notifications/3/lue' }).flush({});
  });

  it('SpecialiteService et UtilisateurService', () => {
    TestBed.inject(SpecialiteService).creer({ nom: 'Neurologie' }).subscribe();
    http.expectOne({ method: 'POST', url: '/api/specialites' }).flush({ id: 1, nom: 'Neurologie' });

    const comptes = TestBed.inject(UtilisateurService);
    comptes.activer(2).subscribe();
    http.expectOne({ method: 'PATCH', url: '/api/utilisateurs/2/activation' }).flush({});
    comptes.desactiver(2).subscribe();
    http.expectOne({ method: 'PATCH', url: '/api/utilisateurs/2/desactivation' }).flush({});
    comptes.creer({ email: 'x@mail.com', motDePasse: 'secret123', role: 'MEDECIN', medecinId: 4 }).subscribe();
    const creation = http.expectOne({ method: 'POST', url: '/api/utilisateurs' });
    expect(creation.request.body.medecinId).toBe(4);
    creation.flush({});
  });
});
