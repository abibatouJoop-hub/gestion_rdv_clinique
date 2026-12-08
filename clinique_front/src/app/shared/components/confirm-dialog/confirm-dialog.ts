import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ModaleComponent } from '../modale/modale';

/** Confirmation d'une action destructrice (« Oui, annuler » / « Garder »). */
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
}
