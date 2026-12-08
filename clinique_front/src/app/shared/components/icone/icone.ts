import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NomIcone, TRACES_ICONES } from './icones';

/** Icône décorative (traits SVG). Le texte qui l'accompagne, ou un `aria-label` sur le bouton, porte le sens. */
@Component({
  selector: 'app-icone',
  templateUrl: './icone.html',
  styleUrl: './icone.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconeComponent {
  readonly nom = input.required<NomIcone>();
  readonly taille = input(20);
  protected readonly traces = computed(() => TRACES_ICONES[this.nom()]);
}
