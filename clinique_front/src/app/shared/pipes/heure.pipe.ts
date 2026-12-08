import { Pipe, PipeTransform } from '@angular/core';
import { formaterHeure } from '../../core/utils/dates';

/** `2026-11-18T09:30:00` → `09:30` */
@Pipe({ name: 'heure' })
export class HeurePipe implements PipeTransform {
  transform(valeur: string | null | undefined): string {
    return valeur ? formaterHeure(valeur) : '';
  }
}
