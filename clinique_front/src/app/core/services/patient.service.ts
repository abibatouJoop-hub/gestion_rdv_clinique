import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Page, ParametresPage } from '../models/page.model';
import { Patient, PatientRequete } from '../models/patient.model';
import { construireParams } from '../utils/http-params';

@Injectable({ providedIn: 'root' })
export class PatientService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBase}/patients`;

  /** Recherche sur le nom, le prénom ou l'e-mail. */
  rechercher(recherche: string | null, pagination: ParametresPage = {}): Observable<Page<Patient>> {
    return this.http.get<Page<Patient>>(this.url, {
      params: construireParams({ recherche }, pagination),
    });
  }

  trouver(id: number): Observable<Patient> {
    return this.http.get<Patient>(`${this.url}/${id}`);
  }

  creer(requete: PatientRequete): Observable<Patient> {
    return this.http.post<Patient>(this.url, requete);
  }

  modifier(id: number, requete: PatientRequete): Observable<Patient> {
    return this.http.put<Patient>(`${this.url}/${id}`, requete);
  }
}
