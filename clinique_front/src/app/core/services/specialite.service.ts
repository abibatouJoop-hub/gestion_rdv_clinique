import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Page, ParametresPage } from '../models/page.model';
import { Specialite, SpecialiteRequete } from '../models/specialite.model';
import { construireParams } from '../utils/http-params';

@Injectable({ providedIn: 'root' })
export class SpecialiteService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBase}/specialites`;

  lister(pagination: ParametresPage = {}): Observable<Page<Specialite>> {
    return this.http.get<Page<Specialite>>(this.url, { params: construireParams({}, pagination) });
  }

  creer(requete: SpecialiteRequete): Observable<Specialite> {
    return this.http.post<Specialite>(this.url, requete);
  }
}
