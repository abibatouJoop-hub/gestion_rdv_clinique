import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, switchMap, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ConnexionReponse, ConnexionRequete } from '../models/auth.model';
import { Role, UtilisateurConnecte } from '../models/utilisateur.model';
import { ReferentielService } from './referentiel.service';

const CLE_STOCKAGE = 'teranga-rdv.session';
const ROLES: readonly Role[] = ['ADMIN', 'SECRETAIRE', 'MEDECIN'];
/** setTimeout n'accepte pas de délai supérieur à 2^31 - 1 ms. */
const DELAI_MAX_MS = 2_147_483_647;

export const MESSAGE_SESSION_EXPIREE = 'Session expirée : veuillez vous reconnecter.';

interface Session {
  jeton: string;
  /** Instant d'expiration du jeton (millisecondes depuis l'époque). */
  expireLe: number;
  utilisateur: UtilisateurConnecte;
}

function estSession(valeur: unknown): valeur is Session {
  if (typeof valeur !== 'object' || valeur === null) {
    return false;
  }
  const s = valeur as Partial<Session>;
  const u = s.utilisateur;
  return (
    typeof s.jeton === 'string' &&
    typeof s.expireLe === 'number' &&
    typeof u === 'object' &&
    u !== null &&
    typeof u.id === 'number' &&
    typeof u.email === 'string' &&
    ROLES.includes(u.role) &&
    (u.medecinId === null || typeof u.medecinId === 'number')
  );
}

/**
 * Session de l'utilisateur : jeton JWT et identité, conservés dans `sessionStorage`
 * pour survivre à un rechargement de page. Aucun mot de passe n'est stocké.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly referentiel = inject(ReferentielService);
  private readonly url = `${environment.apiBase}/auth`;

  /** Seule requête envoyée sans jeton. */
  readonly urlConnexion = `${this.url}/connexion`;

  private readonly session = signal<Session | null>(null);
  private readonly _messageConnexion = signal<string | null>(null);
  private minuterie: ReturnType<typeof setTimeout> | null = null;
  private redirection: () => void = () => undefined;

  readonly utilisateur = computed(() => this.session()?.utilisateur ?? null);
  readonly jeton = computed(() => this.session()?.jeton ?? null);
  readonly role = computed(() => this.utilisateur()?.role ?? null);
  readonly estConnecte = computed(() => this.session() !== null);
  /** Message à afficher sur l'écran de connexion (ex. session expirée). */
  readonly messageConnexion = this._messageConnexion.asReadonly();

  constructor() {
    this.restaurer();
  }

  /** Connexion puis lecture de `/moi`, seule source de l'identifiant du compte. */
  connexion(requete: ConnexionRequete): Observable<UtilisateurConnecte> {
    return this.http.post<ConnexionReponse>(this.urlConnexion, requete).pipe(
      switchMap((reponse) =>
        this.http
          .get<UtilisateurConnecte>(`${this.url}/moi`, {
            headers: { Authorization: `Bearer ${reponse.token}` },
          })
          .pipe(
            map((utilisateur) => ({
              jeton: reponse.token,
              expireLe: Date.now() + reponse.expireDansSecondes * 1000,
              utilisateur,
            })),
          ),
      ),
      tap((session) => this.ouvrir(session)),
      map((session) => session.utilisateur),
    );
  }

  deconnexion(message: string | null = null): void {
    this.arreterMinuterie();
    this.session.set(null);
    this.referentiel.vider();
    this._messageConnexion.set(message);
    try {
      sessionStorage.removeItem(CLE_STOCKAGE);
    } catch {
      // stockage indisponible (navigation privée stricte) : rien à effacer
    }
  }

  /** Jeton expiré ou refusé par le back : déconnexion puis retour à l'écran de connexion. */
  expirer(): void {
    if (!this.estConnecte()) {
      return;
    }
    this.deconnexion(MESSAGE_SESSION_EXPIREE);
    this.redirection();
  }

  /** Branché au démarrage : le service ne dépend pas du routeur. */
  definirRedirectionDeconnexion(redirection: () => void): void {
    this.redirection = redirection;
  }

  effacerMessageConnexion(): void {
    this._messageConnexion.set(null);
  }

  private ouvrir(session: Session): void {
    this.session.set(session);
    this._messageConnexion.set(null);
    this.programmerExpiration(session.expireLe);
    try {
      sessionStorage.setItem(CLE_STOCKAGE, JSON.stringify(session));
    } catch {
      // la session reste valable en mémoire jusqu'au rechargement
    }
  }

  private restaurer(): void {
    let session: unknown;
    try {
      const brut = sessionStorage.getItem(CLE_STOCKAGE);
      session = brut === null ? null : JSON.parse(brut);
    } catch {
      return;
    }
    if (!estSession(session) || session.expireLe <= Date.now()) {
      try {
        sessionStorage.removeItem(CLE_STOCKAGE);
      } catch {
        // ignoré
      }
      return;
    }
    this.session.set(session);
    this.programmerExpiration(session.expireLe);
  }

  private programmerExpiration(expireLe: number): void {
    this.arreterMinuterie();
    const delai = Math.min(Math.max(expireLe - Date.now(), 0), DELAI_MAX_MS);
    this.minuterie = setTimeout(() => this.expirer(), delai);
  }

  private arreterMinuterie(): void {
    if (this.minuterie !== null) {
      clearTimeout(this.minuterie);
      this.minuterie = null;
    }
  }
}
