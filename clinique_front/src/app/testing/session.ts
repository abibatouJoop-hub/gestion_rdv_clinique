import { Role } from '../core/models/utilisateur.model';

/** Dépose une session valide dans `sessionStorage`, restaurée par `AuthService` à sa création. */
export function deposerSession(role: Role = 'SECRETAIRE', jeton = 'jeton-test', medecinId: number | null = null): void {
  sessionStorage.setItem(
    'teranga-rdv.session',
    JSON.stringify({
      jeton,
      expireLe: Date.now() + 3_600_000,
      utilisateur: { id: 1, email: 'personnel@clinique.sn', role, medecinId },
    }),
  );
}
