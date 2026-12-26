import { CampaignListItem } from 'src/app/interfaces/campaign-management';
import { toNullableText, toPositiveInt } from './normalizacion';

const PAPELES: readonly unknown[] = ['master', 'jugador'];
const ESTADOS: readonly unknown[] = ['activo', 'inactivo', 'expulsado'];

function unoDe<T>(valores: readonly unknown[], valor: unknown): T | null {
    const texto = `${valor ?? ''}`.trim().toLowerCase();
    return valores.includes(texto) ? texto as T : null;
}

/**
 * El resumen de una campaña de la cuenta: el de la API (`GET /usuarios/me/campanas`) y el de Firestore
 * (`private_users/{uid}/campaigns`, con su id en `idDocumento` por si no viene dentro).
 */
export function leerResumenCampana(raw: any, idDocumento?: string): CampaignListItem | null {
    const id = toPositiveInt(raw?.id ?? raw?.idCampana ?? raw?.IdCampana ?? raw?.Id ?? raw?.i ?? idDocumento);
    if (!id)
        return null;
    const detailRevision = toNullableText(raw?.detailRevision ?? raw?.DetailRevision);
    const comercioRevision = toNullableText(raw?.comercioRevision);
    return {
        id,
        nombre: toNullableText(raw?.nombre ?? raw?.Nombre ?? raw?.NombreCampana ?? raw?.n) ?? `Campaña ${id}`,
        campaignRole: unoDe(PAPELES, raw?.campaignRole ?? raw?.CampaignRole ?? raw?.role ?? raw?.Role ?? raw?.rolCampana ?? raw?.RolCampana),
        membershipStatus: unoDe(ESTADOS, raw?.membershipStatus ?? raw?.MembershipStatus ?? raw?.status ?? raw?.Status ?? raw?.memberStatus
            ?? raw?.MemberStatus ?? raw?.estado ?? raw?.Estado),
        ...(raw?.isOwner === true ? { isOwner: true } : {}),
        ...(detailRevision ? { detailRevision } : {}),
        ...(comercioRevision ? { comercioRevision } : {}),
    };
}
