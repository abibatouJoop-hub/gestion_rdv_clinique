import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, Subject, catchError, distinctUntilChanged, finalize, map, of, switchMap, tap } from 'rxjs';
import { Creneau } from '../../../core/models/creneau.model';
import { Patient, PatientRequete } from '../../../core/models/patient.model';
import { CreneauService } from '../../../core/services/creneau.service';
import { HORLOGE } from '../../../core/services/horloge';
import { PatientService } from '../../../core/services/patient.service';
import { ReferentielService } from '../../../core/services/referentiel.service';
import { RendezVousService } from '../../../core/services/rendez-vous.service';
import { ToastService } from '../../../core/services/toast.service';
import { aujourdHuiIso, estAVenir, formaterJourHeure } from '../../../core/utils/dates';
import { messageDetaille, messageErreur } from '../../../core/utils/erreurs';
import { compteDansQuota } from '../../../core/utils/regles';
import { ChargementComponent } from '../../../shared/components/chargement/chargement';
import { EtatVideComponent } from '../../../shared/components/etat-vide/etat-vide';
import { FormulairePatientComponent } from '../../../shared/components/formulaire-patient/formulaire-patient';
import { CreneauPipe } from '../../../shared/pipes/creneau.pipe';
import { CartePatientComponent } from '../composants/carte-patient/carte-patient';
import { EtapesComponent, Etape } from '../composants/etapes/etapes';
import { GrilleCreneauxComponent } from '../composants/grille-creneaux/grille-creneaux';
import { RecapitulatifComponent } from '../composants/recapitulatif/recapitulatif';

const RESULTATS_RECHERCHE = 6;
const CRENEAUX_PAR_JOUR = 100;

type EtatCreneaux = 'attente-choix' | 'chargement' | 'pret' | 'erreur';

interface DemandeCreneaux {
  medecinId: number | null;
  date: string;
}

