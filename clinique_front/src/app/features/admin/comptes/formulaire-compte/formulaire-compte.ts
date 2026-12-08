import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Medecin } from '../../../../core/models/medecin.model';
import { Role, UtilisateurRequete } from '../../../../core/models/utilisateur.model';
import { LIBELLES_ROLES } from '../../../../core/utils/roles';
import { ModaleComponent } from '../../../../shared/components/modale/modale';

type Champ = 'email' | 'motDePasse' | 'confirmation' | 'medecinId';

const ROLES: readonly Role[] = ['SECRETAIRE', 'MEDECIN', 'ADMIN'];

/** Les deux saisies du mot de passe doivent être identiques. */
function motsDePasseIdentiques(groupe: AbstractControl): ValidationErrors | null {
  const motDePasse: unknown = groupe.get('motDePasse')?.value;
  const confirmation: unknown = groupe.get('confirmation')?.value;
  return confirmation !== '' && motDePasse !== confirmation ? { confirmationDifferente: true } : null;
}

/**
 * Création d'un compte du personnel. Le mot de passe initial n'est gardé que dans le formulaire,
 * le temps de l'envoi : il disparaît avec la fenêtre.
 */
@Component({
  selector: 'app-formulaire-compte',
  imports: [ReactiveFormsModule, ModaleComponent],
  templateUrl: './formulaire-compte.html',
  styleUrl: './formulaire-compte.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormulaireCompteComponent {
  readonly medecins = input.required<readonly Medecin[]>();
  readonly enCours = input(false);
  /** Message du back (409 : e-mail déjà utilisé, médecin ayant déjà un compte…). */
  readonly erreur = input<string | null>(null);
  readonly enregistrement = output<UtilisateurRequete>();
  readonly abandon = output<void>();

  protected readonly roles = ROLES.map((valeur) => ({ valeur, libelle: LIBELLES_ROLES[valeur] }));
  protected readonly soumis = signal(false);
  private readonly fb = inject(FormBuilder);
  protected readonly formulaire = this.fb.group(
    {
      email: this.fb.nonNullable.control('', [Validators.required, Validators.email, Validators.maxLength(150)]),
      motDePasse: this.fb.nonNullable.control('', [
        Validators.required,
        Validators.minLength(8),
        Validators.maxLength(72),
      ]),
      confirmation: this.fb.nonNullable.control('', Validators.required),
      role: this.fb.nonNullable.control<Role>('SECRETAIRE'),
      medecinId: this.fb.control<number | null>({ value: null, disabled: true }, Validators.required),
    },
    { validators: motsDePasseIdentiques },
  );
  protected readonly roleMedecin = signal(false);

  constructor() {
    // Le médecin lié n'est demandé (et envoyé) que pour un compte MEDECIN.
    this.formulaire.controls.role.valueChanges.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe((role) => {
      const medecin = this.formulaire.controls.medecinId;
      if (role === 'MEDECIN') {
        medecin.enable();
      } else {
        medecin.reset(null);
        medecin.disable();
      }
      this.roleMedecin.set(role === 'MEDECIN');
    });
  }

  protected enregistrer(): void {
    this.soumis.set(true);
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const v = this.formulaire.getRawValue();
    this.enregistrement.emit({
      email: v.email.trim(),
      motDePasse: v.motDePasse,
      role: v.role,
      medecinId: v.role === 'MEDECIN' ? v.medecinId : null,
    });
  }

  protected afficherErreur(champ: Champ): boolean {
    const c = this.formulaire.controls[champ];
    return c.invalid && (c.touched || this.soumis());
  }

  protected aErreur(champ: Champ, cle: string): boolean {
    return this.formulaire.controls[champ].hasError(cle);
  }

  protected afficherErreurConfirmation(): boolean {
    const c = this.formulaire.controls.confirmation;
    return this.formulaire.hasError('confirmationDifferente') && (c.touched || this.soumis());
  }
}
