import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import { FiltresMedecin, Medecin, MedecinRequete } from '../../../core/models/medecin.model';
import { MetaPage } from '../../../core/models/page.model';
import { MedecinService } from '../../../core/services/medecin.service';
import { ReferentielService } from '../../../core/services/referentiel.service';
import { ToastService } from '../../../core/services/toast.service';
import { messageDetaille, messageErreur } from '../../../core/utils/erreurs';
import { Badge } from '../../../core/utils/statuts';
import { BadgeStatutComponent } from '../../../shared/components/badge-statut/badge-statut';
import { ChargementComponent } from '../../../shared/components/chargement/chargement';
import { EtatErreurComponent } from '../../../shared/components/etat-erreur/etat-erreur';
import { EtatVideComponent } from '../../../shared/components/etat-vide/etat-vide';
import { PaginationComponent } from '../../../shared/components/pagination/pagination';
import { AnnuaireMedecinsService } from './annuaire-medecins.service';
import { CarteSpecialitesComponent } from './carte-specialites/carte-specialites';
import { FormulaireMedecinComponent } from './formulaire-medecin/formulaire-medecin';

type Etat = 'chargement' | 'pret' | 'erreur';

const TAILLE_PAGE = 10;

const DISPONIBLE: Badge = { libelle: 'Créneaux libres', genre: 'succes' };
const INDISPONIBLE: Badge = { libelle: 'Aucun créneau libre', genre: 'neutre' };

interface LigneMedecin {
  medecin: Medecin;
  nom: string;
  disponibilite: Badge;
}

/** Médecins (recherche multicritère, création, modification) et spécialités. */
@Component({
  selector: 'app-medecins',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    BadgeStatutComponent,
    PaginationComponent,
    ChargementComponent,
    EtatErreurComponent,
    EtatVideComponent,
    FormulaireMedecinComponent,
    CarteSpecialitesComponent,
  ],
  templateUrl: './medecins.html',
  styleUrl: './medecins.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MedecinsComponent {
  private readonly annuaire = inject(AnnuaireMedecinsService);
  private readonly medecinService = inject(MedecinService);
  private readonly referentiel = inject(ReferentielService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly specialites = this.referentiel.specialites;
  private readonly fb = inject(FormBuilder);
  protected readonly formulaire = this.fb.group({
    nom: this.fb.nonNullable.control(''),
    specialiteId: this.fb.control<number | null>(null),
    date: this.fb.nonNullable.control(''),
    disponible: this.fb.nonNullable.control(false),
  });

  private readonly filtres = signal<FiltresMedecin>({});
  protected readonly etat = signal<Etat>('chargement');
  protected readonly erreur = signal('');
  protected readonly meta = signal<MetaPage>({ size: TAILLE_PAGE, number: 0, totalElements: 0, totalPages: 0 });
  private readonly medecins = signal<readonly Medecin[]>([]);
  private readonly disponibles = signal<ReadonlySet<number>>(new Set());

  /** `null` : formulaire fermé ; `'nouveau'` : création ; sinon le médecin modifié. */
  protected readonly enEdition = signal<Medecin | 'nouveau' | null>(null);
  protected readonly medecinEdite = computed(() => {
    const e = this.enEdition();
    return e === 'nouveau' ? null : e;
  });
  protected readonly enregistrementEnCours = signal(false);
  protected readonly erreurFormulaire = signal<string | null>(null);

  protected readonly lignes = computed<LigneMedecin[]>(() => {
    const disponibles = this.disponibles();
    return this.medecins().map((medecin) => ({
      medecin,
      nom: `Dr ${medecin.prenom} ${medecin.nom}`,
      disponibilite: disponibles.has(medecin.id) ? DISPONIBLE : INDISPONIBLE,
    }));
  });

  constructor() {
    this.charger(0);
  }

  protected appliquerFiltres(): void {
    const v = this.formulaire.getRawValue();
    this.filtres.set({
      nom: v.nom,
      specialiteId: v.specialiteId,
      date: v.date || null,
      disponible: v.disponible || null,
    });
    this.charger(0);
  }

  protected reinitialiser(): void {
    this.formulaire.reset();
    this.appliquerFiltres();
  }

  protected charger(page: number = this.meta().number): void {
    this.etat.set('chargement');
    this.annuaire
      .charger(this.filtres(), { page, size: TAILLE_PAGE, sort: ['nom,asc', 'prenom,asc'] })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ page: resultat, disponibles }) => {
          this.medecins.set(resultat.content);
          this.disponibles.set(disponibles);
          this.meta.set(resultat.page);
          this.etat.set('pret');
        },
        error: (e: unknown) => {
          this.erreur.set(messageErreur(e));
          this.etat.set('erreur');
        },
      });
  }

  protected ouvrir(medecin: Medecin | 'nouveau'): void {
    this.erreurFormulaire.set(null);
    this.enEdition.set(medecin);
  }

  protected enregistrer(requete: MedecinRequete): void {
    const edite = this.medecinEdite();
    const envoi: Observable<Medecin> = edite
      ? this.medecinService.modifier(edite.id, requete)
      : this.medecinService.creer(requete);
    this.enregistrementEnCours.set(true);
    this.erreurFormulaire.set(null);
    envoi
      .pipe(
        finalize(() => this.enregistrementEnCours.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (medecin) => {
          this.referentiel.enregistrerMedecin(medecin);
          this.toast.succes(`Dr ${medecin.prenom} ${medecin.nom} ${edite ? 'modifié' : 'ajouté'}.`);
          this.enEdition.set(null);
          this.charger();
        },
        error: (e: unknown) => this.erreurFormulaire.set(messageDetaille(e)),
      });
  }
}
