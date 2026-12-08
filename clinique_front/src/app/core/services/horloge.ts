import { InjectionToken } from '@angular/core';

/** Heure courante, injectable pour que les tests fixent « maintenant ». */
export const HORLOGE = new InjectionToken<() => Date>('HORLOGE', {
  providedIn: 'root',
  factory: () => () => new Date(),
});
