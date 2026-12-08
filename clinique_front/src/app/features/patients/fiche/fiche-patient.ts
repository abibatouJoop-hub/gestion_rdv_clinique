import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { forkJoin, map } from 'rxjs';
import { Notification, TypeNotification } from '../../../core/models/notification.model';
import { Patient } from '../../../core/models/patient.model';
import { RendezVous } from '../../../core/models/rendez-vous.model';
import { NotificationService } from '../../../core/services/notification.service';
import { PatientService } from '../../../core/services/patient.service';
import { ReferentielService } from '../../../core/services/referentiel.service';
import { RendezVousService } from '../../../core/services/rendez-vous.service';
import { formaterHeure, formaterJourMois } from '../../../core/utils/dates';
import { messageErreur } from '../../../core/utils/erreurs';
import { Badge, badgeEtatPatient, badgePenalites, badgeRendezVous } from '../../../core/utils/statuts';
import { BadgeStatutComponent } from '../../../shared/components/badge-statut/badge-statut';
import { ChargementComponent } from '../../../shared/components/chargement/chargement';
import { EtatErreurComponent } from '../../../shared/components/etat-erreur/etat-erreur';
import { ModaleComponent } from '../../../shared/components/modale/modale';

type Etat = 'chargement' | 'pret' | 'erreur';

const HISTORIQUE_MAX = 50;
const NOTIFICATIONS_MAX = 20;

const LIBELLES_NOTIFICATION: Readonly<Record<TypeNotification, string>> = {
  RDV_CONFIRME: 'Confirmation',
  RDV_ANNULE: 'Annulation',
  RDV_RAPPEL: 'Rappel J-1',
};

interface DossierPatient {
  patient: Patient;
  rendezVous: RendezVous[];
  notifications: Notification[];
}

/** Fiche patient en panneau latéral : coordonnées, historique et notifications reçues. */
@Component({
  selector: 'app-fiche-patient',
  imports: [RouterLink, ModaleComponent, BadgeStatutComponent, ChargementComponent, EtatErreurComponent],
  templateUrl: './fiche-patient.html',
  styleUrl: './fiche-patient.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FichePatientComponent implements OnInit {
  private readonly patients = inject(PatientService);
  private readonly rendezVousService = inject(RendezVousService);
  private readonly notificationsService = inject(NotificationService);
  private readonly referentiel = inject(ReferentielService);
  private readonly destroyRef = inject(DestroyRef);

  readonly patientId = input.required<number>();
  readonly fermeture = output<void>();
  readonly modification = output<Patient>();

  protected readonly etat = signal<Etat>('chargement');
  protected readonly erreur = signal('');
  private readonly dossier = signal<DossierPatient | null>(null);

  protected readonly patient = computed(() => this.dossier()?.patient ?? null);
  protected readonly titre = computed(() => {
    const p = this.patient();
    return p ? `Fiche patient : ${p.prenom} ${p.nom}` : 'Fiche patient';
  });
  protected readonly badges = computed<{ penalites: Badge; etat: Badge } | null>(() => {
    const p = this.patient();
    return p ? { penalites: badgePenalites(p.pointsPenalite), etat: badgeEtatPatient(p.bloque) } : null;
  });

  protected readonly historique = computed(() =>
    (this.dossier()?.rendezVous ?? []).map((rdv) => ({
      id: rdv.id,
      quand: `${formaterJourMois(rdv.debut)} ${formaterHeure(rdv.debut)}`,
      ou: this.referentiel.specialiteDuMedecin(rdv.medecinId) || this.referentiel.nomMedecin(rdv.medecinId),
      medecin: this.referentiel.nomMedecin(rdv.medecinId),
      badge: badgeRendezVous(rdv.statut),
    })),
  );

  protected readonly notifications = computed(() =>
    (this.dossier()?.notifications ?? []).map((n) => ({
      id: n.id,
      texte: `${LIBELLES_NOTIFICATION[n.type]} ${formaterJourMois(n.creeLe)}`,
      message: n.message,
    })),
  );

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    const id = this.patientId();
    this.etat.set('chargement');
    forkJoin({
      patient: this.patients.trouver(id),
      rendezVous: this.rendezVousService
        .lister({ patientId: id }, { page: 0, size: HISTORIQUE_MAX, sort: 'debut,desc' })
        .pipe(map((p) => p.content)),
      notifications: this.notificationsService
        .lister({ patientId: id }, { page: 0, size: NOTIFICATIONS_MAX })
        .pipe(map((p) => p.content)),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (dossier) => {
          this.referentiel.enregistrerPatient(dossier.patient);
          this.dossier.set(dossier);
          this.etat.set('pret');
        },
        error: (e: unknown) => {
          this.erreur.set(messageErreur(e));
          this.etat.set('erreur');
        },
      });
  }
}
