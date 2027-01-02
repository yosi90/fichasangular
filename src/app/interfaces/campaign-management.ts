import { InvitacionEnviadaEspacio, SolicitudEspacio, TraspasoEspacio } from '../services/platform-spaces.service';

export type CampaignRoleCode = 'master' | 'jugador';
export type CampaignMembershipStatus = 'activo' | 'inactivo' | 'expulsado';
/** Cómo se entra en una campaña: solo por invitación o también por solicitud (Rol no ofrece la entrada abierta). */
export type CampaignEntryMode = 'invitacion' | 'solicitud';
export type CampaignRealtimeEventCode =
    | 'system.campaign_invitation_received'
    | 'system.campaign_invitation_resolved'
    | 'campaign.local_change';
export type CampaignRealtimeEventSource = 'remote' | 'local';

export interface CampaignRealtimeEvent {
    code: CampaignRealtimeEventCode;
    campaignId: number | null;
    conversationId: number | null;
    source: CampaignRealtimeEventSource;
}

export interface CampaignListItem {
    id: number;
    nombre: string;
    campaignRole: CampaignRoleCode | null;
    membershipStatus: CampaignMembershipStatus | null;
    isOwner?: boolean;
    /** La dirige la aventura y es de esta cuenta, que juega en ella: lleva su grupo, pero no lo del máster. */
    propietarioDeAventura?: boolean;
    detailRevision?: string | null;
    /** Cambia cuando cambia una población de la campaña que esta cuenta ve, dónde está el grupo o el día; `null`, no ve ninguna. */
    comercioRevision?: string | null;
}

export interface CampaignMemberItem {
    userId: string | null;
    uid: string;
    displayName: string | null;
    email: string | null;
    campaignRole: CampaignRoleCode;
    membershipStatus: CampaignMembershipStatus;
    isActive: boolean;
    addedAtUtc: string | null;
    addedByUserId: string | null;
}

export interface CampaignUserSearchResult {
    uid: string;
    displayName: string | null;
    photoThumbUrl: string | null;
}

/** El espacio de la plataforma que lleva la pertenencia de la campaña (`espacio` del detalle). */
export interface CampaignSpace {
    id: number;
    entrada: CampaignEntryMode;
}

/** `GET /campanas/{id}/entrada`: lo justo para pedir entrar en una campaña que admite solicitudes. */
export interface CampaignEntryInfo {
    idCampana: number;
    nombre: string;
    masterDisplayName: string | null;
    esMiembro: boolean;
    espacio: CampaignSpace | null;
}

export interface CampaignCreationPolicy {
    tiradaMinimaCaracteristica: number | null;
    nepMaximoPersonajeNuevo: number | null;
    maxTablasDadosCaracteristicas: number | null;
    permitirHomebrewGeneral: boolean;
    permitirVentajasDesventajas: boolean;
    permitirIgnorarRestriccionesAlineamiento: boolean;
    maxFuentesHomebrewGeneralesPorPersonaje: number | null;
    /**
     * La tienda del final de la creación (2026-10-26): comprar objetos mágicos del catálogo. Los tres son opcionales en la
     * web (sin ellos, todo permitido, como la política permisiva); el mapper de la API los rellena siempre.
     */
    permitirObjetosMagicos?: boolean;
    /** Configurar mejora, aptitudes especiales y material especial de armas, armaduras y munición. */
    permitirObjetosAMedida?: boolean;
    /** Lo que puede costar una sola pieza, en po; `null`, sin tope. */
    precioMaximoPorObjeto?: number | null;
    /** Copiar conjuros al libro en la tienda, pagándolos (2026-10-27); sin dato, sí. */
    permitirCopiarConjuros?: boolean;
    /** Cuántas veces se pueden tirar los PG al crear (1 = Manual del jugador, hasta 3); `null` o sin dato, 3. */
    maxTiradasPuntosGolpe?: number | null;
    /**
     * Si se pueden crear personajes de una clase de monstruo (la raza mutada que lleva una clase: los muertos vivientes de
     * *Libris Mortis*, pág. 31, «el DM puede permitir»; 2026-11-07); sin dato, sí. Con `false`, el alta da
     * `clase_de_monstruo_no_permitida`, salvo a un PNJ o al máster que se salta las reglas.
     */
    permitirClasesDeMonstruo?: boolean;
    /**
     * Si la subida de nivel deja reciclar una dote, un idioma, rangos de habilidad o conjuros conocidos (*Manual del
     * jugador II*, págs. 194-196; 2026-11-19); sin dato, sí. Con `false`, la subida da `reciclaje_no_permitido`, salvo a un PNJ.
     */
    permitirReciclaje?: boolean;
    /**
     * Si se pueden tomar niveles de sustitución al crear y al subir de nivel (*Races of Stone*, pág. 145: «si tu campaña
     * los usa»; 2026-11-22, R8); sin dato, sí. Con `false`, `niveles_sustitucion_no_permitidos`, salvo a un PNJ o al máster.
     */
    permitirNivelesSustitucion?: boolean;
    /**
     * Si al crear se pueden usar las puntuaciones fijas (de élite, corrientes o estándar) en vez de tirar (Guía del DM, pág. 169; fase 5
     * de personajes, tanda 4); sin dato, sí. Con `false`, `puntuaciones_fijas_no_permitidas`, salvo a un PNJ o al máster.
     */
    permitirPuntuacionesFijas?: boolean;
    /**
     * Si los personajes pueden pasar de NEP 20 (niveles épicos; Guía del DM, págs. 206-209; reglas épicas, tanda 1); sin
     * dato, sí. Con `false`, nada que gane un nivel o un DG deja a un PJ por encima de NEP 20
     * (`niveles_epicos_no_permitidos`), salvo a un PNJ o al máster.
     */
    permitirNivelesEpicos?: boolean;
    /**
     * Si se puede crear un personaje con una línea de sangre (*Arcanos desenterrados*, págs. 19-31); sin dato, sí. Con `false`,
     * `linea_de_sangre_no_permitida`, salvo a un PNJ o al máster; quien ya la tiene sigue subiendo con ella.
     */
    permitirLineasDeSangre?: boolean;
    /**
     * Si un personaje puede cambiar de especie (*Especies salvajes*, pág. 145; API 1.127.0). Al revés que las demás, sin dato,
     * no: `cambio_de_especie_no_permitido`, salvo a un PNJ o al máster.
     */
    permitirCambioDeEspecie?: boolean;
    /**
     * Si en las sesiones se compra en el catálogo entero además de en las poblaciones de la campaña (API 1.104.0); sin
     * dato, sí. Con `false`, un jugador solo compra y vende donde está el grupo (`solo_en_poblaciones`).
     */
    permitirTiendaGeneral?: boolean;
    /**
     * Los manuales (`Manual.Id`) de los que puede salir lo del personaje; `null` o sin dato, cualquiera. Lo que no tiene
     * manual no cuenta (`services/utils/manuales-campana.ts`; `400 manual_no_admitido`). Con las dos que siguen, API 1.106.0.
     */
    manualesAdmitidos?: number[] | null;
    /** El NEP con el que se empieza, ni más ni menos (`400 nep_inicial_no_cumplido`); `null` o sin dato, el que se quiera. */
    nepInicialPersonajeNuevo?: number | null;
    /** Con cuánto dinero se empieza, en po, en vez de lo de su clase o su nivel (`400 dinero_inicial_no_valido`); `null` o sin dato, lo suyo. */
    dineroInicialPersonajeNuevo?: number | null;
}