@Component({
  selector: 'app-nouveau-rdv',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    EtapesComponent,
    CartePatientComponent,
    GrilleCreneauxComponent,
    RecapitulatifComponent,
    FormulairePatientComponent,
    ChargementComponent,
    EtatVideComponent,
    CreneauPipe,
  ],
  templateUrl: './nouveau-rdv.html',
  styleUrl: './nouveau-rdv.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NouveauRdvComponent implements OnInit {
  private readonly patients = inject(PatientService);
  private readonly creneauxService = inject(CreneauService);
  private readonly rendezVous = inject(RendezVousService);
  private readonly referentiel = inject(ReferentielService);
  private readonly toast = inject(ToastService);
  private readonly horloge = inject(HORLOGE);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);

  /** Patient présélectionné (`/rendez-vous/nouveau?patientId=3`). */
  readonly patientId = input<string | undefined>();

  protected readonly aujourdHui = aujourdHuiIso(this.horloge());

  // --- 1. Patient
  protected readonly recherche = this.fb.nonNullable.control('');
  protected readonly resultats = signal<readonly Patient[] | null>(null);
  protected readonly rechercheEnCours = signal(false);
  protected readonly patient = signal<Patient | null>(null);
  protected readonly rdvAVenir = signal<number | null>(null);
  protected readonly formulairePatientOuvert = signal(false);
  protected readonly creationPatientEnCours = signal(false);
  protected readonly erreurPatient = signal<string | null>(null);

  // --- 2. Médecin et créneau
  protected readonly choix = this.fb.group({
    specialiteId: this.fb.control<number | null>(null),
    medecinId: this.fb.control<number | null>(null),
    date: this.fb.nonNullable.control(this.aujourdHui),
  });
  private readonly specialiteId = toSignal(this.choix.controls.specialiteId.valueChanges, { initialValue: null });
  private readonly medecinId = toSignal(this.choix.controls.medecinId.valueChanges, { initialValue: null });
  protected readonly specialites = this.referentiel.specialites;
  protected readonly medecins = computed(() => {
    const specialite = this.specialiteId();
    return this.referentiel.medecins().filter((m) => specialite === null || m.specialiteId === specialite);
  });
  protected readonly etatCreneaux = signal<EtatCreneaux>('attente-choix');
  protected readonly creneaux = signal<readonly Creneau[]>([]);
  protected readonly creneau = signal<Creneau | null>(null);
  private readonly demandesCreneaux = new Subject<DemandeCreneaux>();

  // --- 3. Confirmation
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);

  protected readonly etapes = computed<Etape[]>(() => [
    { libelle: 'Patient', terminee: this.patient() !== null },
    { libelle: 'Médecin et créneau', terminee: this.creneau() !== null },
    { libelle: 'Confirmation', terminee: false },
  ]);

  protected readonly recap = computed(() => {
    const patient = this.patient();
    const creneau = this.creneau();
    const medecinId = creneau?.medecinId ?? this.medecinId();
    return {
      patient: patient ? `${patient.prenom} ${patient.nom}` : null,
      medecin:
        medecinId === null
          ? null
          : [this.referentiel.nomMedecin(medecinId), this.referentiel.specialiteDuMedecin(medecinId)]
              .filter((t) => t !== '')
              .join(', '),
      peutConfirmer: patient !== null && creneau !== null && creneau.libre,
      peutAttendre: patient !== null && creneau !== null && !creneau.libre,
    };
  });

  constructor() {
    this.choix.controls.specialiteId.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.choix.controls.medecinId.setValue(null));

    this.choix.valueChanges
      .pipe(
        map(() => ({ medecinId: this.choix.controls.medecinId.value, date: this.choix.controls.date.value })),
        distinctUntilChanged((a, b) => a.medecinId === b.medecinId && a.date === b.date),
        takeUntilDestroyed(),
      )
      .subscribe((demande) => this.demandesCreneaux.next(demande));

    this.demandesCreneaux
      .pipe(
        tap(() => this.creneau.set(null)),
        switchMap((demande) => this.chargerCreneaux(demande)),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  ngOnInit(): void {
    const id = Number(this.patientId());
    if (Number.isInteger(id) && id > 0) {
      this.patients
        .trouver(id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({ next: (p) => this.choisirPatient(p), error: (e: unknown) => this.toast.erreur(messageErreur(e)) });
    }
  }

  protected rechercher(): void {
    this.rechercheEnCours.set(true);
    this.patients
      .rechercher(this.recherche.value, { page: 0, size: RESULTATS_RECHERCHE, sort: 'nom,asc' })
      .pipe(
        finalize(() => this.rechercheEnCours.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (page) => this.resultats.set(page.content),
        error: (e: unknown) => this.toast.erreur(messageErreur(e)),
      });
  }

  protected choisirPatient(patient: Patient): void {
    this.patient.set(patient);
    this.erreur.set(null);
    this.rdvAVenir.set(null);
    if (!this.resultats()?.some((p) => p.id === patient.id)) {
      this.resultats.set([patient]);
    }
    this.rendezVous
      .lister({ patientId: patient.id, statut: 'CONFIRME' }, { page: 0, size: 100 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        // Si un autre patient a été choisi entre-temps, cette réponse ne le concerne plus.
        next: (page) => {
          if (this.patient()?.id === patient.id) {
            this.rdvAVenir.set(page.content.filter((r) => compteDansQuota(r, this.horloge())).length);
          }
        },
        error: () => this.rdvAVenir.set(null),
      });
  }

  protected creerPatient(requete: PatientRequete): void {
    this.creationPatientEnCours.set(true);
    this.erreurPatient.set(null);
    this.patients
      .creer(requete)
      .pipe(
        finalize(() => this.creationPatientEnCours.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (patient) => {
          this.referentiel.enregistrerPatient(patient);
          this.formulairePatientOuvert.set(false);
          this.toast.succes(`Patient ${patient.prenom} ${patient.nom} enregistré.`);
          this.choisirPatient(patient);
        },
        error: (e: unknown) => this.erreurPatient.set(messageDetaille(e)),
      });
  }

  protected ouvrirFormulairePatient(): void {
    this.erreurPatient.set(null);
    this.formulairePatientOuvert.set(true);
  }

  protected choisirCreneau(creneau: Creneau): void {
    this.creneau.set(creneau);
    this.erreur.set(null);
  }

  protected confirmer(): void {
    const { patient, creneau } = this.selection();
    if (patient === null || creneau === null) {
      return;
    }
    this.envoyer(this.rendezVous.prendre({ patientId: patient.id, creneauId: creneau.id }), () =>
      this.toast.succes(`Rendez-vous confirmé pour ${patient.prenom} ${patient.nom}, ${formaterJourHeure(creneau.debut)}.`),
    );
  }

  protected inscrireAttente(): void {
    const { patient, creneau } = this.selection();
    if (patient === null || creneau === null) {
      return;
    }
    this.envoyer(this.rendezVous.inscrireAttente({ patientId: patient.id, creneauId: creneau.id }), (attente) =>
      this.toast.succes(`${patient.prenom} ${patient.nom} est en liste d’attente (position ${attente.position}).`),
    );
  }

  private selection(): { patient: Patient | null; creneau: Creneau | null } {
    return { patient: this.patient(), creneau: this.creneau() };
  }

  /** Envoie la réservation ; un refus du back (409) s'affiche dans l'encart rouge. */
  private envoyer<T>(requete: Observable<T>, succes: (resultat: T) => void): void {
    const patient = this.patient()!;
    this.enCours.set(true);
    this.erreur.set(null);
    requete
      .pipe(
        finalize(() => this.enCours.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (resultat) => {
          succes(resultat);
          this.choisirPatient(patient);
          this.demandesCreneaux.next({ medecinId: this.choix.controls.medecinId.value, date: this.choix.controls.date.value });
        },
        error: (e: unknown) => this.erreur.set(messageErreur(e)),
      });
  }

  private chargerCreneaux({ medecinId, date }: DemandeCreneaux): Observable<unknown> {
    if (medecinId === null || date === '') {
      this.etatCreneaux.set('attente-choix');
      this.creneaux.set([]);
      return of(null);
    }
    this.etatCreneaux.set('chargement');
    return this.creneauxService
      .lister({ medecinId, date }, { page: 0, size: CRENEAUX_PAR_JOUR, sort: 'debut,asc' })
      .pipe(
        tap((page) => {
          this.creneaux.set(page.content.filter((c) => estAVenir(c.debut, this.horloge())));
          this.etatCreneaux.set('pret');
        }),
        catchError((e: unknown) => {
          this.toast.erreur(messageErreur(e));
          this.etatCreneaux.set('erreur');
          return of(null);
        }),
      );
  }
}
