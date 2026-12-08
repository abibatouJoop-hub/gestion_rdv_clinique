import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { FiltresNotification, Notification, TypeNotification } from '../../../core/models/notification.model';
import { Page } from '../../../core/models/page.model';
import { NotificationService } from '../../../core/services/notification.service';

const TAILLE_CHARGEMENT_COMPLET = 1000;

export interface FiltresJournal extends FiltresNotification {
  type?: TypeNotification | null;
}

/**
 * Journal des notifications. Le back ne filtre pas par type : avec ce critère,
 * on charge tout (les plus récentes d'abord), on filtre puis on découpe la page ici.
 */
@Injectable({ providedIn: 'root' })
export class JournalNotificationsService {
  private readonly service = inject(NotificationService);

  charger(filtres: FiltresJournal, page: number, taille: number): Observable<Page<Notification>> {
    const { type, ...criteres } = filtres;
    if (!type) {
      return this.service.lister(criteres, { page, size: taille });
    }
    return this.service.lister(criteres, { page: 0, size: TAILLE_CHARGEMENT_COMPLET }).pipe(
      map((resultat) => {
        const retenues = resultat.content.filter((n) => n.type === type);
        const totalPages = Math.ceil(retenues.length / taille);
        const numero = Math.min(page, Math.max(totalPages - 1, 0));
        return {
          content: retenues.slice(numero * taille, (numero + 1) * taille),
          page: { size: taille, number: numero, totalElements: retenues.length, totalPages },
        };
      }),
    );
  }
}
