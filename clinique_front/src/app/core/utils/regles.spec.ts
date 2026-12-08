import { RendezVous, StatutRendezVous } from '../models/rendez-vous.model';
import { initiales, nomDepuisEmail } from './identite';
import { annulationTardive, compteDansQuota, peutAnnuler, peutMarquerPresence } from './regles';
import { badgePenalites, badgeRendezVous } from './statuts';

const MAINTENANT = new Date(2026, 10, 16, 10, 0);

function rdv(statut: StatutRendezVous, debut: string): RendezVous {
  return { id: 1, patientId: 1, creneauId: 1, medecinId: 1, debut, fin: debut, statut };
}

describe('Règles d’affichage des rendez-vous', () => {
  it('« Présent » et « Marquer absent » : seulement un rendez-vous CONFIRME dont l’heure est passée', () => {
    expect(peutMarquerPresence(rdv('CONFIRME', '2026-11-16T09:30:00'), MAINTENANT)).toBe(true);
    expect(peutMarquerPresence(rdv('CONFIRME', '2026-11-16T10:00:00'), MAINTENANT)).toBe(true);
    expect(peutMarquerPresence(rdv('CONFIRME', '2026-11-16T10:30:00'), MAINTENANT)).toBe(false);
    for (const statut of ['ANNULE', 'ABSENT', 'HONORE'] as const) {
      expect(peutMarquerPresence(rdv(statut, '2026-11-16T09:30:00'), MAINTENANT)).toBe(false);
    }
  });

  it('« Annuler » : seulement un rendez-vous CONFIRME à venir', () => {
    expect(peutAnnuler(rdv('CONFIRME', '2026-11-18T09:30:00'), MAINTENANT)).toBe(true);
    expect(peutAnnuler(rdv('CONFIRME', '2026-11-16T09:30:00'), MAINTENANT)).toBe(false);
    expect(peutAnnuler(rdv('ANNULE', '2026-11-18T09:30:00'), MAINTENANT)).toBe(false);
  });

  it('annulation tardive et quota', () => {
    expect(annulationTardive(rdv('CONFIRME', '2026-11-17T08:00:00'), MAINTENANT)).toBe(true);
    expect(annulationTardive(rdv('CONFIRME', '2026-11-18T09:30:00'), MAINTENANT)).toBe(false);
    expect(compteDansQuota(rdv('CONFIRME', '2026-11-18T09:30:00'), MAINTENANT)).toBe(true);
    expect(compteDansQuota(rdv('HONORE', '2026-11-18T09:30:00'), MAINTENANT)).toBe(false);
  });

  it('badges', () => {
    expect(badgeRendezVous('ABSENT')).toEqual({ libelle: 'Absent (+2)', genre: 'danger' });
    expect(badgePenalites(0)).toEqual({ libelle: '0 / 5', genre: 'succes' });
    expect(badgePenalites(3).genre).toBe('avertissement');
    expect(badgePenalites(5).genre).toBe('danger');
  });

  it('identité affichée', () => {
    expect(nomDepuisEmail('marieme.sarr@clinique.sn')).toBe('Marieme Sarr');
    expect(nomDepuisEmail('admin@clinique.sn')).toBe('Admin');
    expect(initiales('Marième Sarr')).toBe('MS');
    expect(initiales('Dr Fatou Ndiaye')).toBe('FN');
    expect(initiales('Admin')).toBe('A');
  });
});
