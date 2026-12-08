import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin, interval, map, switchMap } from 'rxjs';
import { RendezVous } from '../../../core/models/rendez-vous.model';
import { HORLOGE } from '../../../core/services/horloge';
import { NotificationService } from '../../../core/services/notification.service';
import { Pointage, PointageService } from '../../../core/services/pointage.service';
import { ReferentielService } from '../../../core/services/referentiel.service';
import { RendezVousService } from '../../../core/services/rendez-vous.service';
import { ToastService } from '../../../core/services/toast.service';
import {
  aujourdHuiIso,
  estAujourdHui,
  estAVenir,
  formaterHeure,
  formaterJourLong,
  formaterPlageHoraire,
  jourDe,
  majusculeInitiale,
  versDateIso,
} from '../../../core/utils/dates';
import { messageErreur } from '../../../core/utils/erreurs';
import { peutMarquerPresence } from '../../../core/utils/regles';
import { badgeRendezVous } from '../../../core/utils/statuts';
import { ChargementComponent } from '../../../shared/components/chargement/chargement';
import { EtatErreurComponent } from '../../../shared/components/etat-erreur/etat-erreur';
import { EtatVideComponent } from '../../../shared/components/etat-vide/etat-vide';
import { LigneRendezVous, ListeRendezVousComponent } from '../../../shared/components/liste-rendez-vous/liste-rendez-vous';

type Etat = 'chargement' | 'pret' | 'erreur';

interface GroupeJour {
  jour: string;
  lignes: LigneRendezVous[];
}

/** Agenda du médecin connecté : le back ne lui renvoie que ses propres rendez-vous. */
@Component({
  selector: 'app-agenda',
  imports: [RouterLink, ListeRendezVousComponent, ChargementComponent, EtatErreurComponent, EtatVideComponent],
  templateUrl: './agenda.html',
  styleUrl: './agenda.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AgendaComponent {
  private readonly rendezVousService = inject(RendezVousService);
  private readonly notifications = inject(NotificationService);
  private readonly pointage = inject(PointageService);
  private readonly referentiel = inject(ReferentielService);
  private readonly toast = inject(ToastService);
  private readonly horloge = inject(HORLOGE);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly etat = signal<Etat>('chargement');
  protected readonly erreur = signal('');
  protected readonly idEnCours = signal<number | null>(null);
  protected readonly nonLues = signal(0);
  protected readonly maintenant = signal(this.horloge());
  private readonly rendezVous = signal<readonly RendezVous[]>([]);

  protected readonly jour = computed(() => formaterJourLong(versDateIso(this.maintenant())));

  protected readonly aujourdHui = computed(() =>
    this.rendezVous()
      .filter((r) => estAujourdHui(r.debut, this.maintenant()))
      .map((r) => this.ligne(r)),
  );

  /** Rendez-vous des jours précédents restés confirmés : présence ou absence à saisir. */
  protected readonly aPointer = computed(() => {
    const aujourdHui = aujourdHuiIso(this.maintenant());
    return this.rendezVous()
      .filter((r) => r.statut === 'CONFIRME' && jourDe(r.debut) < aujourdHui)
      .map((r) => this.ligne(r));
  });

  protected readonly aVenir = computed<GroupeJour[]>(() => {
    const maintenant = this.maintenant();
    const aujourdHui = aujourdHuiIso(maintenant);
    const groupes = new Map<string, LigneRendezVous[]>();
    for (const rdv of this.rendezVous()) {
      if (rdv.statut !== 'CONFIRME' || !estAVenir(rdv.debut, maintenant) || jourDe(rdv.debut) === aujourdHui) {
        continue;
      }
      const jour = majusculeInitiale(formaterJourLong(rdv.debut));
      groupes.set(jour, [...(groupes.get(jour) ?? []), this.ligne(rdv)]);
    }
    return [...groupes].map(([jour, lignes]) => ({ jour, lignes }));
  });

  constructor() {
    this.charger();
    interval(60_000)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.maintenant.set(this.horloge()));
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.maintenant.set(this.horloge());
    forkJoin({
      rendezVous: this.rendezVousService
        .listerTous()
        .pipe(switchMap((rdvs) => this.referentiel.assurerPatients(rdvs.map((r) => r.patientId)).pipe(map(() => rdvs)))),
      nonLues: this.notifications.lister({ nonLues: true }, { page: 0, size: 1 }).pipe(map((p) => p.page.totalElements)),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ rendezVous, nonLues }) => {
          this.rendezVous.set(rendezVous);
          this.nonLues.set(nonLues);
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

  private ligne(rdv: RendezVous): LigneRendezVous {
    return {
      rdv,
      titre: `${formaterHeure(rdv.debut)} · ${this.referentiel.nomPatient(rdv.patientId)}`,
      sousTitre: `Consultation ${formaterPlageHoraire(rdv.debut, rdv.fin)}`,
      badge: badgeRendezVous(rdv.statut),
      pointable: peutMarquerPresence(rdv, this.maintenant()),
    };
  }
}
