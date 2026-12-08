import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, tap } from 'rxjs';
import { Creneau } from '../models/creneau.model';
import { Medecin } from '../models/medecin.model';
import { Patient } from '../models/patient.model';
import { Specialite } from '../models/specialite.model';
import { CreneauService } from './creneau.service';
import { MedecinService } from './medecin.service';
import { PatientService } from './patient.service';
import { SpecialiteService } from './specialite.service';

const TAILLE_REFERENTIEL = 1000;

function comparerNoms(a: { nom: string; prenom: string }, b: { nom: string; prenom: string }): number {
  return a.nom.localeCompare(b.nom, 'fr') || a.prenom.localeCompare(b.prenom, 'fr');
}

function indexer<T extends { id: number }>(elements: readonly T[]): ReadonlyMap<number, T> {
  return new Map(elements.map((e) => [e.id, e]));
}

function ajouter<T extends { id: number }>(index: ReadonlyMap<number, T>, elements: readonly T[]): ReadonlyMap<number, T> {
  const copie = new Map(index);
  for (const e of elements) {
    copie.set(e.id, e);
  }
  return copie;
}

/**
 * Cache des données de référence (patients, médecins, spécialités, créneaux) :
 * les rendez-vous et la liste d'attente ne contiennent que des identifiants.
 */
@Injectable({ providedIn: 'root' })
export class ReferentielService {
  private readonly patientService = inject(PatientService);
  private readonly medecinService = inject(MedecinService);
  private readonly specialiteService = inject(SpecialiteService);
  private readonly creneauService = inject(CreneauService);

  private readonly patientsParId = signal<ReadonlyMap<number, Patient>>(new Map());
  private readonly medecinsParId = signal<ReadonlyMap<number, Medecin>>(new Map());
  private readonly creneauxParId = signal<ReadonlyMap<number, Creneau>>(new Map());
  private readonly _specialites = signal<readonly Specialite[]>([]);

  readonly patients = computed(() => [...this.patientsParId().values()].sort(comparerNoms));
  readonly medecins = computed(() => [...this.medecinsParId().values()].sort(comparerNoms));
  readonly specialites = this._specialites.asReadonly();

  /** Tous les patients (rôles ADMIN et SECRETAIRE : le rôle MEDECIN reçoit un 403). */
  chargerPatients(): Observable<readonly Patient[]> {
    return this.patientService
      .rechercher(null, { page: 0, size: TAILLE_REFERENTIEL, sort: 'nom,asc' })
      .pipe(
        map((page) => page.content),
        tap((patients) => this.patientsParId.set(indexer(patients))),
      );
  }

  /** Médecins et spécialités (lisibles par tous les rôles). */
  chargerCatalogue(): Observable<void> {
    return forkJoin({
      medecins: this.medecinService.rechercher({}, { page: 0, size: TAILLE_REFERENTIEL, sort: 'nom,asc' }),
      specialites: this.specialiteService.lister({ page: 0, size: TAILLE_REFERENTIEL, sort: 'nom,asc' }),
    }).pipe(
      tap(({ medecins, specialites }) => {
        this.medecinsParId.set(indexer(medecins.content));
        this._specialites.set(specialites.content);
      }),
      map(() => undefined),
    );
  }

  /** Charge un à un les patients absents du cache (cas du rôle MEDECIN). Un échec est ignoré. */
  assurerPatients(ids: readonly number[]): Observable<void> {
    const manquants = this.manquants(ids, this.patientsParId());
    return this.chargerUnParUn(manquants, (id) => this.patientService.trouver(id), (trouves) =>
      this.patientsParId.update((index) => ajouter(index, trouves)),
    );
  }

  /** Charge un à un les créneaux absents du cache (liste d'attente). Un échec est ignoré. */
  assurerCreneaux(ids: readonly number[]): Observable<void> {
    const manquants = this.manquants(ids, this.creneauxParId());
    return this.chargerUnParUn(manquants, (id) => this.creneauService.trouver(id), (trouves) =>
      this.creneauxParId.update((index) => ajouter(index, trouves)),
    );
  }

  /** Relit un patient (ses points de pénalité ont pu changer). Un échec est ignoré. */
  rechargerPatient(id: number): Observable<void> {
    return this.patientService.trouver(id).pipe(
      tap((patient) => this.enregistrerPatient(patient)),
      map(() => undefined),
      catchError(() => of(undefined)),
    );
  }

  enregistrerPatient(patient: Patient): void {
    this.patientsParId.update((index) => ajouter(index, [patient]));
  }

  enregistrerMedecin(medecin: Medecin): void {
    this.medecinsParId.update((index) => ajouter(index, [medecin]));
  }

  enregistrerCreneau(creneau: Creneau): void {
    this.creneauxParId.update((index) => ajouter(index, [creneau]));
  }

  enregistrerSpecialite(specialite: Specialite): void {
    this._specialites.update((liste) =>
      [...liste.filter((s) => s.id !== specialite.id), specialite].sort((a, b) =>
        a.nom.localeCompare(b.nom, 'fr'),
      ),
    );
  }

  oublierCreneau(id: number): void {
    this.creneauxParId.update((index) => {
      const copie = new Map(index);
      copie.delete(id);
      return copie;
    });
  }

  /** Vide le cache (à la déconnexion). */
  vider(): void {
    this.patientsParId.set(new Map());
    this.medecinsParId.set(new Map());
    this.creneauxParId.set(new Map());
    this._specialites.set([]);
  }

  patient(id: number): Patient | undefined {
    return this.patientsParId().get(id);
  }

  medecin(id: number): Medecin | undefined {
    return this.medecinsParId().get(id);
  }

  creneau(id: number): Creneau | undefined {
    return this.creneauxParId().get(id);
  }

  nomPatient(id: number): string {
    const p = this.patient(id);
    return p ? `${p.prenom} ${p.nom}` : `Patient n° ${id}`;
  }

  nomMedecin(id: number): string {
    const m = this.medecin(id);
    return m ? `Dr ${m.prenom} ${m.nom}` : `Médecin n° ${id}`;
  }

  specialiteDuMedecin(id: number): string {
    return this.medecin(id)?.specialiteNom ?? '';
  }

  private manquants(ids: readonly number[], index: ReadonlyMap<number, unknown>): number[] {
    return [...new Set(ids)].filter((id) => !index.has(id));
  }

  private chargerUnParUn<T>(
    ids: readonly number[],
    charger: (id: number) => Observable<T>,
    enregistrer: (trouves: T[]) => void,
  ): Observable<void> {
    if (ids.length === 0) {
      return of(undefined);
    }
    return forkJoin(ids.map((id) => charger(id).pipe(catchError(() => of(null))))).pipe(
      tap((resultats) => enregistrer(resultats.filter((r): r is T => r !== null))),
      map(() => undefined),
    );
  }
}
