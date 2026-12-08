/**
 * Le back ne fournit pas le nom du personnel : on le déduit de l'e-mail
 * (`marieme.sarr@clinique.sn` → « Marieme Sarr »).
 */
export function nomDepuisEmail(email: string): string {
  const local = email.split('@')[0] ?? '';
  const mots = local.split(/[._-]+/).filter((m) => m.length > 0);
  if (mots.length === 0) {
    return email;
  }
  return mots.map((m) => m.charAt(0).toLocaleUpperCase('fr-FR') + m.slice(1)).join(' ');
}

/** Deux initiales au plus, en majuscules (« Dr » est ignoré). */
export function initiales(nom: string): string {
  const mots = nom
    .split(/\s+/)
    .filter((m) => m.length > 0 && m.toLowerCase() !== 'dr');
  const lettres = mots.length > 1 ? [mots[0], mots[mots.length - 1]] : mots;
  return lettres
    .map((m) => m!.charAt(0))
    .join('')
    .toLocaleUpperCase('fr-FR');
}
