import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IconeComponent } from '../icone/icone';
import { MetaPage } from '../../../core/models/page.model';

const PAGES_VISIBLES = 5;

/** Résumé (« Affichage 1–4 sur 12 ») et boutons de page. Les pages sont numérotées à partir de 0. */
@Component({
  selector: 'app-pagination',
  imports: [IconeComponent],
  templateUrl: './pagination.html',
  styleUrl: './pagination.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginationComponent {
  readonly page = input.required<MetaPage>();
  /** Remplace le résumé par défaut (ex. « 3 créneaux »). */
  readonly resume = input<string | null>(null);
  readonly changementPage = output<number>();

  protected readonly resumeAffiche = computed(() => {
    const personnalise = this.resume();
    if (personnalise !== null) {
      return personnalise;
    }
    const { number, size, totalElements } = this.page();
    if (totalElements === 0) {
      return 'Aucun résultat';
    }
    const debut = number * size + 1;
    const fin = Math.min((number + 1) * size, totalElements);
    return `Affichage ${debut}–${fin} sur ${totalElements}`;
  });

  /** Fenêtre de 5 numéros de page autour de la page courante. */
  protected readonly numeros = computed(() => {
    const { number, totalPages } = this.page();
    const debut = Math.max(0, Math.min(number - Math.floor(PAGES_VISIBLES / 2), totalPages - PAGES_VISIBLES));
    const fin = Math.min(totalPages, debut + PAGES_VISIBLES);
    return Array.from({ length: fin - debut }, (_, i) => debut + i);
  });

  protected aller(numero: number): void {
    const { number, totalPages } = this.page();
    if (numero !== number && numero >= 0 && numero < totalPages) {
      this.changementPage.emit(numero);
    }
  }
}
