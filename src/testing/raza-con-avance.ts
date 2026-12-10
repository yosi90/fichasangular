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
export function razaAvanzadaApi(dgs = 12): any {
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
        },
    });
}
