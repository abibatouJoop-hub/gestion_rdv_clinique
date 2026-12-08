import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { Notification, TypeNotification } from '../../../core/models/notification.model';
import { MetaPage } from '../../../core/models/page.model';
import { HORLOGE } from '../../../core/services/horloge';
import { ReferentielService } from '../../../core/services/referentiel.service';
import { RendezVousService } from '../../../core/services/rendez-vous.service';
import { ToastService } from '../../../core/services/toast.service';
import { formaterAnciennete } from '../../../core/utils/dates';
import { messageErreur } from '../../../core/utils/erreurs';
import { badgeLecture, badgeNotification } from '../../../core/utils/statuts';
import { ChargementComponent } from '../../../shared/components/chargement/chargement';
import { EtatErreurComponent } from '../../../shared/components/etat-erreur/etat-erreur';
import { EtatVideComponent } from '../../../shared/components/etat-vide/etat-vide';
import { LigneNotification, ListeNotificationsComponent } from '../../../shared/components/liste-notifications/liste-notifications';
import { PaginationComponent } from '../../../shared/components/pagination/pagination';
import { FiltresJournal, JournalNotificationsService } from './journal-notifications.service';

type Etat = 'chargement' | 'pret' | 'erreur';

const TAILLE_PAGE = 20;

const TYPES: readonly TypeNotification[] = ['RDV_CONFIRME', 'RDV_RAPPEL', 'RDV_ANNULE'];

/** Journal des notifications envoyées aux patients et aux médecins, et envoi des rappels J-1. */
@Component({
  selector: 'app-notifications',
  imports: [
    ReactiveFormsModule,
    ListeNotificationsComponent,
    PaginationComponent,
    ChargementComponent,
    EtatErreurComponent,
    EtatVideComponent,
  ],
  templateUrl: './notifications.html',
  styleUrl: './notifications.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationsComponent {
  private readonly journal = inject(JournalNotificationsService);
  private readonly rendezVousService = inject(RendezVousService);
  private readonly referentiel = inject(ReferentielService);
  private readonly toast = inject(ToastService);
  private readonly horloge = inject(HORLOGE);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly patients = this.referentiel.patients;
  protected readonly types = TYPES.map((valeur) => ({ valeur, libelle: badgeNotification(valeur).libelle }));
  private readonly fb = inject(FormBuilder);
  protected readonly formulaire = this.fb.group({
    patientId: this.fb.control<number | null>(null),
    type: this.fb.control<TypeNotification | null>(null),
  });

  protected readonly filtres = signal<FiltresJournal>({});
  protected readonly etat = signal<Etat>('chargement');
  protected readonly erreur = signal('');
  protected readonly meta = signal<MetaPage>({ size: TAILLE_PAGE, number: 0, totalElements: 0, totalPages: 0 });
  private readonly notifications = signal<readonly Notification[]>([]);
  protected readonly rappelsEnCours = signal(false);

  protected readonly lignes = computed<LigneNotification[]>(() => {
    const maintenant = this.horloge();
    return this.notifications().map((n) => ({
      id: n.id,
      type: badgeNotification(n.type),
      message: n.message,
      destinataire: this.destinataire(n),
      anciennete: formaterAnciennete(n.creeLe, maintenant),
      lecture: badgeLecture(n.lue, n.patientId !== null ? 'le patient' : 'le médecin'),
      lue: n.lue,
    }));
  });

  constructor() {
    this.charger(0);
  }

  protected appliquerFiltres(): void {
    const v = this.formulaire.getRawValue();
    this.filtres.update((f) => ({ ...f, patientId: v.patientId, type: v.type }));
    this.charger(0);
  }

  protected filtrerLecture(nonLues: boolean): void {
    this.filtres.update((f) => ({ ...f, nonLues }));
    this.charger(0);
  }

  protected charger(page: number = this.meta().number): void {
    this.etat.set('chargement');
    this.journal
      .charger(this.filtres(), page, TAILLE_PAGE)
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

  protected envoyerRappels(): void {
    this.rappelsEnCours.set(true);
    this.rendezVousService
      .envoyerRappels()
      .pipe(
        finalize(() => this.rappelsEnCours.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ rappelsEnvoyes: n }) => {
          if (n === 0) {
            this.toast.info('Aucun rappel à envoyer : tous les rendez-vous de demain ont déjà le leur.');
          } else {
            this.toast.succes(`${n} rappel${n > 1 ? 's' : ''} envoyé${n > 1 ? 's' : ''}.`);
            this.charger(0);
          }
        },
        error: (e: unknown) => this.toast.erreur(messageErreur(e)),
      });
  }

  private destinataire(n: Notification): string {
    if (n.patientId !== null) {
      return `Patient : ${this.referentiel.nomPatient(n.patientId)}`;
    }
    return n.medecinId !== null ? `Médecin : ${this.referentiel.nomMedecin(n.medecinId)}` : '';
  }
}
