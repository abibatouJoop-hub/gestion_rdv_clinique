import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Indicateur de chargement annoncé aux lecteurs d'écran. */
@Component({
  selector: 'app-chargement',
  templateUrl: './chargement.html',
  styleUrl: './chargement.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChargementComponent {
  readonly message = input('Chargement…');
}
