import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Page provisoire affichée tant que l'écran correspondant n'est pas réalisé. */
@Component({
  selector: 'app-en-construction',
  templateUrl: './en-construction.html',
  styleUrl: './en-construction.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EnConstructionComponent {
  /** Fourni par les `data` de la route (liaison des entrées du routeur). */
  readonly titre = input('Teranga RDV');
}
