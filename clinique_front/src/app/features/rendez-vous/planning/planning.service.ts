import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Page } from '../../../core/models/page.model';
import { RendezVous } from '../../../core/models/rendez-vous.model';
import { ReferentielService } from '../../../core/services/referentiel.service';
import { RendezVousService } from '../../../core/services/rendez-vous.service';
import { FiltresPlanning, filtrerRendezVous, necessiteFiltrageLocal, paginer } from './filtres-planning';

const TRI = 'debut,asc';

/**
 * Page du planning : pagination serveur quand seul le statut est filtré,
 * sinon chargement complet puis filtrage et pagination côté client.
 */
@Injectable({ providedIn: 'root' })
export class PlanningService {
  private readonly rendezVous = inject(RendezVousService);
  private readonly referentiel = inject(ReferentielService);

  charger(filtres: FiltresPlanning, numero: number, taille: number): Observable<Page<RendezVous>> {
    if (!necessiteFiltrageLocal(filtres)) {
      return this.rendezVous.lister({ statut: filtres.statut }, { page: numero, size: taille, sort: TRI });
    }
    return this.rendezVous.listerTous({ statut: filtres.statut }).pipe(
      map((tous) =>
        filtrerRendezVous(tous, filtres, (id) => this.referentiel.nomPatient(id)).sort((a, b) =>
          a.debut.localeCompare(b.debut),
        ),
      ),
      map((filtres) => paginer(filtres, numero, taille)),
    );
  }
}
