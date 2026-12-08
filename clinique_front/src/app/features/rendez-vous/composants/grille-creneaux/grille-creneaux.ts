import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Creneau } from '../../../../core/models/creneau.model';
import { HeurePipe } from '../../../../shared/pipes/heure.pipe';

/** Créneaux d'une journée. Un créneau complet est barré mais reste sélectionnable (liste d'attente). */
@Component({
  selector: 'app-grille-creneaux',
  imports: [HeurePipe],
  templateUrl: './grille-creneaux.html',
  styleUrl: './grille-creneaux.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GrilleCreneauxComponent {
  readonly creneaux = input.required<readonly Creneau[]>();
  readonly selectionId = input<number | null>(null);
  readonly choix = output<Creneau>();
}
