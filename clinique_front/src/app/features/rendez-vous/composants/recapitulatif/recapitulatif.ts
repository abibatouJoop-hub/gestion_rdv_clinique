import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** Carte « 3. Récapitulatif » avec les deux actions possibles. */
@Component({
  selector: 'app-recapitulatif',
  templateUrl: './recapitulatif.html',
  styleUrl: './recapitulatif.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecapitulatifComponent {
  readonly patient = input<string | null>(null);
  readonly medecin = input<string | null>(null);
  readonly creneau = input<string | null>(null);
  readonly peutConfirmer = input(false);
  readonly peutAttendre = input(false);
  readonly enCours = input(false);
  readonly confirmation = output<void>();
  readonly attente = output<void>();
}
