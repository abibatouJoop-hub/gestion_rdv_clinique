import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MetaPage } from '../../core/models/page.model';
import { ToastService } from '../../core/services/toast.service';
import { Badge } from '../../core/utils/statuts';
import { BadgeStatutComponent } from './badge-statut/badge-statut';
import { ConfirmDialogComponent } from './confirm-dialog/confirm-dialog';
import { PaginationComponent } from './pagination/pagination';
import { ToastComponent } from './toast/toast';

@Component({
  imports: [BadgeStatutComponent, PaginationComponent, ConfirmDialogComponent],
  template: `
    <button type="button" id="declencheur">Ouvrir</button>
    <app-badge-statut [badge]="badge()" />
    <app-pagination [page]="page()" (changementPage)="pages.push($event)" />
    @if (dialogue()) {
      <app-confirm-dialog titre="Annuler ce rendez-vous ?" message="1 point de pénalité."
        libelleConfirmer="Oui, annuler" libelleAbandonner="Garder"
        (confirmation)="evenements.push('confirme')" (abandon)="evenements.push('abandon')" />
    }
  `,
})
class HoteTest {
  readonly badge = signal<Badge>({ libelle: 'Confirmé', genre: 'succes' });
  readonly page = signal<MetaPage>({ size: 4, number: 0, totalElements: 12, totalPages: 3 });
  readonly dialogue = signal(false);
  readonly pages: number[] = [];
  readonly evenements: string[] = [];
}

describe('Composants partagés', () => {
  async function monter() {
    const fixture = TestBed.createComponent(HoteTest);
    await fixture.whenStable();
    return { fixture, hote: fixture.componentInstance, element: fixture.nativeElement as HTMLElement };
  }

  it('badge-statut : libellé et couleur', async () => {
    const { fixture, hote, element } = await monter();
    const badge = element.querySelector('.badge')!;
    expect(badge.textContent?.trim()).toBe('Confirmé');
    expect(badge.classList).toContain('badge-succes');
    hote.badge.set({ libelle: 'Absent (+2)', genre: 'danger' });
    await fixture.whenStable();
    expect(element.querySelector('.badge')!.classList).toContain('badge-danger');
  });

  it('pagination : résumé, page courante et navigation', async () => {
    const { fixture, hote, element } = await monter();
    expect(element.querySelector('.resume')?.textContent).toContain('Affichage 1–4 sur 12');
    const boutons = [...element.querySelectorAll<HTMLButtonElement>('.numero')];
    expect(boutons.map((b) => b.textContent?.trim())).toEqual(['', '1', '2', '3', '']);
    expect(boutons[0]!.disabled).toBe(true);
    expect(boutons[1]!.getAttribute('aria-current')).toBe('page');
    boutons[3]!.click();
    boutons[1]!.click();
    boutons[4]!.click();
    expect(hote.pages).toEqual([2, 1]);
    hote.page.set({ size: 4, number: 0, totalElements: 0, totalPages: 0 });
    await fixture.whenStable();
    expect(element.querySelector('.resume')?.textContent).toContain('Aucun résultat');
    expect(element.querySelector('.numero')).toBeNull();
  });

  it('confirm-dialog : confirme, abandonne avec Échap et rend le focus', async () => {
    const { fixture, hote, element } = await monter();
    const declencheur = element.querySelector<HTMLButtonElement>('#declencheur')!;
    declencheur.focus();
    hote.dialogue.set(true);
    await fixture.whenStable();
    const fenetre = element.querySelector('[role=alertdialog]')!;
    expect(fenetre.getAttribute('aria-modal')).toBe('true');
    // Le focus part sur l'action sans risque, et le message décrit la fenêtre.
    expect(document.activeElement?.textContent?.trim()).not.toBe('Oui, annuler');
    expect(document.activeElement?.classList.contains('bouton-secondaire')).toBe(true);
    const description = document.getElementById(fenetre.getAttribute('aria-describedby')!);
    expect(description?.classList.contains('message')).toBe(true);

    // Tab depuis le dernier bouton revient au premier élément de la fenêtre (piège à focus).
    const focusables = [...fenetre.querySelectorAll<HTMLElement>('button')];
    focusables.at(-1)!.focus();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', cancelable: true }));
    expect(document.activeElement).toBe(focusables[0]);
    element.querySelector<HTMLButtonElement>('.bouton-primaire')!.click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(hote.evenements).toEqual(['confirme', 'abandon']);
    hote.dialogue.set(false);
    await fixture.whenStable();
    expect(document.activeElement).toBe(declencheur);
  });

  it('toast : affiche puis ferme un message', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(ToastComponent);
    const service = TestBed.inject(ToastService);
    service.erreur('Patient bloqué');
    service.succes('Rendez-vous confirmé');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role=alert]')?.textContent).toContain('Patient bloqué');
    expect(element.querySelectorAll('.toast').length).toBe(2);
    element.querySelector<HTMLButtonElement>('.fermer')!.click();
    expect(service.toasts().length).toBe(1);
    vi.advanceTimersByTime(5000);
    expect(service.toasts().length).toBe(0);
    vi.useRealTimers();
  });
});
