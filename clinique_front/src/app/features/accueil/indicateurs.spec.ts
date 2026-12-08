import { Notification } from '../../core/models/notification.model';
import { MAINTENANT_TEST, patient, rdv } from '../../testing/donnees';
import {
  nombrePatientsEnAttente,
  nombreRappelsDuJour,
  nombreRendezVousDuJour,
  patientsBloques,
  rendezVousAPointer,
  rendezVousDuJour,
} from './indicateurs';

function notification(type: Notification['type'], creeLe: string, patientId: number | null = 1): Notification {
  return { id: 1, patientId, medecinId: patientId === null ? 2 : null, type, message: '', lue: false, creeLe };
}

describe('Indicateurs du tableau de bord', () => {
  const rdvs = [
    rdv(1, '2026-11-16T08:30:00'),
    rdv(2, '2026-11-16T11:00:00'),
    rdv(3, '2026-11-16T09:00:00', 'ANNULE'),
    rdv(4, '2026-11-15T09:00:00'),
    rdv(5, '2026-11-18T09:30:00'),
  ];

  it('rendez-vous du jour, sans compter les annulations', () => {
    expect(rendezVousDuJour(rdvs, MAINTENANT_TEST).map((r) => r.id)).toEqual([1, 2, 3]);
    expect(nombreRendezVousDuJour(rdvs, MAINTENANT_TEST)).toBe(2);
  });

  it('rendez-vous passés encore confirmés', () => {
    expect(rendezVousAPointer(rdvs, MAINTENANT_TEST).map((r) => r.id)).toEqual([1, 4]);
  });

  it('patients distincts en attente et patients bloqués', () => {
    const attentes = [
      { id: 1, patientId: 1, creneauId: 1, position: 1 },
      { id: 2, patientId: 2, creneauId: 1, position: 2 },
      { id: 3, patientId: 1, creneauId: 4, position: 1 },
    ];
    expect(nombrePatientsEnAttente(attentes)).toBe(2);
    expect(patientsBloques([patient(1, 'A', 'B', 5), patient(2, 'C', 'D', 4)]).map((p) => p.id)).toEqual([1]);
  });

  it('rappels envoyés aux patients aujourd’hui', () => {
    const notifications = [
      notification('RDV_RAPPEL', '2026-11-16T07:00:00'),
      notification('RDV_RAPPEL', '2026-11-16T08:00:00', null),
      notification('RDV_RAPPEL', '2026-11-15T07:00:00'),
      notification('RDV_CONFIRME', '2026-11-16T07:00:00'),
    ];
    expect(nombreRappelsDuJour(notifications, MAINTENANT_TEST)).toBe(1);
  });
});
