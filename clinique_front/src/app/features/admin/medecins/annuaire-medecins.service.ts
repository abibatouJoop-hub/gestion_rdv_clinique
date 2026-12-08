import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of } from 'rxjs';
import { FiltresMedecin, Medecin } from '../../../core/models/medecin.model';
import { Page, ParametresPage } from '../../../core/models/page.model';
import { MedecinService } from '../../../core/services/medecin.service';

const TAILLE_DISPONIBLES = 1000;

export interface PageAnnuaire {
  page: Page<Medecin>;
  /** Médecins ayant au moins un créneau libre à venir (ou ce jour-là si une date est choisie). */
  disponibles: ReadonlySet<number>;
}

/**
 * Annuaire des médecins avec leur disponibilité. Le back sait déjà dire qui a un créneau libre
 * à venir (`disponible=true`) : une seule requête de plus suffit, au lieu d'une par médecin.
 */
@Injectable({ providedIn: 'root' })
export class AnnuaireMedecinsService {
  private readonly medecinService = inject(MedecinService);

  charger(filtres: FiltresMedecin, pagination: ParametresPage): Observable<PageAnnuaire> {
    const page$ = this.medecinService.rechercher(filtres, pagination);
    const disponibles$: Observable<ReadonlySet<number>> = filtres.disponible
      ? of(new Set<number>())
      : this.medecinService
          .rechercher({ ...filtres, disponible: true }, { page: 0, size: TAILLE_DISPONIBLES })
          .pipe(map((resultat) => new Set(resultat.content.map((m) => m.id))));
    return forkJoin({ page: page$, disponibles: disponibles$ }).pipe(
      map(({ page, disponibles }) => ({
        page,
        // Filtre « disponibles » actif : toutes les lignes le sont par construction.
        disponibles: filtres.disponible ? new Set(page.content.map((m) => m.id)) : disponibles,
      })),
    );
  }
}
