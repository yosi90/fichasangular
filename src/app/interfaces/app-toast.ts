export type AppToastType = 'success' | 'error' | 'info' | 'system';
export type AppToastCategory = 'mensajes' | 'amistad' | 'campanas' | 'cuentaSistema';

export interface AppToastOptions {
    /** En ms, desde que se ve; sin ella, la de la plataforma según el tipo. */
    durationMs?: number;
    category?: AppToastCategory;
    /** El mismo aviso aunque cambie el texto: sustituye al que se ve y suma «×2». */
    dedupeKey?: string | null;
    /** Lo que va debajo del mensaje, en lista (las razones de un aviso). */
    lista?: readonly string[];
}
