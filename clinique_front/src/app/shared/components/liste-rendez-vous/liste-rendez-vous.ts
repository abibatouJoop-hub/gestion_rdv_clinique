import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RendezVous } from '../../../core/models/rendez-vous.model';
import { Badge } from '../../../core/utils/statuts';
import { BadgeStatutComponent } from '../badge-statut/badge-statut';

/** Ligne prête à afficher : la page calcule les libellés, la liste se contente de les montrer. */
export interface LigneRendezVous {
  rdv: RendezVous;
  /** « 08:30 · Aminata Diallo » */
  titre: string;
  /** « Dr Fatou Ndiaye » ou plage horaire */
  sousTitre: string;
  badge: Badge;
  /** Boutons « Présent » et « Marquer absent » visibles. */
  pointable: boolean;
}

/** Liste compacte de rendez-vous (tableau de bord, agenda du médecin). */
@Component({
  selector: 'app-liste-rendez-vous',
  imports: [BadgeStatutComponent],
  templateUrl: './liste-rendez-vous.html',
  styleUrl: './liste-rendez-vous.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListeRendezVousComponent {
  readonly lignes = input.required<readonly LigneRendezVous[]>();
  /** Rendez-vous dont le pointage est en cours d'envoi (boutons désactivés). */
  readonly idEnCours = input<number | null>(null);
  readonly present = output<RendezVous>();
  readonly absent = output<RendezVous>();
}
