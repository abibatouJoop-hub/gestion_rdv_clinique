import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FiltresNotification, Notification } from '../models/notification.model';
import { Page, ParametresPage } from '../models/page.model';
import { construireParams } from '../utils/http-params';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBase}/notifications`;

  /** Les plus récentes d'abord. Un médecin ne reçoit que les siennes, quel que soit le filtre. */
  lister(filtres: FiltresNotification = {}, pagination: ParametresPage = {}): Observable<Page<Notification>> {
    return this.http.get<Page<Notification>>(this.url, {
      params: construireParams(
        {
          patientId: filtres.patientId,
          medecinId: filtres.medecinId,
          nonLues: filtres.nonLues || null,
        },
        { sort: 'creeLe,desc', ...pagination },
      ),
    });
  }

  marquerLue(id: number): Observable<Notification> {
    return this.http.patch<Notification>(`${this.url}/${id}/lue`, null);
  }
}
