import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Attente } from '../models/attente.model';
import { Page, ParametresPage } from '../models/page.model';
import {
  FiltresRendezVous,
  RendezVous,
  RendezVousRequete,
  ResultatRappels,
} from '../models/rendez-vous.model';
import { construireParams } from '../utils/http-params';

/** Taille utilisée quand on doit filtrer côté client (médecin, date) : le back ne le permet pas. */
export const TAILLE_CHARGEMENT_COMPLET = 1000;

@Injectable({ providedIn: 'root' })
export class RendezVousService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBase}/rendez-vous`;

  /** Pour un médecin connecté, le back ne renvoie que ses propres rendez-vous. */
  lister(filtres: FiltresRendezVous = {}, pagination: ParametresPage = {}): Observable<Page<RendezVous>> {
    return this.http.get<Page<RendezVous>>(this.url, {
      params: construireParams({ patientId: filtres.patientId, statut: filtres.statut }, pagination),
    });
  }

  /**
   * Charge d'un coup, pour un filtrage local, les 1000 rendez-vous les plus récents
   * (les plus lointains dans le futur compris), rendus du plus ancien au plus récent.
   * Le tri décroissant côté back garantit qu'au-delà de 1000, c'est l'historique ancien
   * qui est écarté, jamais les rendez-vous du jour ou à venir.
   */
  listerTous(filtres: FiltresRendezVous = {}): Observable<RendezVous[]> {
    return this.lister(filtres, {
      page: 0,
      size: TAILLE_CHARGEMENT_COMPLET,
      sort: 'debut,desc',
    }).pipe(map((page) => [...page.content].sort((a, b) => a.debut.localeCompare(b.debut))));
  }

  trouver(id: number): Observable<RendezVous> {
    return this.http.get<RendezVous>(`${this.url}/${id}`);
  }

  /** 409 : créneau pris, patient bloqué, quota atteint ou horaire en conflit. */
  prendre(requete: RendezVousRequete): Observable<RendezVous> {
    return this.http.post<RendezVous>(this.url, requete);
  }

  annuler(id: number): Observable<RendezVous> {
    return this.http.post<RendezVous>(`${this.url}/${id}/annulation`, null);
  }

  /** Seulement après l'heure du rendez-vous (sinon 409). */
  marquerAbsent(id: number): Observable<RendezVous> {
    return this.http.post<RendezVous>(`${this.url}/${id}/absence`, null);
  }

  /** Seulement après l'heure du rendez-vous (sinon 409). */
  marquerPresent(id: number): Observable<RendezVous> {
    return this.http.post<RendezVous>(`${this.url}/${id}/presence`, null);
  }

  listerAttente(): Observable<Attente[]> {
    return this.http.get<Attente[]>(`${this.url}/attente`);
  }

  inscrireAttente(requete: RendezVousRequete): Observable<Attente> {
    return this.http.post<Attente>(`${this.url}/attente`, requete);
  }

  retirerAttente(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/attente/${id}`);
  }

  envoyerRappels(): Observable<ResultatRappels> {
    return this.http.post<ResultatRappels>(`${this.url}/rappels`, null);
  }
}
