import { ChangeDetectionStrategy, Component, OnInit, inject, input, output, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Creneau, CreneauRequete } from '../../../../core/models/creneau.model';
import { Medecin } from '../../../../core/models/medecin.model';
import { HORLOGE } from '../../../../core/services/horloge';
import { aujourdHuiIso, jourDe, versDateHeureLocale } from '../../../../core/utils/dates';
import { ModaleComponent } from '../../../../shared/components/modale/modale';

type Champ = 'medecinId' | 'jour' | 'debut' | 'fin';

/** La fin doit suivre le début (le back le vérifie aussi, ainsi que le chevauchement). */
function finApresDebut(groupe: AbstractControl): ValidationErrors | null {
  const debut: unknown = groupe.get('debut')?.value;
  const fin: unknown = groupe.get('fin')?.value;
  return typeof debut === 'string' && typeof fin === 'string' && debut !== '' && fin !== '' && fin <= debut
    ? { finAvantDebut: true }
    : null;
}

/** Création ou modification d'un créneau, en fenêtre modale. L'enregistrement est fait par la page. */
@Component({
  selector: 'app-formulaire-creneau',
  imports: [ReactiveFormsModule, ModaleComponent],
  templateUrl: './formulaire-creneau.html',
  styleUrl: './formulaire-creneau.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormulaireCreneauComponent implements OnInit {
  /** Créneau à modifier ; absent pour une création. */
  readonly creneau = input<Creneau | null>(null);
  readonly medecins = input.required<readonly Medecin[]>();
  /** Médecin présélectionné à la création (filtre de la page). */
  readonly medecinParDefaut = input<number | null>(null);
  readonly enCours = input(false);
  /** Message du back (409 : chevauchement, créneau réservé…). */
  readonly erreur = input<string | null>(null);
  readonly enregistrement = output<CreneauRequete>();
  readonly abandon = output<void>();

  protected readonly aujourdHui = aujourdHuiIso(inject(HORLOGE)());
  protected readonly soumis = signal(false);
  private readonly fb = inject(FormBuilder);
  protected readonly formulaire = this.fb.group(
    {
      medecinId: this.fb.control<number | null>(null, Validators.required),
      jour: this.fb.nonNullable.control('', Validators.required),
      debut: this.fb.nonNullable.control('', Validators.required),
      fin: this.fb.nonNullable.control('', Validators.required),
    },
    { validators: finApresDebut },
  );

  ngOnInit(): void {
    const c = this.creneau();
    if (c) {
      this.formulaire.setValue({
        medecinId: c.medecinId,
        jour: jourDe(c.debut),
        debut: c.debut.slice(11, 16),
        fin: c.fin.slice(11, 16),
      });
    } else {
      this.formulaire.controls.medecinId.setValue(this.medecinParDefaut());
    }
  }

  protected enregistrer(): void {
    this.soumis.set(true);
    const v = this.formulaire.getRawValue();
    if (this.formulaire.invalid || v.medecinId === null) {
      this.formulaire.markAllAsTouched();
      return;
    }
    this.enregistrement.emit({
      medecinId: v.medecinId,
      debut: versDateHeureLocale(v.jour, v.debut),
      fin: versDateHeureLocale(v.jour, v.fin),
    });
  }

  protected afficherErreur(champ: Champ): boolean {
    const c = this.formulaire.controls[champ];
    return c.invalid && (c.touched || this.soumis());
  }

  protected afficherErreurHoraire(): boolean {
    const fin = this.formulaire.controls.fin;
    return this.formulaire.hasError('finAvantDebut') && (fin.touched || this.soumis());
  }
}
