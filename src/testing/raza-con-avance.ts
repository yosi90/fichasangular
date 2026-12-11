/*
 * Datos simulados con la forma del contrato del avance por DG de un PNJ (`docs/publica/endpoints/catalogos.md`,
 * `Avance_dg` y `GET /razas/{id}/avance-dg/{dgs}`; fase 5, tanda 5b): la gárgola del *Manual de monstruos* (4 DG,
 * Mediana, VD 4), que avanza de 5 a 6 DG como Mediana y de 7 a 12 como Grande (estudio del avance, 3.3).
 */

export const ID_RAZA_CON_AVANCE = 417;

const MEDIANO = { Id: 5, Nombre: 'Mediano' };
const GRANDE = { Id: 6, Nombre: 'Grande' };

/** `Avance_dg` de la gárgola: sus DG sin avanzar y una opción por cada DG que puede tener. */
export function avanceDgGargolaApi(): any {
    const vd = (dgs: number) => (dgs <= 6 ? 4 + Math.floor((dgs - 4) / 2) : 7);
    return {
        Dgs_base: 4,
        Tamano_base: MEDIANO,
        Vd_base: 4,
        Rangos_dg: [{ Desde: 5, Hasta: 6, Tamano: MEDIANO }, { Desde: 7, Hasta: 12, Tamano: GRANDE }],
        Opciones: [5, 6, 7, 8, 9, 10, 11, 12].map((dgs) => ({ Dgs: dgs, Tamano: dgs <= 6 ? MEDIANO : GRANDE, Vd: vd(dgs) })),
    };
}

/** `RazaCompleta` de `GET /razas/{id}` (claves cortas del contrato) de la gárgola, con su `Avance_dg`. */
export function razaConAvanceApi(extra: any = {}): any {
    return {
        i: ID_RAZA_CON_AVANCE,
        n: 'Gárgola',
        m: { Fuerza: 4, Destreza: 4, Constitucion: 8, Inteligencia: -4, Sabiduria: 0, Carisma: -4 },
        aju: 5,
        ma: 'Manual de monstruos',
        o: true,
        t: { Id: 5, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0 },
        dg: { Cantidad: 4, Dado: 'd8', Tipo_criatura: 'Humanoide monstruoso', Ataque_base: 4, Dotes_extra: 2, Puntos_habilidad: 7 },
        tc: { Id: 9, Nombre: 'Humanoide monstruoso' },
        rac: [],
        sor: [],
        Solo_pnj: true,
        Vd: 4,
        Avance_dg: avanceDgGargolaApi(),
        Pg_adicionales: 0,
        ...extra,
    };
}

/** La gárgola a 12 DG (`GET /razas/{id}/avance-dg/12`): Grande, Fue +8, Des −2, Con +4, VD 7 y su `Avance`. */
export function razaAvanzadaApi(dgs = 12, extra: any = {}): any {
    const grande = dgs >= 7;
    return razaConAvanceApi({
        m: grande
            ? { Fuerza: 12, Destreza: 2, Constitucion: 12, Inteligencia: -4, Sabiduria: 0, Carisma: -4 }
            : { Fuerza: 4, Destreza: 4, Constitucion: 8, Inteligencia: -4, Sabiduria: 0, Carisma: -4 },
        t: grande ? { Id: 6, Nombre: 'Grande', Modificador: -1, Modificador_presa: 4 } : { Id: 5, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0 },
        dg: { Cantidad: dgs, Dado: 'd8', Tipo_criatura: 'Humanoide monstruoso', Ataque_base: dgs, Dotes_extra: 1 + Math.floor(dgs / 3), Puntos_habilidad: dgs + 3 },
        Vd: grande ? 7 : 4 + Math.floor((dgs - 4) / 2),
        Avance: {
            Dgs_base: 4,
            Dgs: dgs,
            Dgs_anadidos: dgs - 4,
            Pasos_tamano: grande ? 1 : 0,
            Tamano_base: MEDIANO,
            Vd_base: 4,
            Vd_doblado: false,
            Mejoras: [8, 12].filter((d) => d <= dgs),
            Caracteristicas: grande ? { Fuerza: 8, Destreza: -2, Constitucion: 4 } : { Fuerza: 0, Destreza: 0, Constitucion: 0 },
            Armadura_natural: grande ? 2 : 0,
        },
        ...extra,
    });
}

const ARMAS_GARGOLA = (garra: string, otro: string) => [
    { Id_arma_natural: 2, Arma_natural: 'Garra', Cantidad: 2, Dano: garra, Primaria: true, Texto: `2 garras ${garra}` },
    { Id_arma_natural: 1, Arma_natural: 'Mordisco', Cantidad: 1, Dano: otro, Primaria: false, Texto: `Mordisco ${otro} (ataque secundario)` },
];

/** La gárgola de la caché con lo que compara el bloque «Avance» del detalle del monstruo: salvaciones, armadura natural, espacio y armas. */
export function razaConAvanceDetalleApi(): any {
    return razaConAvanceApi({
        dg: { Cantidad: 4, Dado: 'd8', Tipo_criatura: 'Humanoide monstruoso', Ataque_base: 4, Dotes_extra: 2, Puntos_habilidad: 7, Fortaleza: 1, Reflejos: 4, Voluntad: 4 },
        t: { Id: 5, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0, Modificador_esconderse: 0 },
        ant: 4, esp: 5, alc: 5, Armas_naturales: ARMAS_GARGOLA('1d4', '1d6'),
    });
}

/** Esa gárgola a esos DG, como la da `GET /razas/417/avance-dg/{dgs}` en QA (Grande), con lo que se quiera cambiar de su `Avance`. */
export function razaAvanzadaDetalleApi(dgs = 12, avance: any = {}): any {
    const raw = razaAvanzadaApi(dgs, {
        t: { Id: 6, Nombre: 'Grande', Modificador: -1, Modificador_presa: 4, Modificador_esconderse: -4 },
        ant: 6, esp: 10, alc: 10, Armas_naturales: ARMAS_GARGOLA('1d6', '1d8'),
        dg: { Cantidad: dgs, Dado: 'd8', Tipo_criatura: 'Humanoide monstruoso', Ataque_base: dgs, Dotes_extra: 5, Puntos_habilidad: 15, Fortaleza: 4, Reflejos: 8, Voluntad: 8 },
    });
    return { ...raw, Avance: { ...raw.Avance, ...avance } };
}
