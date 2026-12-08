import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';
import { IconeComponent } from '../icone/icone';

/** Zone d'affichage des messages éphémères, placée une fois à la racine de l'application. */
@Component({
  selector: 'app-toast',
  imports: [IconeComponent],
  templateUrl: './toast.html',
  styleUrl: './toast.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastComponent {
  protected readonly service = inject(ToastService);
}
