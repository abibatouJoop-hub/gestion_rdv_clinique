import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { Patient } from '../../../../core/models/patient.model';
import { Badge, GenreBadge, QUOTA_RDV_A_VENIR, SEUIL_BLOCAGE } from '../../../../core/utils/statuts';
import { BadgeStatutComponent } from '../../../../shared/components/badge-statut/badge-statut';

/** Patient proposé dans la recherche ; sélectionnable. */
@Component({
  selector: 'app-carte-patient',
  imports: [BadgeStatutComponent],
  templateUrl: './carte-patient.html',
  styleUrl: './carte-patient.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartePatientComponent {
  readonly patient = input.required<Patient>();
  readonly selectionne = input(false);
  /** Rendez-vous confirmés à venir (connu une fois le patient choisi). */
  readonly rdvAVenir = input<number | null>(null);
  readonly choix = output<Patient>();

  protected readonly badgePenalites = computed<Badge>(() => {
    const { pointsPenalite: n, bloque } = this.patient();
    if (bloque) {
      return { libelle: `Bloqué (${n} pts)`, genre: 'danger' };
    }
    const genre: GenreBadge = n === 0 ? 'succes' : n >= SEUIL_BLOCAGE - 1 ? 'danger' : 'avertissement';
    return { libelle: n === 0 ? 'Aucune pénalité' : `${n} pénalité${n > 1 ? 's' : ''}`, genre };
  });

  protected readonly badgeQuota = computed<Badge | null>(() => {
    const n = this.rdvAVenir();
    return n === null
      ? null
      : { libelle: `${n} / ${QUOTA_RDV_A_VENIR} RDV à venir`, genre: n >= QUOTA_RDV_A_VENIR ? 'danger' : 'info' };
  });

  protected readonly coordonnees = computed(() =>
    [this.patient().email, this.patient().telephone].filter((v) => !!v).join(' · '),
  );
}
