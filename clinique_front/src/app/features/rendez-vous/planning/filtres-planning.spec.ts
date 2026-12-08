import { rdv } from '../../../testing/donnees';
import { FILTRES_VIDES, filtrerRendezVous, necessiteFiltrageLocal, paginer } from './filtres-planning';

describe('Filtres du planning', () => {
  const noms: Record<number, string> = { 1: 'Aminata Diallo', 2: 'Cheikh Mbaye' };
  const nomPatient = (id: number): string => noms[id] ?? '';
  const rdvs = [
    rdv(1, '2026-11-16T08:30:00', 'CONFIRME', 1, 2),
    rdv(2, '2026-11-16T09:00:00', 'CONFIRME', 2, 3),
    rdv(3, '2026-11-17T10:00:00', 'ANNULE', 1, 2),
  ];

  it('ne filtre localement que si médecin, date ou nom sont renseignés', () => {
    expect(necessiteFiltrageLocal(FILTRES_VIDES)).toBe(false);
    expect(necessiteFiltrageLocal({ ...FILTRES_VIDES, statut: 'ANNULE' })).toBe(false);
    expect(necessiteFiltrageLocal({ ...FILTRES_VIDES, patient: ' diallo ' })).toBe(true);
    expect(necessiteFiltrageLocal({ ...FILTRES_VIDES, medecinId: 2 })).toBe(true);
    expect(necessiteFiltrageLocal({ ...FILTRES_VIDES, date: '2026-11-16' })).toBe(true);
  });

  it('combine nom (sans accents ni casse), médecin, date et statut', () => {
    const ids = (f: Partial<typeof FILTRES_VIDES>) =>
      filtrerRendezVous(rdvs, { ...FILTRES_VIDES, ...f }, nomPatient).map((r) => r.id);
    expect(ids({ patient: 'AMINATA' })).toEqual([1, 3]);
    expect(ids({ medecinId: 2, date: '2026-11-16' })).toEqual([1]);
    expect(ids({ patient: 'diallo', statut: 'ANNULE' })).toEqual([3]);
  });

  it('pagine comme le back', () => {
    const page = paginer([1, 2, 3, 4, 5], 1, 2);
    expect(page.content).toEqual([3, 4]);
    expect(page.page).toEqual({ size: 2, number: 1, totalElements: 5, totalPages: 3 });
    expect(paginer([1, 2], 7, 2).page.number).toBe(0);
    expect(paginer([], 0, 10).page).toEqual({ size: 10, number: 0, totalElements: 0, totalPages: 0 });
  });
});
