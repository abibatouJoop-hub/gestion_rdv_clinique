import { Injectable, inject } from '@angular/core';
import { Observable, switchMap, tap, map } from 'rxjs';
import { RendezVous } from '../models/rendez-vous.model';
import { PENALITE_ABSENCE } from '../utils/statuts';
import { ReferentielService } from './referentiel.service';
import { RendezVousService } from './rendez-vous.service';
import { ToastService } from './toast.service';

export type Pointage = 'present' | 'absent';

/**
 * Enregistre la présence ou l'absence d'un patient, annonce le résultat et met à jour
 * ses pénalités dans le référentiel. Les erreurs (409, 404) sont laissées à l'appelant.
 */
@Injectable({ providedIn: 'root' })
export class PointageService {
  private readonly rendezVous = inject(RendezVousService);
  private readonly referentiel = inject(ReferentielService);
  private readonly toast = inject(ToastService);

  pointer(rdv: RendezVous, pointage: Pointage): Observable<RendezVous> {
    const nom = this.referentiel.nomPatient(rdv.patientId);
    if (pointage === 'present') {
      return this.rendezVous
        .marquerPresent(rdv.id)
        .pipe(tap(() => this.toast.succes(`Présence enregistrée pour ${nom}.`)));
    }
    return this.rendezVous.marquerAbsent(rdv.id).pipe(
      switchMap((maj) => this.referentiel.rechargerPatient(rdv.patientId).pipe(map(() => maj))),
      tap(() => this.toast.succes(`Absence enregistrée pour ${nom} : +${PENALITE_ABSENCE} points de pénalité.`)),
    );
  }
}
