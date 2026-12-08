import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize, interval } from 'rxjs';
import { RendezVous } from '../../../core/models/rendez-vous.model';
import { HORLOGE } from '../../../core/services/horloge';
import { Pointage, PointageService } from '../../../core/services/pointage.service';
import { ReferentielService } from '../../../core/services/referentiel.service';
import { ToastService } from '../../../core/services/toast.service';
import { formaterHeure, formaterJourLong, versDateIso } from '../../../core/utils/dates';
import { messageErreur } from '../../../core/utils/erreurs';
import { peutMarquerPresence } from '../../../core/utils/regles';
import { badgeRendezVous } from '../../../core/utils/statuts';
import { ChargementComponent } from '../../../shared/components/chargement/chargement';
import { EtatErreurComponent } from '../../../shared/components/etat-erreur/etat-erreur';
import { EtatVideComponent } from '../../../shared/components/etat-vide/etat-vide';
import { LigneRendezVous, ListeRendezVousComponent } from '../../../shared/components/liste-rendez-vous/liste-rendez-vous';
import { ATraiterComponent, ElementATraiter } from '../composants/a-traiter/a-traiter';
import { CarteIndicateurComponent } from '../composants/carte-indicateur/carte-indicateur';
import {
  nombrePatientsEnAttente,
  nombreRappelsDuJour,
  nombreRendezVousDuJour,
  patientsBloques,
  rendezVousAPointer,
  rendezVousDuJour,
} from '../indicateurs';
import { DonneesTableauDeBord, TableauDeBordService } from './tableau-de-bord.service';

type Etat = 'chargement' | 'pret' | 'erreur';

const RAFRAICHISSEMENT_HEURE_MS = 60_000;

function pluriel(n: number, singulier: string, pluriel: string): string {
  return `${n} ${n > 1 ? pluriel : singulier}`;
}

@Component({
  selector: 'app-tableau-de-bord',
  imports: [
    RouterLink,
    CarteIndicateurComponent,
    ATraiterComponent,
    ListeRendezVousComponent,
    ChargementComponent,
    EtatErreurComponent,
    EtatVideComponent,
  ],
  templateUrl: './tableau-de-bord.html',
  styleUrl: './tableau-de-bord.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  private readonly service = inject(TableauDeBordService);
  private readonly pointage = inject(PointageService);
  private readonly referentiel = inject(ReferentielService);
  private readonly toast = inject(ToastService);
  private readonly horloge = inject(HORLOGE);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly etat = signal<Etat>('chargement');
  protected readonly erreur = signal('');
  protected readonly idEnCours = signal<number | null>(null);
  /** Rafraîchie chaque minute : les boutons de pointage apparaissent à l'heure du rendez-vous. */
  protected readonly maintenant = signal(this.horloge());
  private readonly donnees = signal<DonneesTableauDeBord | null>(null);

  protected readonly jour = computed(() => formaterJourLong(versDateIso(this.maintenant())));

  protected readonly indicateurs = computed(() => {
    const d = this.donnees();
    return {
      rendezVousDuJour: d ? nombreRendezVousDuJour(d.rendezVous, this.maintenant()) : null,
      creneauxLibres: d?.creneauxLibresSemaine ?? null,
      enAttente: d ? nombrePatientsEnAttente(d.attentes) : null,
      bloques: patientsBloques(this.referentiel.patients()).length,
    };
  });

  protected readonly lignesDuJour = computed<LigneRendezVous[]>(() => {
    const d = this.donnees();
    const maintenant = this.maintenant();
    return d === null
      ? []
      : rendezVousDuJour(d.rendezVous, maintenant).map((rdv) => ({
          rdv,
          titre: `${formaterHeure(rdv.debut)} · ${this.referentiel.nomPatient(rdv.patientId)}`,
          sousTitre: this.referentiel.nomMedecin(rdv.medecinId),
          badge: badgeRendezVous(rdv.statut),
          pointable: peutMarquerPresence(rdv, maintenant),
        }));
  });

  protected readonly aTraiter = computed<ElementATraiter[]>(() => {
    const d = this.donnees();
    if (d === null) {
      return [];
    }
    const maintenant = this.maintenant();
    const elements: ElementATraiter[] = [];
    const rappels = nombreRappelsDuJour(d.notifications, maintenant);
    if (rappels > 0) {
      elements.push({
        texte: `${pluriel(rappels, 'rappel J-1 envoyé', 'rappels J-1 envoyés')} aujourd’hui`,
        lien: '/admin/notifications',
      });
    }
    const aPointer = rendezVousAPointer(d.rendezVous, maintenant).length;
    if (aPointer > 0) {
      elements.push({
        texte: `${pluriel(aPointer, 'rendez-vous passé', 'rendez-vous passés')} à pointer (présent ou absent)`,
        lien: '/rendez-vous',
      });
    }
    for (const patient of patientsBloques(this.referentiel.patients())) {
      elements.push({
        texte: `Patient bloqué : ${patient.prenom} ${patient.nom} (${patient.pointsPenalite} pts)`,
        lien: '/patients',
      });
    }
    return elements;
  });

  constructor() {
    this.charger();
    interval(RAFRAICHISSEMENT_HEURE_MS)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.maintenant.set(this.horloge()));
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.maintenant.set(this.horloge());
    this.service
      .charger(this.maintenant())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (donnees) => {
          this.donnees.set(donnees);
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
        next: (maj) =>
          this.donnees.update((d) =>
            d === null ? d : { ...d, rendezVous: d.rendezVous.map((r) => (r.id === maj.id ? maj : r)) },
          ),
        error: (e: unknown) => this.toast.erreur(messageErreur(e)),
      });
  }
}
