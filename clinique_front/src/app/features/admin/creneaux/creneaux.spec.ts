import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Creneau } from '../../../core/models/creneau.model';
import { erreurInterceptor } from '../../../core/interceptors/erreur.interceptor';
import { HORLOGE } from '../../../core/services/horloge';
import { ReferentielService } from '../../../core/services/referentiel.service';
import { ToastService } from '../../../core/services/toast.service';
import { MAINTENANT_TEST, medecin, page, rdv } from '../../../testing/donnees';
import { CreneauxComponent } from './creneaux';

function creneau(id: number, debut: string, fin: string, libre = true): Creneau {
  return { id, medecinId: 2, medecinNom: 'Dr Fatou Ndiaye', debut, fin, libre };
}

describe('CreneauxComponent', () => {
  let fixture: ComponentFixture<CreneauxComponent>;
  let element: HTMLElement;
  let http: HttpTestingController;

  const LIBRE = creneau(1, '2026-11-18T09:00:00', '2026-11-18T09:30:00');
  const RESERVE = creneau(2, '2026-11-18T09:30:00', '2026-11-18T10:00:00', false);
  const PASSE = creneau(3, '2026-11-13T09:00:00', '2026-11-13T09:30:00');

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [CreneauxComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([erreurInterceptor])),
        provideHttpClientTesting(),
        { provide: HORLOGE, useValue: () => MAINTENANT_TEST },
      ],
    });
    const referentiel = TestBed.inject(ReferentielService);
    referentiel.enregistrerMedecin(medecin(2, 'Fatou', 'Ndiaye'));
    referentiel.enregistrerMedecin(medecin(3, 'Moussa', 'Sow'));
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CreneauxComponent);
    fixture.componentRef.setInput('medecinId', '2');
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  async function charger(creneaux: Creneau[] = [LIBRE, RESERVE, PASSE]): Promise<void> {
    http.expectOne((r) => r.url === '/api/creneaux').flush(page(creneaux));
    await fixture.whenStable();
  }

  function bouton(texte: string, racine: ParentNode = element): HTMLButtonElement {
    return [...racine.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === texte)!;
  }

  function actions(ligne: number): string[] {
    const tr = element.querySelectorAll('tbody tr')[ligne]!;
    return [...tr.querySelectorAll('.actions-ligne button')].map((b) => b.textContent?.trim() ?? '');
  }

  function saisir(selecteur: string, valeur: string): void {
    const champ = element.querySelector<HTMLInputElement>(selecteur)!;
    champ.value = valeur;
    champ.dispatchEvent(new Event('input'));
  }

  it('filtre sur le médecin de l’URL et propose les actions selon l’état', async () => {
    const req = http.expectOne((r) => r.url === '/api/creneaux');
    expect(req.request.params.toString()).toBe('medecinId=2&page=0&size=10&sort=debut,asc');
    req.flush(page([LIBRE, RESERVE, PASSE]));
    await fixture.whenStable();
    expect(element.querySelector<HTMLSelectElement>('#creneaux-medecin')!.selectedIndex).toBe(1);
    expect(actions(0)).toEqual(['Modifier', 'Supprimer']);
    expect(actions(1)).toEqual(['Voir le patient']);
    expect(actions(2)).toEqual([]);
    expect(element.querySelectorAll('tbody tr')[2]!.textContent).toContain('Passé');
  });

  it('filtre par état', async () => {
    await charger();
    const etat = element.querySelector<HTMLSelectElement>('#creneaux-etat')!;
    etat.value = 'reserve';
    etat.dispatchEvent(new Event('change'));
    bouton('Filtrer').click();
    expect(http.expectOne((r) => r.url === '/api/creneaux').request.params.get('libre')).toBe('false');
  });

  it('crée un créneau et affiche le chevauchement refusé par le back', async () => {
    await charger();
    bouton('Nouveau créneau').click();
    await fixture.whenStable();
    expect(element.querySelector<HTMLSelectElement>('#creneau-medecin')!.selectedIndex).toBe(1);
    saisir('#creneau-jour', '2026-11-19');
    saisir('#creneau-debut', '10:00');
    saisir('#creneau-fin', '09:30');
    bouton('Enregistrer').click();
    await fixture.whenStable();
    expect(element.textContent).toContain('La fin doit être après le début.');
    http.expectNone((r) => r.method === 'POST');

    saisir('#creneau-fin', '10:30');
    bouton('Enregistrer').click();
    const post = http.expectOne({ method: 'POST', url: '/api/creneaux' });
    expect(post.request.body).toEqual({ medecinId: 2, debut: '2026-11-19T10:00:00', fin: '2026-11-19T10:30:00' });
    post.flush(
      { statut: 409, code: null, message: 'Ce médecin a déjà un créneau qui chevauche cet horaire' },
      { status: 409, statusText: 'Conflict' },
    );
    await fixture.whenStable();
    expect(element.querySelector('app-formulaire-creneau [role=alert]')!.textContent).toContain('chevauche');
  });

  it('modifie un créneau libre', async () => {
    await charger();
    bouton('Modifier').click();
    await fixture.whenStable();
    expect(element.querySelector<HTMLInputElement>('#creneau-debut')!.value).toBe('09:00');
    saisir('#creneau-fin', '09:45');
    bouton('Enregistrer').click();
    const put = http.expectOne({ method: 'PUT', url: '/api/creneaux/1' });
    expect(put.request.body).toEqual({ medecinId: 2, debut: '2026-11-18T09:00:00', fin: '2026-11-18T09:45:00' });
    put.flush({ ...LIBRE, fin: '2026-11-18T09:45:00' });
    await fixture.whenStable();
    expect(TestBed.inject(ToastService).toasts()[0]?.message).toContain('modifié');
    await charger();
  });

  it('supprime un créneau après confirmation et signale un refus du back', async () => {
    await charger();
    bouton('Supprimer').click();
    await fixture.whenStable();
    const dialogue = element.querySelector('app-confirm-dialog')!;
    expect(dialogue.textContent).toContain('Dr Fatou Ndiaye');
    bouton('Oui, supprimer', dialogue).click();
    http
      .expectOne({ method: 'DELETE', url: '/api/creneaux/1' })
      .flush({ statut: 409, code: null, message: 'Un créneau déjà réservé ne peut pas être supprimé' }, { status: 409, statusText: 'Conflict' });
    await fixture.whenStable();
    expect(element.querySelector('app-confirm-dialog')).toBeNull();
    expect(TestBed.inject(ToastService).toasts()[0]?.message).toContain('déjà réservé');

    bouton('Supprimer').click();
    await fixture.whenStable();
    bouton('Oui, supprimer', element.querySelector('app-confirm-dialog')!).click();
    http.expectOne({ method: 'DELETE', url: '/api/creneaux/1' }).flush(null);
    await fixture.whenStable();
    await charger([RESERVE]);
    expect(element.querySelectorAll('tbody tr').length).toBe(1);
  });

  it('ouvre la fiche du patient qui occupe un créneau réservé', async () => {
    await charger();
    const navigation = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    bouton('Voir le patient').click();
    http
      .expectOne((r) => r.url === '/api/rendez-vous')
      .flush(page([{ ...rdv(7, '2026-11-18T09:30:00', 'ANNULE', 4), creneauId: 2 }, { ...rdv(8, '2026-11-18T09:30:00', 'CONFIRME', 5), creneauId: 2 }]));
    await fixture.whenStable();
    expect(navigation).toHaveBeenCalledWith(['/patients'], { queryParams: { fiche: 5 } });
  });
});
