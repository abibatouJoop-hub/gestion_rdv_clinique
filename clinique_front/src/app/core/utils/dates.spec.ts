import {
  analyserDateLocale,
  estAujourdHui,
  estDansMoinsDe24h,
  estPasse,
  formaterAnciennete,
  formaterDateAnnee,
  formaterDateCourte,
  formaterHeure,
  formaterJourHeure,
  formaterJourLong,
  formaterJourMois,
  formaterPlageHoraire,
  joursDeLaSemaine,
  majusculeInitiale,
  versDateHeureLocale,
  versDateIso,
} from './dates';

// Lundi 16 novembre 2026, 10:00 (heure locale)
const MAINTENANT = new Date(2026, 10, 16, 10, 0, 0);

describe('dates', () => {
  it('interprète une date du back en heure locale, sans fuseau', () => {
    const d = analyserDateLocale('2026-11-18T09:30:00');
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()]).toEqual([
      2026, 10, 18, 9, 30,
    ]);
    expect(analyserDateLocale('2026-11-18').getHours()).toBe(0);
    expect(() => analyserDateLocale('n’importe quoi')).toThrow();
  });

  it('formate en français', () => {
    expect(formaterJourHeure('2026-11-16T08:30:00')).toBe('lun. 16 nov. · 08:30');
    expect(formaterHeure('2026-11-16T08:05')).toBe('08:05');
    expect(formaterDateAnnee('2026-11-18T09:30:00')).toBe('mer. 18 nov. 2026');
    expect(formaterJourLong('2026-11-16T00:00:00')).toBe('lundi 16 novembre 2026');
    expect(formaterJourMois('2026-11-08T09:00:00')).toBe('08/11');
    expect(formaterDateCourte('2026-11-08T09:00:00')).toBe('08/11/2026');
    expect(formaterPlageHoraire('2026-11-18T09:30:00', '2026-11-18T10:00:00')).toBe('09:30 – 10:00');
    expect(majusculeInitiale('lun. 16 nov.')).toBe('Lun. 16 nov.');
  });

  it('construit les dates envoyées au back', () => {
    expect(versDateIso(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(versDateHeureLocale('2026-11-25', '09:00')).toBe('2026-11-25T09:00:00');
  });

  it('compare à l’instant présent', () => {
    expect(estPasse('2026-11-16T10:00:00', MAINTENANT)).toBe(true);
    expect(estPasse('2026-11-16T10:01:00', MAINTENANT)).toBe(false);
    expect(estAujourdHui('2026-11-16T23:59:00', MAINTENANT)).toBe(true);
    expect(estAujourdHui('2026-11-17T00:00:00', MAINTENANT)).toBe(false);
    expect(estDansMoinsDe24h('2026-11-17T09:59:00', MAINTENANT)).toBe(true);
    expect(estDansMoinsDe24h('2026-11-17T10:00:00', MAINTENANT)).toBe(false);
    expect(estDansMoinsDe24h('2026-11-16T09:00:00', MAINTENANT)).toBe(false);
  });

  it('donne les jours de la semaine courante, du lundi au dimanche', () => {
    const jeudi = new Date(2026, 10, 19, 15, 0);
    expect(joursDeLaSemaine(jeudi)).toEqual([
      '2026-11-16',
      '2026-11-17',
      '2026-11-18',
      '2026-11-19',
      '2026-11-20',
      '2026-11-21',
      '2026-11-22',
    ]);
    expect(joursDeLaSemaine(new Date(2026, 10, 22))[0]).toBe('2026-11-16');
  });

  it('exprime l’ancienneté d’un événement', () => {
    expect(formaterAnciennete('2026-11-16T09:59:30', MAINTENANT)).toBe("À l'instant");
    expect(formaterAnciennete('2026-11-16T09:45:00', MAINTENANT)).toBe('Il y a 15 min');
    expect(formaterAnciennete('2026-11-16T08:00:00', MAINTENANT)).toBe('Il y a 2 h');
    expect(formaterAnciennete('2026-11-15T22:00:00', MAINTENANT)).toBe('Hier');
    expect(formaterAnciennete('2026-11-12T10:00:00', MAINTENANT)).toBe('Il y a 4 j');
  });
});
