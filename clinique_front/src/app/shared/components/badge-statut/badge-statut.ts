import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Badge } from '../../../core/utils/statuts';

/** Pastille colorée : le libellé et la couleur viennent des règles de `core/utils/statuts`. */
@Component({
  selector: 'app-badge-statut',
  templateUrl: './badge-statut.html',
  styleUrl: './badge-statut.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgeStatutComponent {
  readonly badge = input.required<Badge>();
}
