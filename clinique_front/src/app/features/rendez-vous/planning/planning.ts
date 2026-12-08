import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize, switchMap } from 'rxjs';
import { MetaPage } from '../../../core/models/page.model';
import { RendezVous, StatutRendezVous } from '../../../core/models/rendez-vous.model';
import { HORLOGE } from '../../../core/services/horloge';
import { Pointage, PointageService } from '../../../core/services/pointage.service';
import { ReferentielService } from '../../../core/services/referentiel.service';
import { RendezVousService } from '../../../core/services/rendez-vous.service';
import { ToastService } from '../../../core/services/toast.service';
import { formaterJourHeure, majusculeInitiale } from '../../../core/utils/dates';
import { messageErreur } from '../../../core/utils/erreurs';
import { annulationTardive, peutAnnuler, peutMarquerPresence } from '../../../core/utils/regles';
import { Badge, FILTRES_STATUT, PENALITE_ANNULATION_TARDIVE, badgeRendezVous } from '../../../core/utils/statuts';
import { BadgeStatutComponent } from '../../../shared/components/badge-statut/badge-statut';
import { ChargementComponent } from '../../../shared/components/chargement/chargement';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { EtatErreurComponent } from '../../../shared/components/etat-erreur/etat-erreur';
import { EtatVideComponent } from '../../../shared/components/etat-vide/etat-vide';
import { PaginationComponent } from '../../../shared/components/pagination/pagination';
import { FILTRES_VIDES, FiltresPlanning } from './filtres-planning';
import { PlanningService } from './planning.service';

type Etat = 'chargement' | 'pret' | 'erreur';

const TAILLE_PAGE = 10;

interface LignePlanning {
  rdv: RendezVous;
  date: string;
  patient: string;
  medecin: string;
  badge: Badge;
  annulable: boolean;
  pointable: boolean;
}

@Component({
  selector: 'app-planning',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    BadgeStatutComponent,
    PaginationComponent,
    ConfirmDialogComponent,
    ChargementComponent,
    EtatErreurComponent,
    EtatVideComponent,
  ],
  templateUrl: './planning.html',
  styleUrl: './planning.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlanningComponent {
  private readonly planning = inject(PlanningService);
  private readonly rendezVousService = inject(RendezVousService);
  private readonly pointage = inject(PointageService);
  private readonly referentiel = inject(ReferentielService);
  private readonly toast = inject(ToastService);
  private readonly horloge = inject(HORLOGE);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly filtresStatut = FILTRES_STATUT;
  protected readonly medecins = this.referentiel.medecins;
  private readonly fb = inject(FormBuilder);
  protected readonly formulaire = this.fb.group({
    patient: this.fb.nonNullable.control(''),
    medecinId: this.fb.control<number | null>(null),
    date: this.fb.nonNullable.control(''),
  });

  protected readonly filtres = signal<FiltresPlanning>(FILTRES_VIDES);
  protected readonly etat = signal<Etat>('chargement');
  protected readonly erreur = signal('');
  protected readonly meta = signal<MetaPage>({ size: TAILLE_PAGE, number: 0, totalElements: 0, totalPages: 0 });
  private readonly rendezVous = signal<readonly RendezVous[]>([]);
  protected readonly idEnCours = signal<number | null>(null);
  protected readonly aAnnuler = signal<RendezVous | null>(null);
  protected readonly annulationEnCours = signal(false);

  protected readonly lignes = computed<LignePlanning[]>(() => {
    const maintenant = this.horloge();
    return this.rendezVous().map((rdv) => ({
      rdv,
      date: majusculeInitiale(formaterJourHeure(rdv.debut)),
      patient: this.referentiel.nomPatient(rdv.patientId),
      medecin: this.referentiel.nomMedecin(rdv.medecinId),
      badge: badgeRendezVous(rdv.statut),
      annulable: peutAnnuler(rdv, maintenant),
      pointable: peutMarquerPresence(rdv, maintenant),
    }));
  });

  protected readonly resume = computed(() => {
    const { totalElements, number, totalPages } = this.meta();
    const resultats = `${totalElements} résultat${totalElements > 1 ? 's' : ''}`;
    return totalPages > 0 ? `${resultats} · page ${number + 1} sur ${totalPages}` : resultats;
  });

  /** Texte de la fenêtre d'annulation : pénalité éventuelle et promotion de la liste d'attente. */
  protected readonly messageAnnulation = computed(() => {
    const rdv = this.aAnnuler();
    if (rdv === null) {
      return '';
    }
    const qui = `${this.referentiel.nomPatient(rdv.patientId)}, ${formaterJourHeure(rdv.debut)}.`;
    const penalite = annulationTardive(rdv, this.horloge())
      ? `Annulation à moins de 24 h : ${PENALITE_ANNULATION_TARDIVE} point de pénalité pour le patient.`
      : 'Annulation à plus de 24 h : aucune pénalité.';
    return `${qui} ${penalite} Si des patients attendent ce créneau, le premier sera confirmé automatiquement.`;
  });

  constructor() {
    this.charger(0);
  }

  protected appliquerFiltres(): void {
    const v = this.formulaire.getRawValue();
    this.filtres.update((f) => ({ ...f, patient: v.patient, medecinId: v.medecinId, date: v.date }));
    this.charger(0);
  }

  protected reinitialiser(): void {
    this.formulaire.reset({ patient: '', medecinId: null, date: '' });
    this.filtres.set(FILTRES_VIDES);
    this.charger(0);
  }

  protected choisirStatut(statut: StatutRendezVous | null): void {
    this.filtres.update((f) => ({ ...f, statut }));
    this.charger(0);
  }

  protected charger(numero: number = this.meta().number): void {
    this.etat.set('chargement');
    this.planning
      .charger(this.filtres(), numero, TAILLE_PAGE)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (page) => {
          // Page vidée par une annulation (filtre « Confirmés ») : on revient à la précédente.
          if (page.content.length === 0 && numero > 0) {
            this.charger(numero - 1);
            return;
          }
          this.rendezVous.set(page.content);
          this.meta.set(page.page);
          this.etat.set('pret');
        },
        error: (e: unknown) => {
          this.erreur.set(messageErreur(e));
          this.etat.set('erreur');
        },
      });
  }

  protected pointer(rdv: RendezVous, pointage: Pointage): void {
    this.idEnCours.set(rdv.id);
    this.pointage
      .pointer(rdv, pointage)
      .pipe(
        finalize(() => this.idEnCours.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (maj) => this.rendezVous.update((liste) => liste.map((r) => (r.id === maj.id ? maj : r))),
        error: (e: unknown) => this.toast.erreur(messageErreur(e)),
      });
  }

  protected confirmerAnnulation(): void {
    const rdv = this.aAnnuler();
    if (rdv === null) {
      return;
    }
    this.annulationEnCours.set(true);
    this.rendezVousService
      .annuler(rdv.id)
      .pipe(
        // les pénalités du patient ont pu changer
        switchMap(() => this.referentiel.rechargerPatient(rdv.patientId)),
        finalize(() => this.annulationEnCours.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.aAnnuler.set(null);
          this.toast.succes(`Rendez-vous de ${this.referentiel.nomPatient(rdv.patientId)} annulé.`);
          // une promotion depuis la liste d'attente a pu créer un nouveau rendez-vous
          this.charger();
        },
        error: (e: unknown) => {
          this.aAnnuler.set(null);
          this.toast.erreur(messageErreur(e));
        },
      });
  }
}
