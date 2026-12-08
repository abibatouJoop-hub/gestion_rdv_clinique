import { Pipe, PipeTransform } from '@angular/core';
import {
  formaterAnciennete,
  formaterDateAnnee,
  formaterDateCourte,
  formaterJourCourt,
  formaterJourHeure,
  formaterJourLong,
  formaterJourMois,
  majusculeInitiale,
} from '../../core/utils/dates';

/**
 * - `jour-heure` : lun. 16 nov. · 08:30 (par défaut)
 * - `jour` : lun. 16 nov.
 * - `date` : mer. 18 nov. 2026
 * - `long` : lundi 16 novembre 2026
 * - `jj/mm` : 18/11 ; `jj/mm/aaaa` : 18/11/2026
 * - `anciennete` : Il y a 2 h
 */
export type FormatDateFr = 'jour-heure' | 'jour' | 'date' | 'long' | 'jj/mm' | 'jj/mm/aaaa' | 'anciennete';

const FORMATEURS: Readonly<Record<FormatDateFr, (valeur: string) => string>> = {
  'jour-heure': formaterJourHeure,
  jour: formaterJourCourt,
  date: formaterDateAnnee,
  long: formaterJourLong,
  'jj/mm': formaterJourMois,
  'jj/mm/aaaa': formaterDateCourte,
  anciennete: (valeur) => formaterAnciennete(valeur),
};

/** Formate une date locale du back, sans conversion de fuseau. */
@Pipe({ name: 'dateFr' })
export class DateFrPipe implements PipeTransform {
  transform(valeur: string | null | undefined, format: FormatDateFr = 'jour-heure', majuscule = false): string {
    if (!valeur) {
      return '';
    }
    const texte = FORMATEURS[format](valeur);
    return majuscule ? majusculeInitiale(texte) : texte;
  }
}
