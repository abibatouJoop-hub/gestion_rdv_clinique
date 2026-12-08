import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Role } from '../../core/models/utilisateur.model';
import { AuthService } from '../../core/services/auth.service';
import { deposerSession } from '../../testing/session';
import { ShellComponent } from './shell';

@Component({ template: '<p>page</p>' })
class PageFactice {}

const PAGE_VIDE = { content: [], page: { size: 1000, number: 0, totalElements: 0, totalPages: 0 } };

describe('ShellComponent', () => {
  let fixture: ComponentFixture<ShellComponent>;
  let element: HTMLElement;
  let http: HttpTestingController;

  async function monter(role: Role, medecinId: number | null = null, routes: { path: string; component: typeof PageFactice }[] = []): Promise<void> {
    sessionStorage.clear();
    deposerSession(role, 'jeton', medecinId);
    TestBed.configureTestingModule({
      imports: [ShellComponent],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ShellComponent);
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  function liens(): string[] {
    return [...element.querySelectorAll('.navigation a')].map((a) => a.textContent?.trim() ?? '');
  }

  afterEach(() => sessionStorage.clear());

  it('secrétaire : menu sans « Comptes », référentiel complet chargé', async () => {
    await monter('SECRETAIRE');
    expect(liens()).toEqual([
      'Tableau de bord',
      'Nouveau rendez-vous',
      'Planning des rendez-vous',
      'Liste d’attente',
      'Patients',
      'Médecins et spécialités',
      'Créneaux',
      'Notifications envoyées',
    ]);
    http.expectOne((r) => r.url === '/api/medecins').flush(PAGE_VIDE);
    http.expectOne((r) => r.url === '/api/specialites').flush(PAGE_VIDE);
    http.expectOne((r) => r.url === '/api/patients').flush(PAGE_VIDE);
    http.verify();
  });

  it('administrateur : menu avec « Comptes »', async () => {
    await monter('ADMIN');
    expect(liens()).toContain('Comptes');
    expect(element.querySelector('.role')?.textContent).toContain('Administrateur');
  });

  it('médecin : deux entrées, son nom, et pas de liste des patients', async () => {
    await monter('MEDECIN', 2);
    expect(liens()).toEqual(['Mon agenda', 'Mes notifications']);
    http.expectOne((r) => r.url === '/api/medecins').flush({
      ...PAGE_VIDE,
      content: [{ id: 2, nom: 'Ndiaye', prenom: 'Fatou', specialiteId: 1, specialiteNom: 'Cardiologie' }],
    });
    http.expectOne((r) => r.url === '/api/specialites').flush(PAGE_VIDE);
    http.expectNone((r) => r.url === '/api/patients');
    await fixture.whenStable();
    expect(element.querySelector('.nom')?.textContent?.trim()).toBe('Dr Fatou Ndiaye');
    expect(element.querySelector('.avatar')?.textContent?.trim()).toBe('FN');
  });

  it('affiche le nom tiré de l’e-mail et se déconnecte avec « Quitter »', async () => {
    await monter('SECRETAIRE');
    expect(element.querySelector('.nom')?.textContent?.trim()).toBe('Personnel');
    const navigation = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    element.querySelector<HTMLButtonElement>('.quitter')!.click();
    expect(TestBed.inject(AuthService).estConnecte()).toBe(false);
    expect(navigation).toHaveBeenCalledWith('/connexion');
  });

  it('ouvre et ferme le menu mobile', async () => {
    await monter('SECRETAIRE');
    const bouton = element.querySelector<HTMLButtonElement>('[aria-controls=barre-laterale]')!;
    bouton.click();
    await fixture.whenStable();
    expect(bouton.getAttribute('aria-expanded')).toBe('true');
    expect(element.querySelector('.barre-laterale')?.classList).toContain('ouverte');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();
    expect(bouton.getAttribute('aria-expanded')).toBe('false');
  });

  it('donne le focus au contenu quand la page change, pas quand seuls les paramètres changent', async () => {
    await monter('SECRETAIRE', null, [
      { path: 'a', component: PageFactice },
      { path: 'b', component: PageFactice },
    ]);
    const router = TestBed.inject(Router);
    const contenu = element.querySelector<HTMLElement>('main')!;
    await router.navigateByUrl('/a');
    await fixture.whenStable();
    expect(document.activeElement).not.toBe(contenu);

    await router.navigateByUrl('/b');
    await fixture.whenStable();
    expect(document.activeElement).toBe(contenu);

    contenu.blur();
    await router.navigateByUrl('/b?fiche=3');
    await fixture.whenStable();
    expect(document.activeElement).not.toBe(contenu);
  });
});
