import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of } from 'rxjs';
import { Attente } from '../../../core/models/attente.model';
import { Notification } from '../../../core/models/notification.model';
import { RendezVous } from '../../../core/models/rendez-vous.model';
import { CreneauService } from '../../../core/services/creneau.service';
import { NotificationService } from '../../../core/services/notification.service';
import { RendezVousService } from '../../../core/services/rendez-vous.service';
import { aujourdHuiIso, estAVenir, joursDeLaSemaine } from '../../../core/utils/dates';

export interface DonneesTableauDeBord {
  rendezVous: RendezVous[];
  attentes: Attente[];
  creneauxLibresSemaine: number;
  notifications: Notification[];
}

/** Au-delà, un jour de consultation n'a pas de sens : la page suffit à compter les créneaux. */
const CRENEAUX_PAR_JOUR_MAX = 200;
const NOTIFICATIONS_RECENTES = 100;

/** Rassemble en un appel les données du tableau de bord. */
@Injectable({ providedIn: 'root' })
export class TableauDeBordService {
  private readonly rendezVous = inject(RendezVousService);
  private readonly creneaux = inject(CreneauService);
  private readonly notifications = inject(NotificationService);

  charger(maintenant: Date): Observable<DonneesTableauDeBord> {
    return forkJoin({
      rendezVous: this.rendezVous.listerTous(),
      attentes: this.rendezVous.listerAttente(),
      creneauxLibresSemaine: this.compterCreneauxLibres(maintenant),
      notifications: this.notifications
        .lister({}, { page: 0, size: NOTIFICATIONS_RECENTES })
        .pipe(map((page) => page.content)),
    });
  }

  /** Créneaux libres et encore à venir, d'aujourd'hui à dimanche (le back filtre par jour). */
  private compterCreneauxLibres(maintenant: Date): Observable<number> {
    const aujourdHui = aujourdHuiIso(maintenant);
    const jours = joursDeLaSemaine(maintenant).filter((jour) => jour >= aujourdHui);
    if (jours.length === 0) {
      return of(0);
    }
    return forkJoin(
      jours.map((date) =>
        this.creneaux
          .lister({ date, libre: true }, { page: 0, size: CRENEAUX_PAR_JOUR_MAX })
          .pipe(map((page) => page.content.filter((c) => estAVenir(c.debut, maintenant)).length)),
      ),
    ).pipe(map((nombres) => nombres.reduce((total, n) => total + n, 0)));
  }
}
