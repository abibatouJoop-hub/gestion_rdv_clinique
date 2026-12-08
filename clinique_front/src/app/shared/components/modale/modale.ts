import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  inject,
  input,
  output,
} from '@angular/core';
import { IconeComponent } from '../icone/icone';

const FOCUSABLES = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

let compteur = 0;

/**
 * Fenêtre modale (au centre) ou panneau latéral (à droite).
 * Le parent l'affiche avec `@if` ; Échap, le fond et la croix émettent `fermeture`.
 * Le focus entre dans la fenêtre, y reste, et revient à l'élément d'origine à la fermeture.
 */
@Component({
  selector: 'app-modale',
  imports: [IconeComponent],
  templateUrl: './modale.html',
  styleUrl: './modale.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'surTouche($event)' },
})
export class ModaleComponent implements AfterViewInit, OnDestroy {
  readonly titre = input.required<string>();
  readonly sousTitre = input<string | null>(null);
  readonly variante = input<'centre' | 'lateral'>('centre');
  /** Rôle ARIA : `alertdialog` pour une confirmation. */
  readonly roleAria = input<'dialog' | 'alertdialog'>('dialog');
  readonly fermeture = output<void>();

  protected readonly idTitre = `modale-titre-${++compteur}`;
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly focusInitial = document.activeElement instanceof HTMLElement ? document.activeElement : null;

  ngAfterViewInit(): void {
    const contenu = this.hote.nativeElement.querySelector('.contenu');
    const premier = contenu?.querySelector<HTMLElement>(FOCUSABLES);
    (premier ?? this.hote.nativeElement.querySelector<HTMLElement>('.fenetre'))?.focus();
  }

  ngOnDestroy(): void {
    this.focusInitial?.focus();
  }

  protected surTouche(evenement: KeyboardEvent): void {
    if (evenement.key === 'Escape') {
      evenement.preventDefault();
      this.fermeture.emit();
    } else if (evenement.key === 'Tab') {
      this.garderFocus(evenement);
    }
  }

  private garderFocus(evenement: KeyboardEvent): void {
    const elements = [...this.hote.nativeElement.querySelectorAll<HTMLElement>(FOCUSABLES)];
    if (elements.length === 0) {
      return;
    }
    const premier = elements[0]!;
    const dernier = elements[elements.length - 1]!;
    if (evenement.shiftKey && document.activeElement === premier) {
      evenement.preventDefault();
      dernier.focus();
    } else if (!evenement.shiftKey && document.activeElement === dernier) {
      evenement.preventDefault();
      premier.focus();
    }
  }
}
