import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { erreurInterceptor } from '../../../core/interceptors/erreur.interceptor';
import { ReferentielService } from '../../../core/services/referentiel.service';
import { ToastService } from '../../../core/services/toast.service';
import { medecin, page } from '../../../testing/donnees';
import { MedecinsComponent } from './medecins';

describe('MedecinsComponent', () => {
  let fixture: ComponentFixture<MedecinsComponent>;
  let element: HTMLElement;
  let http: HttpTestingController;

  const FATOU = medecin(2, 'Fatou', 'Ndiaye');
  const MOUSSA = { ...medecin(3, 'Moussa', 'Sow', 'Dermatologie'), specialiteId: 2 };

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [MedecinsComponent],
      providers: [provideRouter([]), provideHttpClient(withInterceptors([erreurInterceptor])), provideHttpClientTesting()],
    });
    const referentiel = TestBed.inject(ReferentielService);
    referentiel.enregistrerSpecialite({ id: 1, nom: 'Cardiologie' });
    referentiel.enregistrerSpecialite({ id: 2, nom: 'Dermatologie' });
    referentiel.enregistrerSpecialite({ id: 3, nom: 'Pédiatrie' });
    referentiel.enregistrerMedecin(FATOU);
    referentiel.enregistrerMedecin(MOUSSA);
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(MedecinsComponent);
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  function repondre(medecins = [FATOU, MOUSSA], disponibles = [FATOU]): void {
    const requetes = http.match((r) => r.url === '/api/medecins');
    expect(requetes.length).toBe(2);
    const [liste, dispo] = requetes[0]!.request.params.has('disponible') ? [requetes[1]!, requetes[0]!] : [requetes[0]!, requetes[1]!];
    expect(liste.request.params.toString()).toBe('page=0&size=10&sort=nom,asc&sort=prenom,asc');
    expect(dispo.request.params.get('disponible')).toBe('true');
    liste.flush(page(medecins));
    dispo.flush(page(disponibles));
  }

  function saisir(selecteur: string, valeur: string): void {
    const champ = element.querySelector<HTMLInputElement>(selecteur)!;
    champ.value = valeur;
    champ.dispatchEvent(new Event('input'));
  }

  function choisir(selecteur: string, index: number): void {
    const liste = element.querySelector<HTMLSelectElement>(selecteur)!;
    liste.value = liste.options[index]!.value;
    liste.dispatchEvent(new Event('change'));
  }

  function bouton(texte: string): HTMLButtonElement {
    return [...element.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === texte)!;
  }

  it('affiche les médecins avec leur disponibilité et le lien vers leurs créneaux', async () => {
    repondre();
    await fixture.whenStable();
    const lignes = [...element.querySelectorAll('tbody tr')];
    expect(lignes.length).toBe(2);
    expect(lignes[0]!.textContent).toContain('Dr Fatou Ndiaye');
    expect(lignes[0]!.textContent).toContain('Créneaux libres');
    expect(lignes[1]!.textContent).toContain('Aucun créneau libre');
    expect(lignes[1]!.querySelector('a')!.getAttribute('href')).toBe('/admin/creneaux?medecinId=3');
  });

  it('envoie les filtres ; « créneau libre seulement » évite la seconde requête', async () => {
    repondre();
    await fixture.whenStable();
    saisir('#medecins-nom', ' sow ');
    choisir('#medecins-specialite', 2);
    const caseDispo = element.querySelector<HTMLInputElement>('input[type=checkbox]')!;
    caseDispo.click();
    bouton('Filtrer').click();
    const req = http.expectOne((r) => r.url === '/api/medecins');
    expect(req.request.params.get('nom')).toBe('sow');
    expect(req.request.params.get('specialiteId')).toBe('2');
    expect(req.request.params.get('disponible')).toBe('true');
    req.flush(page([MOUSSA]));
    await fixture.whenStable();
    expect(element.querySelector('tbody')!.textContent).toContain('Créneaux libres');
  });

  it('crée un médecin et affiche l’erreur du back dans le formulaire', async () => {
    repondre();
    await fixture.whenStable();
    bouton('Nouveau médecin').click();
    await fixture.whenStable();
    bouton('Enregistrer').click();
    await fixture.whenStable();
    expect(element.textContent).toContain('Le prénom est obligatoire.');
    http.expectNone((r) => r.method === 'POST');

    saisir('#medecin-prenom', 'Awa');
    saisir('#medecin-nom', 'Diallo');
    choisir('#medecin-specialite', 3);
    bouton('Enregistrer').click();
    const post = http.expectOne({ method: 'POST', url: '/api/medecins' });
    expect(post.request.body).toEqual({ prenom: 'Awa', nom: 'Diallo', specialiteId: 3 });
    post.flush({ statut: 400, code: null, message: 'Spécialité introuvable' }, { status: 400, statusText: 'Bad Request' });
    await fixture.whenStable();
    expect(element.querySelector('[role=alert]')!.textContent).toContain('Spécialité introuvable');

    bouton('Enregistrer').click();
    http.expectOne({ method: 'POST', url: '/api/medecins' }).flush({ id: 9, prenom: 'Awa', nom: 'Diallo', specialiteId: 3, specialiteNom: 'Pédiatrie' });
    await fixture.whenStable();
    expect(TestBed.inject(ToastService).toasts()[0]?.message).toBe('Dr Awa Diallo ajouté.');
    expect(element.querySelector('app-formulaire-medecin')).toBeNull();
    repondre();
  });

  it('modifie un médecin existant', async () => {
    repondre();
    await fixture.whenStable();
    bouton('Modifier').click();
    await fixture.whenStable();
    expect(element.querySelector<HTMLInputElement>('#medecin-prenom')!.value).toBe('Fatou');
    bouton('Enregistrer').click();
    const put = http.expectOne({ method: 'PUT', url: '/api/medecins/2' });
    expect(put.request.body).toEqual({ prenom: 'Fatou', nom: 'Ndiaye', specialiteId: 1 });
  });

  it('liste les spécialités avec leur effectif et en ajoute une', async () => {
    repondre();
    await fixture.whenStable();
    const carte = element.querySelector('app-carte-specialites')!;
    expect(carte.textContent).toContain('Cardiologie');
    expect(carte.textContent).toContain('1 médecin');
    expect(carte.textContent).toContain('Aucun médecin');

    saisir('#specialite-nom', 'Cardiologie');
    bouton('Ajouter').click();
    http
      .expectOne({ method: 'POST', url: '/api/specialites' })
      .flush({ statut: 409, code: null, message: 'Cette spécialité existe déjà : Cardiologie' }, { status: 409, statusText: 'Conflict' });
    await fixture.whenStable();
    expect(carte.querySelector('[role=alert]')!.textContent).toContain('existe déjà');

    saisir('#specialite-nom', 'Neurologie');
    bouton('Ajouter').click();
    http.expectOne({ method: 'POST', url: '/api/specialites' }).flush({ id: 4, nom: 'Neurologie' });
    await fixture.whenStable();
    expect(carte.textContent).toContain('Neurologie');
    expect(element.querySelector<HTMLInputElement>('#specialite-nom')!.value).toBe('');
  });
});
