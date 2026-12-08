import { Injectable, signal } from '@angular/core';

export type GenreToast = 'succes' | 'erreur' | 'info';

export interface Toast {
  id: number;
  genre: GenreToast;
  message: string;
}

const DUREE_AFFICHAGE_MS = 5000;

/** Messages éphémères (succès, erreurs) affichés par le composant toast. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private prochainId = 1;
  private readonly _toasts = signal<readonly Toast[]>([]);
  readonly toasts = this._toasts.asReadonly();

  succes(message: string): void {
    this.afficher('succes', message);
  }

  erreur(message: string): void {
    this.afficher('erreur', message);
  }

  info(message: string): void {
    this.afficher('info', message);
  }

  fermer(id: number): void {
    this._toasts.update((liste) => liste.filter((t) => t.id !== id));
  }

  private afficher(genre: GenreToast, message: string): void {
    const id = this.prochainId++;
    this._toasts.update((liste) => [...liste, { id, genre, message }]);
    setTimeout(() => this.fermer(id), DUREE_AFFICHAGE_MS);
  }
}
