import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Page, ParametresPage } from '../models/page.model';
import { Utilisateur, UtilisateurRequete } from '../models/utilisateur.model';
import { construireParams } from '../utils/http-params';

/** Comptes du personnel : réservé au rôle ADMIN. */
@Injectable({ providedIn: 'root' })
export class UtilisateurService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBase}/utilisateurs`;

  lister(pagination: ParametresPage = {}): Observable<Page<Utilisateur>> {
    return this.http.get<Page<Utilisateur>>(this.url, { params: construireParams({}, pagination) });
  }

  creer(requete: UtilisateurRequete): Observable<Utilisateur> {
    return this.http.post<Utilisateur>(this.url, requete);
  }

  activer(id: number): Observable<Utilisateur> {
    return this.http.patch<Utilisateur>(`${this.url}/${id}/activation`, null);
  }

  /** 409 si l'administrateur tente de désactiver son propre compte. */
  desactiver(id: number): Observable<Utilisateur> {
    return this.http.patch<Utilisateur>(`${this.url}/${id}/desactivation`, null);
  }
}
