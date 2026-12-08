import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import { Creneau, CreneauRequete, FiltresCreneau } from '../../../core/models/creneau.model';
import { MetaPage } from '../../../core/models/page.model';
import { CreneauService } from '../../../core/services/creneau.service';
import { HORLOGE } from '../../../core/services/horloge';
import { ReferentielService } from '../../../core/services/referentiel.service';
import { ToastService } from '../../../core/services/toast.service';
import { estPasse, formaterJourLong, formaterPlageHoraire, majusculeInitiale } from '../../../core/utils/dates';
import { messageDetaille, messageErreur } from '../../../core/utils/erreurs';
import { Badge, badgeCreneau } from '../../../core/utils/statuts';
import { BadgeStatutComponent } from '../../../shared/components/badge-statut/badge-statut';
import { ChargementComponent } from '../../../shared/components/chargement/chargement';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { EtatErreurComponent } from '../../../shared/components/etat-erreur/etat-erreur';
import { EtatVideComponent } from '../../../shared/components/etat-vide/etat-vide';
import { PaginationComponent } from '../../../shared/components/pagination/pagination';
import { FormulaireCreneauComponent } from './formulaire-creneau/formulaire-creneau';
import { ReservationCreneauService } from './reservation-creneau.service';

type Etat = 'chargement' | 'pret' | 'erreur';
type EtatCreneau = 'tous' | 'libre' | 'reserve';

const TAILLE_PAGE = 10;

const PASSE: Badge = { libelle: 'Passé', genre: 'neutre' };

interface LigneCreneau {
  creneau: Creneau;
  jour: string;
  horaire: string;
  badge: Badge;
  /** Libre et à venir : on peut le modifier ou le supprimer. */
  modifiable: boolean;
}

