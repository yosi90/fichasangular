import { Campana } from 'src/app/interfaces/campaña';
import { CampaignTramaItem } from 'src/app/interfaces/campaign-management';
import { toPositiveInt } from './normalizacion';

/** La campaña de un espacio de la plataforma, por su `idExterno` (`campana-{id}`); `null` si no es el de una campaña. */
export function idCampanaDelEspacio(idExterno: string | null | undefined): number | null {
    return toPositiveInt(/^campana-(\d+)$/.exec(idExterno ?? '')?.[1]);
}

/** Las tramas y subtramas del detalle de una campaña, como se eligen (`Campana.Tramas`). */
export function tramasParaElegir(tramas: readonly CampaignTramaItem[]): Campana['Tramas'] {
    return tramas.map((trama) => ({
        Id: trama.id,
        Nombre: trama.nombre,
        VisibleParaJugadores: trama.visibleParaJugadores,
        Subtramas: trama.subtramas.map((subtrama) => ({ Id: subtrama.id, Nombre: subtrama.nombre, VisibleParaJugadores: subtrama.visibleParaJugadores })),
    }));
}
