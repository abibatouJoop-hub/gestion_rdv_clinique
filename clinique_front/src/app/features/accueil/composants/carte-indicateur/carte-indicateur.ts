import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type TonIndicateur = 'primaire' | 'bleu' | 'orange' | 'rouge';

/** Chiffre clé du tableau de bord. */
@Component({
  selector: 'app-carte-indicateur',
  templateUrl: './carte-indicateur.html',
  styleUrl: './carte-indicateur.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarteIndicateurComponent {
  readonly valeur = input.required<number | null>();
  readonly libelle = input.required<string>();
  readonly ton = input<TonIndicateur>('primaire');
}
