import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface ElementATraiter {
  texte: string;
  /** Page où traiter le point, s'il y en a une. */
  lien: string | null;
}

/** Carte « À traiter » du tableau de bord. */
@Component({
  selector: 'app-a-traiter',
  imports: [RouterLink],
  templateUrl: './a-traiter.html',
  styleUrl: './a-traiter.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ATraiterComponent {
  readonly elements = input.required<readonly ElementATraiter[]>();
}
