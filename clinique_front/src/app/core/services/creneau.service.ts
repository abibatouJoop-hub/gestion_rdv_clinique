import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Creneau, CreneauRequete, FiltresCreneau } from '../models/creneau.model';
import { Page, ParametresPage } from '../models/page.model';
import { construireParams } from '../utils/http-params';

@Injectable({ providedIn: 'root' })
export class CreneauService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBase}/creneaux`;

  lister(filtres: FiltresCreneau = {}, pagination: ParametresPage = {}): Observable<Page<Creneau>> {
    return this.http.get<Page<Creneau>>(this.url, {
      params: construireParams(
        { medecinId: filtres.medecinId, date: filtres.date, libre: filtres.libre },
        pagination,
      ),
    });
  }

  trouver(id: number): Observable<Creneau> {
    return this.http.get<Creneau>(`${this.url}/${id}`);
  }

  /** 409 si le créneau chevauche un créneau existant du médecin. */
  creer(requete: CreneauRequete): Observable<Creneau> {
    return this.http.post<Creneau>(this.url, requete);
  }

  /** 409 si le créneau est déjà réservé. */
  modifier(id: number, requete: CreneauRequete): Observable<Creneau> {
    return this.http.put<Creneau>(`${this.url}/${id}`, requete);
  }

  /** 409 si le créneau est déjà réservé. */
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
