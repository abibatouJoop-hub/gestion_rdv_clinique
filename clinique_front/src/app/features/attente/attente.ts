import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize, map, switchMap } from 'rxjs';
import { Attente } from '../../core/models/attente.model';
import { ReferentielService } from '../../core/services/referentiel.service';
import { RendezVousService } from '../../core/services/rendez-vous.service';
import { ToastService } from '../../core/services/toast.service';
import { formaterJourHeure, majusculeInitiale } from '../../core/utils/dates';
import { messageErreur } from '../../core/utils/erreurs';
import { ChargementComponent } from '../../shared/components/chargement/chargement';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog';
import { EtatErreurComponent } from '../../shared/components/etat-erreur/etat-erreur';
import { EtatVideComponent } from '../../shared/components/etat-vide/etat-vide';

type Etat = 'chargement' | 'pret' | 'erreur';

interface LigneAttente {
  attente: Attente;
  patient: string;
  creneau: string;
  medecin: string;
  /** Clé de tri : début du créneau. */
  debut: string;
}

@Component({
  selector: 'app-attente',
  imports: [RouterLink, ChargementComponent, ConfirmDialogComponent, EtatErreurComponent, EtatVideComponent],
  templateUrl: './attente.html',
  styleUrl: './attente.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttenteComponent {
  private readonly rendezVous = inject(RendezVousService);
  private readonly referentiel = inject(ReferentielService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly etat = signal<Etat>('chargement');
  protected readonly erreur = signal('');
  private readonly attentes = signal<readonly Attente[]>([]);
  protected readonly aRetirer = signal<LigneAttente | null>(null);
  protected readonly retraitEnCours = signal(false);

  /** Triées par créneau puis par position dans la file. */
  protected readonly lignes = computed<LigneAttente[]>(() =>
    this.attentes()
      .map((attente) => {
        const creneau = this.referentiel.creneau(attente.creneauId);
        return {
          attente,
          patient: this.referentiel.nomPatient(attente.patientId),
          creneau: creneau ? majusculeInitiale(formaterJourHeure(creneau.debut)) : `Créneau n° ${attente.creneauId}`,
          medecin: creneau ? this.referentiel.nomMedecin(creneau.medecinId) : '',
          debut: creneau?.debut ?? '',
        };
      })
      .sort((a, b) => a.debut.localeCompare(b.debut) || a.attente.position - b.attente.position),
  );

  protected readonly messageRetrait = computed(() => {
    const ligne = this.aRetirer();
    return ligne === null
      ? ''
      : `${ligne.patient} ne sera plus en attente du créneau du ${ligne.creneau}. Les patients suivants avancent d’une place.`;
  });

  constructor() {
    this.charger();
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.rendezVous
      .listerAttente()
      .pipe(
        switchMap((attentes) =>
          this.referentiel.assurerCreneaux(attentes.map((a) => a.creneauId)).pipe(map(() => attentes)),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (attentes) => {
          this.attentes.set(attentes);
          this.etat.set('pret');
        },
        error: (e: unknown) => {
          this.erreur.set(messageErreur(e));
          this.etat.set('erreur');
        },
      });
  }

  protected confirmerRetrait(): void {
    const ligne = this.aRetirer();
    if (ligne === null) {
      return;
    }
    this.retraitEnCours.set(true);
    this.rendezVous
      .retirerAttente(ligne.attente.id)
      .pipe(
        finalize(() => {
          this.retraitEnCours.set(false);
          this.aRetirer.set(null);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toast.succes(`${ligne.patient} a été retiré de la liste d’attente.`);
          this.charger();
        },
        error: (e: unknown) => this.toast.erreur(messageErreur(e)),
      });
  }
}
