import { CreneauPipe } from './creneau.pipe';
import { DateFrPipe } from './date-fr.pipe';
import { HeurePipe } from './heure.pipe';

describe('Pipes de dates', () => {
  it('dateFr', () => {
    const pipe = new DateFrPipe();
    expect(pipe.transform('2026-11-16T08:30:00')).toBe('lun. 16 nov. · 08:30');
    expect(pipe.transform('2026-11-16T08:30:00', 'jour-heure', true)).toBe('Lun. 16 nov. · 08:30');
    expect(pipe.transform('2026-11-18T09:30:00', 'date', true)).toBe('Mer. 18 nov. 2026');
    expect(pipe.transform('2026-11-18T09:30:00', 'jj/mm')).toBe('18/11');
    expect(pipe.transform(null)).toBe('');
  });

  it('heure et creneau', () => {
    expect(new HeurePipe().transform('2026-11-18T09:30:00')).toBe('09:30');
    const creneau = { debut: '2026-11-18T09:30:00', fin: '2026-11-18T10:00:00' };
    expect(new CreneauPipe().transform(creneau)).toBe('09:30 – 10:00');
    expect(new CreneauPipe().transform(creneau, true)).toBe('Mer. 18 nov. 2026, 09:30 – 10:00');
  });
});
