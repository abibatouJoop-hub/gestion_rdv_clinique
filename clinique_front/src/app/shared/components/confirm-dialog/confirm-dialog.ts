import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ModaleComponent } from '../modale/modale';

let compteur = 0;

/**
 * Confirmation d'une action destructrice (« Oui, annuler » / « Garder »).
 * Le focus part sur « Garder » : un appui réflexe sur Entrée ne détruit rien.
 */
@Component({
  selector: 'app-confirm-dialog',
  imports: [ModaleComponent],
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  readonly titre = input.required<string>();
  readonly message = input.required<string>();
  readonly libelleConfirmer = input('Confirmer');
  readonly libelleAbandonner = input('Annuler');
  readonly enCours = input(false);
  readonly confirmation = output<void>();
  readonly abandon = output<void>();

  protected readonly idMessage = `confirmation-message-${++compteur}`;
}
