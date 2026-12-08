import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ReferentielService } from '../../../../core/services/referentiel.service';
import { SpecialiteService } from '../../../../core/services/specialite.service';
import { ToastService } from '../../../../core/services/toast.service';
import { messageDetaille } from '../../../../core/utils/erreurs';

interface LigneSpecialite {
  id: number;
  nom: string;
  effectif: string;
}

/** Spécialités de la clinique, avec le nombre de médecins de chacune, et ajout d'une spécialité. */
@Component({
  selector: 'app-carte-specialites',
  imports: [ReactiveFormsModule],
  templateUrl: './carte-specialites.html',
  styleUrl: './carte-specialites.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarteSpecialitesComponent {
  private readonly service = inject(SpecialiteService);
  private readonly referentiel = inject(ReferentielService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly formulaire = inject(FormBuilder).nonNullable.group({
    nom: ['', [Validators.required, Validators.maxLength(100)]],
  });
  protected readonly nom = this.formulaire.controls.nom;
  protected readonly soumis = signal(false);
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);

  protected readonly lignes = computed<LigneSpecialite[]>(() => {
    const effectifs = new Map<number, number>();
    for (const m of this.referentiel.medecins()) {
      effectifs.set(m.specialiteId, (effectifs.get(m.specialiteId) ?? 0) + 1);
    }
    return this.referentiel.specialites().map((s) => {
      const n = effectifs.get(s.id) ?? 0;
      return { id: s.id, nom: s.nom, effectif: n === 0 ? 'Aucun médecin' : `${n} médecin${n > 1 ? 's' : ''}` };
    });
  });

  protected afficherErreurSaisie(): boolean {
    return this.nom.invalid && (this.nom.touched || this.soumis());
  }

  protected ajouter(): void {
    this.soumis.set(true);
    this.erreur.set(null);
    if (this.nom.invalid || this.nom.value.trim() === '') {
      this.nom.markAsTouched();
      return;
    }
    this.enCours.set(true);
    this.service
      .creer({ nom: this.nom.value.trim() })
      .pipe(
        finalize(() => this.enCours.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (specialite) => {
          this.referentiel.enregistrerSpecialite(specialite);
          this.toast.succes(`Spécialité « ${specialite.nom} » ajoutée.`);
          this.formulaire.reset();
          this.soumis.set(false);
        },
        error: (e: unknown) => this.erreur.set(messageDetaille(e)),
      });
  }
}
