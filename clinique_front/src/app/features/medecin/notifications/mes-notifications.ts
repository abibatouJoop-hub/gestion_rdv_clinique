import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MetaPage } from '../../../core/models/page.model';
import { Notification } from '../../../core/models/notification.model';
import { HORLOGE } from '../../../core/services/horloge';
import { NotificationService } from '../../../core/services/notification.service';
import { ToastService } from '../../../core/services/toast.service';
import { formaterAnciennete } from '../../../core/utils/dates';
import { messageErreur } from '../../../core/utils/erreurs';
import { badgeLecture, badgeNotification } from '../../../core/utils/statuts';
import { ChargementComponent } from '../../../shared/components/chargement/chargement';
import { EtatErreurComponent } from '../../../shared/components/etat-erreur/etat-erreur';
import { EtatVideComponent } from '../../../shared/components/etat-vide/etat-vide';
import { LigneNotification, ListeNotificationsComponent } from '../../../shared/components/liste-notifications/liste-notifications';
import { PaginationComponent } from '../../../shared/components/pagination/pagination';

type Etat = 'chargement' | 'pret' | 'erreur';

const TAILLE_PAGE = 20;

/** Notifications du médecin connecté (le back ignore tout autre destinataire). */
@Component({
  selector: 'app-mes-notifications',
  imports: [ListeNotificationsComponent, PaginationComponent, ChargementComponent, EtatErreurComponent, EtatVideComponent],
  templateUrl: './mes-notifications.html',
  styleUrl: './mes-notifications.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MesNotificationsComponent {
  private readonly service = inject(NotificationService);
  private readonly toast = inject(ToastService);
  private readonly horloge = inject(HORLOGE);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly etat = signal<Etat>('chargement');
  protected readonly erreur = signal('');
  protected readonly nonLuesSeulement = signal(false);
  protected readonly meta = signal<MetaPage>({ size: TAILLE_PAGE, number: 0, totalElements: 0, totalPages: 0 });
  private readonly notifications = signal<readonly Notification[]>([]);

  protected readonly lignes = computed<LigneNotification[]>(() => {
    const maintenant = this.horloge();
    return this.notifications().map((n) => ({
      id: n.id,
      type: badgeNotification(n.type),
      message: n.message,
      anciennete: formaterAnciennete(n.creeLe, maintenant),
      lecture: badgeLecture(n.lue, 'vous'),
      lue: n.lue,
    }));
  });

  constructor() {
    this.charger(0);
  }

  protected filtrer(nonLues: boolean): void {
    this.nonLuesSeulement.set(nonLues);
    this.charger(0);
  }

  protected charger(page: number = this.meta().number): void {
    this.etat.set('chargement');
    this.service
      .lister({ nonLues: this.nonLuesSeulement() }, { page, size: TAILLE_PAGE })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (resultat) => {
          this.notifications.set(resultat.content);
          this.meta.set(resultat.page);
          this.etat.set('pret');
        },
        error: (e: unknown) => {
          this.erreur.set(messageErreur(e));
          this.etat.set('erreur');
        },
      });
  }

  protected marquerLue(id: number): void {
    this.service
      .marquerLue(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (maj) => this.notifications.update((liste) => liste.map((n) => (n.id === maj.id ? maj : n))),
        error: (e: unknown) => this.toast.erreur(messageErreur(e)),
      });
  }
}
