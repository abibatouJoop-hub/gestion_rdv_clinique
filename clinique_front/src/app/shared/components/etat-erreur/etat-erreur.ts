import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** Erreur de chargement (réseau ou métier) avec un bouton « Réessayer ». */
@Component({
  selector: 'app-etat-erreur',
  templateUrl: './etat-erreur.html',
  styleUrl: './etat-erreur.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EtatErreurComponent {
  readonly message = input.required<string>();
  readonly nouvelEssai = output<void>();
}