/**
 * La parte de la política que decide qué se puede comprar u obtener en la tienda (`politicaCompra` de
 * `GET /personajes/{id}`, desde el 2026-11-12): la que comprueba la API en la compra de la creación y en la de una sesión.
 * Con `permitirIgnorarRestriccionesAlineamiento` (2026-11-13): si deja saltarse una regla de alineamiento al corregir; con
 * `permitirReciclaje` (2026-11-19): si la subida de nivel deja reciclar; con `permitirNivelesEpicos` (reglas épicas,
 * tanda 1): si la subida puede pasar de NEP 20.
 */
export type CampaignPurchasePolicy = Required<Pick<CampaignCreationPolicy,
    'permitirHomebrewGeneral' | 'maxFuentesHomebrewGeneralesPorPersonaje' | 'permitirObjetosMagicos' | 'permitirObjetosAMedida'
    | 'precioMaximoPorObjeto' | 'permitirCopiarConjuros'>>
    & Partial<Pick<CampaignCreationPolicy, 'permitirIgnorarRestriccionesAlineamiento' | 'permitirReciclaje' | 'permitirNivelesSustitucion'
        | 'permitirNivelesEpicos' | 'permitirCambioDeEspecie' | 'permitirTiendaGeneral' | 'manualesAdmitidos'>>
    & {
        /** Los que ya usa el personaje: lo suyo le vale aunque su campaña no los admita; `null` si admite cualquiera. */
        manualesQueUsa?: number[] | null;
    };

export interface CreateCampaignInput {
    nombre: string;
    politicaCreacion?: Partial<CampaignCreationPolicy> | null;
}

export interface UpdateCampaignInput {
    nombre?: string;
    politicaCreacion?: Partial<CampaignCreationPolicy> | null;
}

export interface CreateCampaignTramaInput {
    nombre: string;
    visibleParaJugadores: boolean;
}

export interface UpdateCampaignTramaInput {
    nombre?: string;
    visibleParaJugadores?: boolean;
}

export interface CreateCampaignSubtramaInput {
    nombre: string;
    visibleParaJugadores: boolean;
}

export interface UpdateCampaignSubtramaInput {
    nombre?: string;
    visibleParaJugadores?: boolean;
}

export interface CampaignSubtramaItem {
    id: number;
    nombre: string;
    visibleParaJugadores: boolean;
}

export interface CampaignTramaItem {
    id: number;
    nombre: string;
    visibleParaJugadores: boolean;
    subtramas: CampaignSubtramaItem[];
}

/** Con qué va la campaña en otra web de Yosiftware (`enlace`): su clave y el id que le da ella. */
export interface CampaignLink {
    servicio: string;
    id: string;
}

export interface CampaignDetailViewModel {
    campaign: CampaignListItem;
    /** `aventura`: la dirige otra web (la del `enlace`) y sus personajes le dan permiso para apuntar en su ficha. */
    tipo?: 'master' | 'aventura';
    enlace?: CampaignLink | null;
    archivada?: boolean;
    ownerUid: string | null;
    ownerDisplayName: string | null;
    activeMasterUid: string | null;
    activeMasterDisplayName: string | null;
    espacio: CampaignSpace | null;
    politicaCreacion: CampaignCreationPolicy;
    members: CampaignMemberItem[];
    /** Solo para el máster, de la plataforma: invitaciones y solicitudes pendientes. */
    pendingInvitations: InvitacionEnviadaEspacio[];
    joinRequests: SolicitudEspacio[];
    /** El traspaso pendiente, para el máster que lo ofrece y para quien lo recibe. */
    pendingTransfer: TraspasoEspacio | null;
    includeInactiveMembers: boolean;
    tramas: CampaignTramaItem[];
    loadingInvitations: boolean;
    loadingMembers: boolean;
    loadingTramas: boolean;
}
