import { ChangeDetectionStrategy, Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Medecin, MedecinRequete } from '../../../../core/models/medecin.model';
import { Specialite } from '../../../../core/models/specialite.model';
import { ModaleComponent } from '../../../../shared/components/modale/modale';

type Champ = 'prenom' | 'nom' | 'specialiteId';

/** Création ou modification d'un médecin, en fenêtre modale. L'enregistrement est fait par la page. */
@Component({
  selector: 'app-formulaire-medecin',
  imports: [ReactiveFormsModule, ModaleComponent],
  templateUrl: './formulaire-medecin.html',
  styleUrl: './formulaire-medecin.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormulaireMedecinComponent implements OnInit {
  /** Médecin à modifier ; absent pour une création. */
  readonly medecin = input<Medecin | null>(null);
  readonly specialites = input.required<readonly Specialite[]>();
  readonly enCours = input(false);
  readonly erreur = input<string | null>(null);
  readonly enregistrement = output<MedecinRequete>();
  readonly abandon = output<void>();

  protected readonly soumis = signal(false);
  private readonly fb = inject(FormBuilder);
  protected readonly formulaire = this.fb.group({
    prenom: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(100)]),
    nom: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(100)]),
    specialiteId: this.fb.control<number | null>(null, Validators.required),
  });

  ngOnInit(): void {
    const m = this.medecin();
    if (m) {
      this.formulaire.setValue({ prenom: m.prenom, nom: m.nom, specialiteId: m.specialiteId });
    }
  }

  protected enregistrer(): void {
    this.soumis.set(true);
    const v = this.formulaire.getRawValue();
    if (this.formulaire.invalid || v.specialiteId === null) {
      this.formulaire.markAllAsTouched();
      return;
    }
    this.enregistrement.emit({ prenom: v.prenom.trim(), nom: v.nom.trim(), specialiteId: v.specialiteId });
  }

  protected afficherErreur(champ: Champ): boolean {
    const c = this.formulaire.controls[champ];
    return c.invalid && (c.touched || this.soumis());
  }

  protected aErreur(champ: Champ, cle: string): boolean {
    return this.formulaire.controls[champ].hasError(cle);
  }
}
