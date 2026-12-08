/** Minuscules sans accents ni espaces superflus, pour comparer des noms saisis à la main. */
export function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

export function contient(texte: string, recherche: string): boolean {
  return normaliser(texte).includes(normaliser(recherche));
}
