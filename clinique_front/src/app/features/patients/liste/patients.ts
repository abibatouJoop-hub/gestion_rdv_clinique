import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import { MetaPage } from '../../../core/models/page.model';
import { Patient, PatientRequete } from '../../../core/models/patient.model';
import { PatientService } from '../../../core/services/patient.service';
import { ReferentielService } from '../../../core/services/referentiel.service';
import { ToastService } from '../../../core/services/toast.service';
import { messageDetaille, messageErreur } from '../../../core/utils/erreurs';
import { Badge, badgeEtatPatient, badgePenalites } from '../../../core/utils/statuts';
import { BadgeStatutComponent } from '../../../shared/components/badge-statut/badge-statut';
import { ChampRechercheComponent } from '../../../shared/components/champ-recherche/champ-recherche';
import { ChargementComponent } from '../../../shared/components/chargement/chargement';
import { EtatErreurComponent } from '../../../shared/components/etat-erreur/etat-erreur';
import { EtatVideComponent } from '../../../shared/components/etat-vide/etat-vide';
import { FormulairePatientComponent } from '../../../shared/components/formulaire-patient/formulaire-patient';
import { PaginationComponent } from '../../../shared/components/pagination/pagination';
import { FichePatientComponent } from '../fiche/fiche-patient';

type Etat = 'chargement' | 'pret' | 'erreur';

const TAILLE_PAGE = 10;

interface LignePatient {
  patient: Patient;
  nom: string;
  penalites: Badge;
  etat: Badge;
}

/**
 * Liste des patients. La fiche (`?fiche=3`) et le formulaire de création (`?nouveau=1`)
 * sont pilotés par l'URL : on peut y arriver depuis le planning ou le tableau de bord.
 */
@Component({
  selector: 'app-patients',
  imports: [
    BadgeStatutComponent,
    ChampRechercheComponent,
    PaginationComponent,
    FormulairePatientComponent,
    FichePatientComponent,
    ChargementComponent,
    EtatErreurComponent,
    EtatVideComponent,
  ],
  templateUrl: './patients.html',
  styleUrl: './patients.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientListComponent {
  private readonly service = inject(PatientService);
  private readonly referentiel = inject(ReferentielService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  /** Paramètres d'URL liés par le routeur. */
  readonly fiche = input<string | undefined>();
  readonly nouveau = input<string | undefined>();

  protected readonly ficheId = computed(() => {
    const id = Number(this.fiche());
    return Number.isInteger(id) && id > 0 ? id : null;
  });
  protected readonly enEdition = signal<Patient | null>(null);
  protected readonly formulaireOuvert = computed(() => this.nouveau() === '1' || this.enEdition() !== null);

  protected readonly recherche = signal('');
  protected readonly etat = signal<Etat>('chargement');
  protected readonly erreur = signal('');
  protected readonly meta = signal<MetaPage>({ size: TAILLE_PAGE, number: 0, totalElements: 0, totalPages: 0 });
  private readonly patients = signal<readonly Patient[]>([]);
  protected readonly enregistrementEnCours = signal(false);
  protected readonly erreurFormulaire = signal<string | null>(null);

  protected readonly lignes = computed<LignePatient[]>(() =>
    this.patients().map((patient) => ({
      patient,
      nom: `${patient.prenom} ${patient.nom}`,
      penalites: badgePenalites(patient.pointsPenalite),
      etat: badgeEtatPatient(patient.bloque),
    })),
  );

  constructor() {
    this.charger(0);
  }

  protected rechercher(texte: string): void {
    this.recherche.set(texte);
    this.charger(0);
  }

  protected charger(page: number = this.meta().number): void {
    this.etat.set('chargement');
    this.service
      .rechercher(this.recherche(), { page, size: TAILLE_PAGE, sort: 'nom,asc' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (resultat) => {
          this.patients.set(resultat.content);
          this.meta.set(resultat.page);
          this.etat.set('pret');
        },
        error: (e: unknown) => {
          this.erreur.set(messageErreur(e));
          this.etat.set('erreur');
        },
      });
  }

  protected ouvrirFiche(id: number): void {
    this.naviguer({ fiche: id });
  }

  protected fermerFiche(): void {
    this.naviguer({ fiche: null });
  }

  protected ouvrirCreation(): void {
    this.erreurFormulaire.set(null);
    this.naviguer({ nouveau: 1 });
  }

  protected modifier(patient: Patient): void {
    this.erreurFormulaire.set(null);
    this.enEdition.set(patient);
    if (this.ficheId() !== null) {
      this.fermerFiche();
    }
  }

  protected fermerFormulaire(): void {
    this.enEdition.set(null);
    if (this.nouveau() !== undefined) {
      this.naviguer({ nouveau: null });
    }
  }

  protected enregistrer(requete: PatientRequete): void {
    const edite = this.enEdition();
    const envoi: Observable<Patient> = edite ? this.service.modifier(edite.id, requete) : this.service.creer(requete);
    this.enregistrementEnCours.set(true);
    this.erreurFormulaire.set(null);
    envoi
      .pipe(
        finalize(() => this.enregistrementEnCours.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (patient) => {
          this.referentiel.enregistrerPatient(patient);
          this.toast.succes(`Patient ${patient.prenom} ${patient.nom} ${edite ? 'modifié' : 'enregistré'}.`);
          this.fermerFormulaire();
          this.charger();
        },
        error: (e: unknown) => this.erreurFormulaire.set(messageDetaille(e)),
      });
  }

  private naviguer(parametres: Record<string, number | null>): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: parametres, queryParamsHandling: 'merge' });
  }
}
