import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconeComponent } from '../icone/icone';
import { NomIcone } from '../icone/icones';

/** Message affiché quand une liste est vide ; une action peut être projetée dessous. */
@Component({
  selector: 'app-etat-vide',
  imports: [IconeComponent],
  templateUrl: './etat-vide.html',
  styleUrl: './etat-vide.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EtatVideComponent {
  readonly message = input.required<string>();
  readonly icone = input<NomIcone>('info');
}
