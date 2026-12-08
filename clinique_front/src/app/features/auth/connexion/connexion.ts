import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { estErreurApi, messageErreur } from '../../../core/utils/erreurs';
import { accueilDuRole } from '../../../core/utils/roles';

type Champ = 'email' | 'motDePasse';

@Component({
  selector: 'app-connexion',
  imports: [ReactiveFormsModule],
  templateUrl: './connexion.html',
  styleUrl: './connexion.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly formulaire = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    motDePasse: ['', [Validators.required]],
  });

  protected readonly enCours = signal(false);
  protected readonly soumis = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly messageSession = this.auth.messageConnexion;

  protected readonly atouts = [
    'Réservation de créneaux pour les patients',
    'Liste d’attente si le créneau est complet',
    'Notifications automatiques et rappels J-1',
  ] as const;

  protected seConnecter(): void {
    this.soumis.set(true);
    this.erreur.set(null);
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const { email, motDePasse } = this.formulaire.getRawValue();
    this.enCours.set(true);
    this.auth
      .connexion({ email: email.trim(), motDePasse })
      .pipe(
        finalize(() => this.enCours.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (utilisateur) => void this.router.navigateByUrl(accueilDuRole(utilisateur.role)),
        error: (e: unknown) => {
          this.erreur.set(this.messagePour(e));
          this.formulaire.controls.motDePasse.reset();
        },
      });
  }

  protected afficherErreur(champ: Champ): boolean {
    const controle = this.formulaire.controls[champ];
    return controle.invalid && (controle.touched || this.soumis());
  }

  protected aErreur(champ: Champ, cle: string): boolean {
    return this.formulaire.controls[champ].hasError(cle);
  }

  private messagePour(erreur: unknown): string {
    if (estErreurApi(erreur) && erreur.code === 'IDENTIFIANTS_INVALIDES') {
      return 'Identifiants invalides : vérifiez l’adresse e-mail et le mot de passe.';
    }
    return messageErreur(erreur);
  }
}
