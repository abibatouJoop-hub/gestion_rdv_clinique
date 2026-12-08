export type TypeNotification = 'RDV_CONFIRME' | 'RDV_ANNULE' | 'RDV_RAPPEL';

/** Une notification vise soit un patient, soit un médecin. */
export interface Notification {
  id: number;
  patientId: number | null;
  medecinId: number | null;
  type: TypeNotification;
  message: string;
  lue: boolean;
  /** Date et heure locales, sans fuseau. */
  creeLe: string;
}

export interface FiltresNotification {
  patientId?: number | null;
  medecinId?: number | null;
  nonLues?: boolean | null;
}
