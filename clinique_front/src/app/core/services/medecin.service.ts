import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FiltresMedecin, Medecin, MedecinRequete } from '../models/medecin.model';
import { Page, ParametresPage } from '../models/page.model';
import { construireParams } from '../utils/http-params';

@Injectable({ providedIn: 'root' })
export class MedecinService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBase}/medecins`;

  /** Recherche multicritère : nom, spécialité, jour et disponibilité se combinent. */
  rechercher(filtres: FiltresMedecin = {}, pagination: ParametresPage = {}): Observable<Page<Medecin>> {
    return this.http.get<Page<Medecin>>(this.url, {
      params: construireParams(
        {
          nom: filtres.nom,
          specialiteId: filtres.specialiteId,
          date: filtres.date,
          disponible: filtres.disponible,
        },
        pagination,
      ),
    });
  }

  trouver(id: number): Observable<Medecin> {
    return this.http.get<Medecin>(`${this.url}/${id}`);
  }

  creer(requete: MedecinRequete): Observable<Medecin> {
    return this.http.post<Medecin>(this.url, requete);
  }

  modifier(id: number, requete: MedecinRequete): Observable<Medecin> {
    return this.http.put<Medecin>(`${this.url}/${id}`, requete);
  }
}
