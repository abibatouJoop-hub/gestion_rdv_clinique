/**
 * Dates du back : `LocalDateTime` sans fuseau (`2026-11-18T09:30:00`).
 * On les interprète toujours en heure locale, sans aucune conversion de fuseau.
 */

const LOCALE = 'fr-FR';
const MOTIF_DATE_HEURE = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?/;

const formatJourCourt = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});
const formatJourLong = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const formatDateAnnee = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const MS_PAR_MINUTE = 60_000;
const MS_PAR_HEURE = 3_600_000;

function deuxChiffres(n: number): string {
  return String(n).padStart(2, '0');
}

/** Convertit une date du back (ou `AAAA-MM-JJ`) en `Date` locale. Lève une erreur si le format est invalide. */
export function analyserDateLocale(valeur: string): Date {
  const m = MOTIF_DATE_HEURE.exec(valeur);
  if (!m) {
    throw new Error(`Date invalide : ${valeur}`);
  }
  const [, a, mo, j, h = '0', mi = '0', s = '0'] = m;
  return new Date(Number(a), Number(mo) - 1, Number(j), Number(h), Number(mi), Number(s));
}

/** `AAAA-MM-JJ` */
export function versDateIso(date: Date): string {
  return `${date.getFullYear()}-${deuxChiffres(date.getMonth() + 1)}-${deuxChiffres(date.getDate())}`;
}

/** `HH:mm` */
export function versHeure(date: Date): string {
  return `${deuxChiffres(date.getHours())}:${deuxChiffres(date.getMinutes())}`;
}

/** Combine un jour `AAAA-MM-JJ` et une heure `HH:mm` en date locale du back (`AAAA-MM-JJTHH:mm:00`). */
export function versDateHeureLocale(jour: string, heure: string): string {
  return `${jour}T${heure.slice(0, 5)}:00`;
}

/** Partie jour (`AAAA-MM-JJ`) d'une date du back. */
export function jourDe(valeur: string): string {
  return versDateIso(analyserDateLocale(valeur));
}

export function aujourdHuiIso(maintenant: Date = new Date()): string {
  return versDateIso(maintenant);
}

export function majusculeInitiale(texte: string): string {
  return texte.charAt(0).toLocaleUpperCase(LOCALE) + texte.slice(1);
}

/** `08:30` */
export function formaterHeure(valeur: string): string {
  return versHeure(analyserDateLocale(valeur));
}

/** `lun. 16 nov.` */
export function formaterJourCourt(valeur: string): string {
  return formatJourCourt.format(analyserDateLocale(valeur));
}

/** `lun. 16 nov. · 08:30` */
export function formaterJourHeure(valeur: string): string {
  return `${formaterJourCourt(valeur)} · ${formaterHeure(valeur)}`;
}

/** `mer. 18 nov. 2026` */
export function formaterDateAnnee(valeur: string): string {
  return formatDateAnnee.format(analyserDateLocale(valeur));
}

/** `lundi 16 novembre 2026` */
export function formaterJourLong(valeur: string): string {
  return formatJourLong.format(analyserDateLocale(valeur));
}

/** `18/11` */
export function formaterJourMois(valeur: string): string {
  const d = analyserDateLocale(valeur);
  return `${deuxChiffres(d.getDate())}/${deuxChiffres(d.getMonth() + 1)}`;
}

/** `18/11/2026` */
export function formaterDateCourte(valeur: string): string {
  const d = analyserDateLocale(valeur);
  return `${formaterJourMois(valeur)}/${d.getFullYear()}`;
}

/** `09:30 – 10:00` */
export function formaterPlageHoraire(debut: string, fin: string): string {
  return `${formaterHeure(debut)} – ${formaterHeure(fin)}`;
}

/** Vrai si l'instant est atteint ou dépassé (règle du back pour présence et absence). */
export function estPasse(valeur: string, maintenant: Date = new Date()): boolean {
  return analyserDateLocale(valeur).getTime() <= maintenant.getTime();
}

export function estAVenir(valeur: string, maintenant: Date = new Date()): boolean {
  return !estPasse(valeur, maintenant);
}

export function estAujourdHui(valeur: string, maintenant: Date = new Date()): boolean {
  return jourDe(valeur) === versDateIso(maintenant);
}

/** Vrai si le rendez-vous commence dans moins de 24 h (annulation tardive : 1 point). */
export function estDansMoinsDe24h(valeur: string, maintenant: Date = new Date()): boolean {
  const ecart = analyserDateLocale(valeur).getTime() - maintenant.getTime();
  return ecart > 0 && ecart < 24 * MS_PAR_HEURE;
}

/** Les 7 jours (`AAAA-MM-JJ`) de la semaine courante, du lundi au dimanche. */
export function joursDeLaSemaine(maintenant: Date = new Date()): string[] {
  const decalageLundi = (maintenant.getDay() + 6) % 7;
  const lundi = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() - decalageLundi);
  return Array.from({ length: 7 }, (_, i) =>
    versDateIso(new Date(lundi.getFullYear(), lundi.getMonth(), lundi.getDate() + i)),
  );
}

/** Âge d'un événement passé : « À l'instant », « Il y a 5 min », « Il y a 2 h », « Hier », « Il y a 4 j ». */
export function formaterAnciennete(valeur: string, maintenant: Date = new Date()): string {
  const date = analyserDateLocale(valeur);
  const ecart = maintenant.getTime() - date.getTime();
  if (ecart < MS_PAR_MINUTE) {
    return "À l'instant";
  }
  if (ecart < MS_PAR_HEURE) {
    return `Il y a ${Math.floor(ecart / MS_PAR_MINUTE)} min`;
  }
  const debutJour = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate());
  if (date >= debutJour) {
    return `Il y a ${Math.floor(ecart / MS_PAR_HEURE)} h`;
  }
  const jours = Math.round((debutJour.getTime() - new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()) / (24 * MS_PAR_HEURE));
  return jours <= 1 ? 'Hier' : `Il y a ${jours} j`;
}
