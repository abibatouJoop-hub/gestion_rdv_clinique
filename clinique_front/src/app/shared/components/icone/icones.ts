/** Tracés SVG (viewBox 24×24) des icônes de l'application. */
export const TRACES_ICONES = {
  accueil: ['M3 10.5 12 3l9 7.5', 'M5 9.5V20h14V9.5', 'M10 20v-5h4v5'],
  plus: ['M12 5v14', 'M5 12h14'],
  liste: ['M4 7h16', 'M4 12h16', 'M4 17h10'],
  horloge: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
  patients: ['M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M2 21c0-4 3-6 7-6s7 2 7 6', 'M16 3.5a4 4 0 0 1 0 7', 'M22 21c0-3-1.5-5-4-5.7'],
  medecin: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21c0-4 3.5-7 8-7s8 3 8 7'],
  calendrier: ['M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'M4 10h16', 'M8 3v4', 'M16 3v4'],
  cloche: ['M6 16v-5a6 6 0 1 1 12 0v5l2 2H4z', 'M10 21h4'],
  comptes: ['M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', 'M9 12l2 2 4-4'],
  menu: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
  fermer: ['M6 6l12 12', 'M18 6 6 18'],
  quitter: ['M14 4h5v16h-5', 'M10 8l-4 4 4 4', 'M6 12h10'],
  precedent: ['M15 6l-6 6 6 6'],
  suivant: ['M9 6l6 6-6 6'],
  recherche: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M20 20l-4-4'],
  info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 11v5', 'M12 8h.01'],
  alerte: ['M12 3 2 20h20z', 'M12 10v4', 'M12 17h.01'],
  coche: ['M5 12.5l4.5 4.5L19 7.5'],
} as const satisfies Record<string, readonly string[]>;

export type NomIcone = keyof typeof TRACES_ICONES;
