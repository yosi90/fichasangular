import { TipoPersonaje } from "src/app/services/utils/tipo-personaje";
import { RazaSimple } from "./raza-simple";
import { Id_nombre } from "../genericas";

/** De dónde sale el ajuste de nivel de un cuerpo aparte: de su raza, del que tenía antes o no lleva. */
export type AjusteDelCuerpo = 'cuerpo' | 'origen' | 'ninguno';

/** El cuerpo de quien no tiene el de su raza (`cuerpo` de la ficha: la forma de `ra`; en el motor, la raza del catálogo). */
export interface CuerpoAparte extends RazaSimple {
    Ajuste_de: AjusteDelCuerpo;
    /** Cómo lo consiguió (*Reencarnar*). */
    Via: { Clave: string; Nombre: string; } | null;
}

export interface PersonajeSimple {
    Id: number;
    Nombre: string;
    ownerUid?: string | null;
    ownerDisplayName?: string | null;
    campaignId?: number | null;
    campaignName?: string | null;
    accessReason?: 'owner' | 'campaign_public' | 'campaign_master' | null;
    visible_otros_usuarios?: boolean;
    Id_region?: number;
    Region?: { Id: number; Nombre: string; } | null;
    Raza: RazaSimple;
    /** La raza base de una raza mutada: en la ficha, `rb` de la API; en la creación, la elegida. */
    RazaBase?: Id_nombre | null;
    /** Su cuerpo, solo si no es el de su raza (`utils/cuerpo.ts`): entero en la ficha. */
    Cuerpo?: CuerpoAparte | null;
    /** Lo mismo en los listados, que solo dan cuál es. */
    CuerpoListado?: Id_nombre | null;
    Clases: string;
    Personalidad: string;
    Contexto: string;
    Campana: string;
    Trama: string;
    Subtrama: string;
    Archivado: boolean;
    /** `false` si el personaje es homebrew (`oficial` de la proyección privada, `o` del detalle); sin el dato, `null`. */
    oficial?: boolean | null;
    /** PJ o PNJ (`tipo`; `Tipo` en `listado-personajes`). En la creación, `null` hasta elegir qué se crea. */
    tipo?: TipoPersonaje | null;
    /** El NEP de un PJ que dan los listados (`nep`); `null` en una edad sin ajuste. */
    nep?: number | null;
    /** El VD orientativo de un PNJ (`vd`); `null` en un PJ. */
    vd?: number | null;
    /** El nombre de su categoría de edad («Cría»; `categoriaEdad` o `Categoria_edad`); `null` si su raza no tiene edades. */
    categoriaEdad?: string | null;
}