/** Créneaux des médecins : création, modification, suppression. `?medecinId=2` présélectionne un médecin. */
@Component({
  selector: 'app-creneaux',
  imports: [
    ReactiveFormsModule,
    BadgeStatutComponent,
    PaginationComponent,
    ConfirmDialogComponent,
    ChargementComponent,
    EtatErreurComponent,
    EtatVideComponent,
    FormulaireCreneauComponent,
  ],
  templateUrl: './creneaux.html',
  styleUrl: './creneaux.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreneauxComponent implements OnInit {
  private readonly service = inject(CreneauService);
  private readonly reservation = inject(ReservationCreneauService);
  private readonly referentiel = inject(ReferentielService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly horloge = inject(HORLOGE);
  private readonly destroyRef = inject(DestroyRef);

  /** Paramètre d'URL lié par le routeur. */
  readonly medecinId = input<string | undefined>();

  protected readonly medecins = this.referentiel.medecins;
  private readonly fb = inject(FormBuilder);
  protected readonly formulaire = this.fb.group({
    medecinId: this.fb.control<number | null>(null),
    date: this.fb.nonNullable.control(''),
    etat: this.fb.nonNullable.control<EtatCreneau>('tous'),
  });

  private readonly filtres = signal<FiltresCreneau>({});
  protected readonly etat = signal<Etat>('chargement');
  protected readonly erreur = signal('');
  protected readonly meta = signal<MetaPage>({ size: TAILLE_PAGE, number: 0, totalElements: 0, totalPages: 0 });
  private readonly creneaux = signal<readonly Creneau[]>([]);

  /** `null` : formulaire fermé ; `'nouveau'` : création ; sinon le créneau modifié. */
  protected readonly enEdition = signal<Creneau | 'nouveau' | null>(null);
  protected readonly creneauEdite = computed(() => {
    const e = this.enEdition();
    return e === 'nouveau' ? null : e;
  });
  protected readonly medecinFiltre = computed(() => this.filtres().medecinId ?? null);
  protected readonly enregistrementEnCours = signal(false);
  protected readonly erreurFormulaire = signal<string | null>(null);
  protected readonly aSupprimer = signal<Creneau | null>(null);
  protected readonly suppressionEnCours = signal(false);
  protected readonly idEnCours = signal<number | null>(null);

  protected readonly lignes = computed<LigneCreneau[]>(() => {
    const maintenant = this.horloge();
    return this.creneaux().map((creneau) => {
      const passe = estPasse(creneau.debut, maintenant);
      return {
        creneau,
        jour: majusculeInitiale(formaterJourLong(creneau.debut)),
        horaire: formaterPlageHoraire(creneau.debut, creneau.fin),
        badge: creneau.libre && passe ? PASSE : badgeCreneau(creneau.libre),
        modifiable: creneau.libre && !passe,
      };
    });
  });

  protected readonly messageSuppression = computed(() => {
    const c = this.aSupprimer();
    return c
      ? `Le créneau du ${formaterJourLong(c.debut)} (${formaterPlageHoraire(c.debut, c.fin)}) de ${c.medecinNom} sera supprimé.`
      : '';
  });

  ngOnInit(): void {
    const id = Number(this.medecinId());
    if (Number.isInteger(id) && id > 0) {
      this.formulaire.controls.medecinId.setValue(id);
    }
    this.appliquerFiltres();
  }

  protected appliquerFiltres(): void {
    const v = this.formulaire.getRawValue();
    this.filtres.set({
      medecinId: v.medecinId,
      date: v.date || null,
      libre: v.etat === 'tous' ? null : v.etat === 'libre',
    });
    this.charger(0);
  }

  protected reinitialiser(): void {
    this.formulaire.reset();
    this.appliquerFiltres();
  }

  protected charger(page: number = this.meta().number): void {
    this.etat.set('chargement');
    this.service
      .lister(this.filtres(), { page, size: TAILLE_PAGE, sort: 'debut,asc' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (resultat) => {
          this.creneaux.set(resultat.content);
          this.meta.set(resultat.page);
          this.etat.set('pret');
        },
        error: (e: unknown) => {
          this.erreur.set(messageErreur(e));
          this.etat.set('erreur');
        },
      });
  }

  protected ouvrir(creneau: Creneau | 'nouveau'): void {
    this.erreurFormulaire.set(null);
    this.enEdition.set(creneau);
  }

  protected enregistrer(requete: CreneauRequete): void {
    const edite = this.creneauEdite();
    const envoi: Observable<Creneau> = edite ? this.service.modifier(edite.id, requete) : this.service.creer(requete);
    this.enregistrementEnCours.set(true);
    this.erreurFormulaire.set(null);
    envoi
      .pipe(
        finalize(() => this.enregistrementEnCours.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (creneau) => {
          this.referentiel.enregistrerCreneau(creneau);
          this.toast.succes(
            `Créneau du ${formaterJourLong(creneau.debut)} (${formaterPlageHoraire(creneau.debut, creneau.fin)}) ${edite ? 'modifié' : 'créé'}.`,
          );
          this.enEdition.set(null);
          this.charger();
        },
        error: (e: unknown) => this.erreurFormulaire.set(messageDetaille(e)),
      });
  }

  protected confirmerSuppression(): void {
    const creneau = this.aSupprimer();
    if (!creneau) {
      return;
    }
    this.suppressionEnCours.set(true);
    this.service
      .supprimer(creneau.id)
      .pipe(
        finalize(() => this.suppressionEnCours.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.referentiel.oublierCreneau(creneau.id);
          this.toast.succes('Créneau supprimé.');
          this.aSupprimer.set(null);
          // Dernier élément d'une page : on revient à la précédente.
          const { number } = this.meta();
          this.charger(this.creneaux().length === 1 && number > 0 ? number - 1 : number);
        },
        error: (e: unknown) => {
          this.aSupprimer.set(null);
          this.toast.erreur(messageErreur(e));
        },
      });
  }

  protected voirPatient(creneau: Creneau): void {
    this.idEnCours.set(creneau.id);
    this.reservation
      .patientDuCreneau(creneau.id)
      .pipe(
        finalize(() => this.idEnCours.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (patientId) => {
          if (patientId === null) {
            this.toast.info('Aucun rendez-vous actif trouvé pour ce créneau.');
          } else {
            void this.router.navigate(['/patients'], { queryParams: { fiche: patientId } });
          }
        },
        error: (e: unknown) => this.toast.erreur(messageErreur(e)),
      });
  }
}
