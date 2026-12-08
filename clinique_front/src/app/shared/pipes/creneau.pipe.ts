import { Pipe, PipeTransform } from '@angular/core';
import { formaterDateAnnee, formaterPlageHoraire, majusculeInitiale } from '../../core/utils/dates';

/**
 * Plage horaire d'un créneau : `09:30 – 10:00`,
 * ou avec le jour : `Mer. 18 nov. 2026, 09:30 – 10:00`.
 */
@Pipe({ name: 'creneau' })
export class CreneauPipe implements PipeTransform {
  transform(creneau: { debut: string; fin: string } | null | undefined, avecJour = false): string {
    if (!creneau) {
      return '';
    }
    const plage = formaterPlageHoraire(creneau.debut, creneau.fin);
    return avecJour ? `${majusculeInitiale(formaterDateAnnee(creneau.debut))}, ${plage}` : plage;
  }
}
