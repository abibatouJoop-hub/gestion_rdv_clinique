import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, finalize } from 'rxjs';
import { MetaPage } from '../../../core/models/page.model';
import { Utilisateur, UtilisateurRequete } from '../../../core/models/utilisateur.model';
import { AuthService } from '../../../core/services/auth.service';
import { ReferentielService } from '../../../core/services/referentiel.service';
import { ToastService } from '../../../core/services/toast.service';
import { UtilisateurService } from '../../../core/services/utilisateur.service';
import { messageDetaille, messageErreur } from '../../../core/utils/erreurs';
import { LIBELLES_ROLES } from '../../../core/utils/roles';
import { Badge, badgeCompte } from '../../../core/utils/statuts';
import { BadgeStatutComponent } from '../../../shared/components/badge-statut/badge-statut';
import { ChargementComponent } from '../../../shared/components/chargement/chargement';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { EtatErreurComponent } from '../../../shared/components/etat-erreur/etat-erreur';
import { EtatVideComponent } from '../../../shared/components/etat-vide/etat-vide';
import { PaginationComponent } from '../../../shared/components/pagination/pagination';
import { FormulaireCompteComponent } from './formulaire-compte/formulaire-compte';

type Etat = 'chargement' | 'pret' | 'erreur';

const TAILLE_PAGE = 10;

interface LigneCompte {
  compte: Utilisateur;
  role: string;
  medecin: string;
  etat: Badge;
  /** Le compte connecté : le back refuse qu'on le désactive, on ne le propose donc pas. */
  estMoi: boolean;
}

/** Comptes du personnel (rôle ADMIN) : création, désactivation et réactivation. */
@Component({
  selector: 'app-comptes',
  imports: [
    BadgeStatutComponent,
    PaginationComponent,
    ConfirmDialogComponent,
    ChargementComponent,
    EtatErreurComponent,
    EtatVideComponent,
    FormulaireCompteComponent,
  ],
  templateUrl: './comptes.html',
  styleUrl: './comptes.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComptesComponent {
  private readonly service = inject(UtilisateurService);
  private readonly referentiel = inject(ReferentielService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly medecins = this.referentiel.medecins;
  protected readonly etat = signal<Etat>('chargement');
  protected readonly erreur = signal('');
  protected readonly meta = signal<MetaPage>({ size: TAILLE_PAGE, number: 0, totalElements: 0, totalPages: 0 });
  private readonly comptes = signal<readonly Utilisateur[]>([]);

  protected readonly formulaireOuvert = signal(false);
  protected readonly creationEnCours = signal(false);
  protected readonly erreurFormulaire = signal<string | null>(null);
  protected readonly aDesactiver = signal<Utilisateur | null>(null);
  protected readonly idEnCours = signal<number | null>(null);

  protected readonly lignes = computed<LigneCompte[]>(() => {
    const moi = this.auth.utilisateur()?.id;
    return this.comptes().map((compte) => ({
      compte,
      role: LIBELLES_ROLES[compte.role],
      medecin: compte.medecinId !== null ? this.referentiel.nomMedecin(compte.medecinId) : '—',
      etat: badgeCompte(compte.actif),
      estMoi: compte.id === moi,
    }));
  });

  protected readonly messageDesactivation = computed(() => {
    const c = this.aDesactiver();
    return c ? `${c.email} ne pourra plus se connecter. Vous pourrez réactiver le compte à tout moment.` : '';
  });

  constructor() {
    this.charger(0);
  }

  protected charger(page: number = this.meta().number): void {
    this.etat.set('chargement');
    this.service
      .lister({ page, size: TAILLE_PAGE, sort: 'email,asc' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (resultat) => {
          this.comptes.set(resultat.content);
          this.meta.set(resultat.page);
          this.etat.set('pret');
        },
        error: (e: unknown) => {
          this.erreur.set(messageErreur(e));
          this.etat.set('erreur');
        },
      });
  }

  protected ouvrirCreation(): void {
    this.erreurFormulaire.set(null);
    this.formulaireOuvert.set(true);
  }

  protected creer(requete: UtilisateurRequete): void {
    this.creationEnCours.set(true);
    this.erreurFormulaire.set(null);
    this.service
      .creer(requete)
      .pipe(
        finalize(() => this.creationEnCours.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (compte) => {
          this.toast.succes(`Compte ${compte.email} créé.`);
          this.formulaireOuvert.set(false);
          this.charger();
        },
        error: (e: unknown) => this.erreurFormulaire.set(messageDetaille(e)),
      });
  }

  protected reactiver(compte: Utilisateur): void {
    this.changerEtat(compte, this.service.activer(compte.id), 'réactivé');
  }

  protected confirmerDesactivation(): void {
    const compte = this.aDesactiver();
    if (compte) {
      this.changerEtat(compte, this.service.desactiver(compte.id), 'désactivé');
    }
  }

  private changerEtat(compte: Utilisateur, envoi: Observable<Utilisateur>, action: string): void {
    this.idEnCours.set(compte.id);
    envoi
      .pipe(
        finalize(() => {
          this.idEnCours.set(null);
          this.aDesactiver.set(null);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (modifie) => {
          this.comptes.update((liste) => liste.map((c) => (c.id === modifie.id ? modifie : c)));
          this.toast.succes(`Compte ${modifie.email} ${action}.`);
        },
        error: (e: unknown) => this.toast.erreur(messageErreur(e)),
      });
  }
}
