import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Badge } from '../../../core/utils/statuts';
import { BadgeStatutComponent } from '../badge-statut/badge-statut';

export interface LigneNotification {
  id: number;
  type: Badge;
  message: string;
  /** « Patient : Aminata Diallo » (journal du secrétariat). */
  destinataire?: string;
  /** « Il y a 2 h » */
  anciennete: string;
  lecture: Badge;
  lue: boolean;
}

/** Journal de notifications (maquette « Notifications envoyées »). */
@Component({
  selector: 'app-liste-notifications',
  imports: [BadgeStatutComponent],
  templateUrl: './liste-notifications.html',
  styleUrl: './liste-notifications.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListeNotificationsComponent {
  readonly lignes = input.required<readonly LigneNotification[]>();
  /** Affiche « Marquer comme lue » sur les notifications non lues. */
  readonly marquageLecture = input(false);
  readonly lue = output<number>();
}
