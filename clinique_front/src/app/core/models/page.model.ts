/** Métadonnées de pagination renvoyées par le back (Spring `PagedModel`). */
export interface MetaPage {
  size: number;
  /** Numéro de page, à partir de 0. */
  number: number;
  totalElements: number;
  totalPages: number;
}

export interface Page<T> {
  content: T[];
  page: MetaPage;
}

/** Paramètres de pagination envoyés au back. `sort` : `champ,asc` ou `champ,desc`. */
export interface ParametresPage {
  page?: number;
  size?: number;
  sort?: string | readonly string[];
}
