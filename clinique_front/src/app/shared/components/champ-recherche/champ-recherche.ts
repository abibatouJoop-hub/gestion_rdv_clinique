import { ChangeDetectionStrategy, Component, effect, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

let compteur = 0;

/** Champ de recherche avec bouton « Rechercher » ; émet le texte saisi, sans espaces superflus. */
@Component({
  selector: 'app-champ-recherche',
  imports: [ReactiveFormsModule],
  templateUrl: './champ-recherche.html',
  styleUrl: './champ-recherche.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChampRechercheComponent {
  readonly libelle = input('Recherche');
  readonly placeholder = input('');
  readonly valeurInitiale = input('');
  readonly recherche = output<string>();

  protected readonly id = `recherche-${++compteur}`;
  protected readonly controle = new FormControl('', { nonNullable: true });

  constructor() {
    effect(() => this.controle.setValue(this.valeurInitiale()));
  }

  protected lancer(): void {
    this.recherche.emit(this.controle.value.trim());
  }
}
