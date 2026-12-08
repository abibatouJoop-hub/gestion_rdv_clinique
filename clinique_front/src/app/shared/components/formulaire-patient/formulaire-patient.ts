import { ChangeDetectionStrategy, Component, OnInit, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { inject } from '@angular/core';
import { Patient, PatientRequete } from '../../../core/models/patient.model';
import { ModaleComponent } from '../modale/modale';

type Champ = 'prenom' | 'nom' | 'email' | 'telephone';

/** Création ou modification d'un patient, en fenêtre modale. L'enregistrement est fait par la page. */
@Component({
  selector: 'app-formulaire-patient',
  imports: [ReactiveFormsModule, ModaleComponent],
  templateUrl: './formulaire-patient.html',
  styleUrl: './formulaire-patient.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormulairePatientComponent implements OnInit {
  /** Patient à modifier ; absent pour une création. */
  readonly patient = input<Patient | null>(null);
  readonly enCours = input(false);
  /** Message d'erreur du back (409 : e-mail déjà utilisé…). */
  readonly erreur = input<string | null>(null);
  readonly enregistrement = output<PatientRequete>();
  readonly abandon = output<void>();

  protected readonly soumis = signal(false);
  protected readonly formulaire = inject(FormBuilder).nonNullable.group({
    prenom: ['', [Validators.required, Validators.maxLength(100)]],
    nom: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    telephone: ['', [Validators.maxLength(30), Validators.pattern(/^[0-9 +().-]*$/)]],
  });

  ngOnInit(): void {
    const p = this.patient();
    if (p) {
      this.formulaire.setValue({ prenom: p.prenom, nom: p.nom, email: p.email, telephone: p.telephone ?? '' });
    }
  }

  protected enregistrer(): void {
    this.soumis.set(true);
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const v = this.formulaire.getRawValue();
    this.enregistrement.emit({
      prenom: v.prenom.trim(),
      nom: v.nom.trim(),
      email: v.email.trim(),
      telephone: v.telephone.trim() === '' ? null : v.telephone.trim(),
    });
  }

  protected afficherErreur(champ: Champ): boolean {
    const c = this.formulaire.controls[champ];
    return c.invalid && (c.touched || this.soumis());
  }

  protected aErreur(champ: Champ, cle: string): boolean {
    return this.formulaire.controls[champ].hasError(cle);
  }
}
