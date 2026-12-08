import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { RendezVousService } from '../../../core/services/rendez-vous.service';

/**
 * Retrouve le patient qui occupe un créneau réservé. Le back ne filtre pas les rendez-vous
 * par créneau : on parcourt la liste (voir « Améliorations backend proposées »).
 */
@Injectable({ providedIn: 'root' })
export class ReservationCreneauService {
  private readonly rendezVous = inject(RendezVousService);

  /** Identifiant du patient, ou `null` si aucun rendez-vous actif n'occupe ce créneau. */
  patientDuCreneau(creneauId: number): Observable<number | null> {
    return this.rendezVous.listerTous().pipe(
      map((liste) => liste.find((r) => r.creneauId === creneauId && r.statut !== 'ANNULE')?.patientId ?? null),
    );
  }
}
