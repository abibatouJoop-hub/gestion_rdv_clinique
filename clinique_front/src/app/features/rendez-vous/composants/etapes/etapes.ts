import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export interface Etape {
  libelle: string;
  terminee: boolean;
}

/** Fil des étapes « 1 Patient · 2 Médecin et créneau · 3 Confirmation ». */
@Component({
  selector: 'app-etapes',
  templateUrl: './etapes.html',
  styleUrl: './etapes.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EtapesComponent {
  readonly etapes = input.required<readonly Etape[]>();
}
