import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Observable, filter, forkJoin, map } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ReferentielService } from '../../core/services/referentiel.service';
import { ToastService } from '../../core/services/toast.service';
import { messageErreur } from '../../core/utils/erreurs';
import { initiales, nomDepuisEmail } from '../../core/utils/identite';
import { LIBELLES_ROLES } from '../../core/utils/roles';
import { IconeComponent } from '../../shared/components/icone/icone';
import { menuPourRole } from './menu';

/** Coquille des pages connectées : barre latérale (menu par rôle, utilisateur) et zone de contenu. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconeComponent],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'menuOuvert.set(false)' },
})
export class ShellComponent {
  private readonly auth = inject(AuthService);
  private readonly referentiel = inject(ReferentielService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly contenu = viewChild.required<ElementRef<HTMLElement>>('contenu');

  /** Barre latérale dépliée (petits écrans seulement). */
  protected readonly menuOuvert = signal(false);

  protected readonly sections = computed(() => {
    const role = this.auth.role();
    return role === null ? [] : menuPourRole(role);
  });

  protected readonly nomAffiche = computed(() => {
    const utilisateur = this.auth.utilisateur();
    if (utilisateur === null) {
      return '';
    }
    const medecinId = utilisateur.medecinId;
    if (medecinId !== null && this.referentiel.medecin(medecinId)) {
      return this.referentiel.nomMedecin(medecinId);
    }
    return nomDepuisEmail(utilisateur.email);
  });

  protected readonly initiales = computed(() => initiales(this.nomAffiche()));
  protected readonly libelleRole = computed(() => {
    const role = this.auth.role();
    return role === null ? '' : LIBELLES_ROLES[role];
  });
  protected readonly email = computed(() => this.auth.utilisateur()?.email ?? '');

  constructor() {
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((e) => {
        this.menuOuvert.set(false);
        this.annoncerPage(e.urlAfterRedirects);
      });
    this.chargerReferentiel();
  }

  protected quitter(): void {
    this.auth.deconnexion();
    void this.router.navigateByUrl('/connexion');
  }

  private cheminPrecedent: string | null = null;

  /**
   * Après un changement de page (pas un simple changement de paramètres, qui ouvre une fiche
   * ou un formulaire), le focus va au contenu : un lecteur d'écran lit la nouvelle page.
   */
  private annoncerPage(url: string): void {
    const chemin = url.split(/[?#]/)[0] ?? url;
    const premiere = this.cheminPrecedent === null;
    const changement = chemin !== this.cheminPrecedent;
    this.cheminPrecedent = chemin;
    if (!premiere && changement) {
      afterNextRender(() => this.contenu().nativeElement.focus(), { injector: this.injector });
    }
  }

  /** Un médecin ne peut pas lister les patients : ils seront chargés un par un au besoin. */
  private chargerReferentiel(): void {
    const chargements: Observable<void>[] = [this.referentiel.chargerCatalogue()];
    if (this.auth.role() !== 'MEDECIN') {
      chargements.push(this.referentiel.chargerPatients().pipe(map(() => undefined)));
    }
    forkJoin(chargements)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: (e: unknown) => this.toast.erreur(`Données de référence indisponibles : ${messageErreur(e)}`),
      });
  }
}
