import { FormacionIncarnumDto } from 'src/app/interfaces/incarnum';
import { fusionApi } from 'src/testing/incarnum';
import {
    EntradaIncarnumBorrador,
    calcularIncarnumBorrador,
    capacidadesDeFormacion,
    clasesObjetivoAumentoMoldeador,
    filaDeMoldeadoRacial,
    validarFormacionIncarnum,
} from './incarnum';
import { normalizarCapacidadEsencia, normalizarChakra, normalizarFusion, normalizarRacialMoldeado, normalizarPersonajeIncarnum } from './incarnum-mapper';

/*
 * El moldeado racial (M6 y M7 del estudio de los monstruos de Incarnum: el dragón de incarnum por su categoría de edad y el
 * gigante totémico, con una fila para todas) y el chakra que pide Constitución (H2), como la API 1.30.0.
 */

const TABLA = [
    { Capacidad: 1, Incremento_cada: null, Nivel_maximo: 5, Nivel_minimo: 1 },
    { Capacidad: 2, Incremento_cada: null, Nivel_maximo: 11, Nivel_minimo: 6 },
    { Capacidad: 3, Incremento_cada: null, Nivel_maximo: 17, Nivel_minimo: 12 },
].map(normalizarCapacidadEsencia);

const CORONILLA = { Id: 34, Nombre: 'Coronilla', Nombre_original: 'Crown', Traducido: true };
const FRENTE = { Id: 38, Nombre: 'Frente', Nombre_original: 'Brow', Traducido: true };
const TOTEM = { Id: 44, Nombre: 'Tótem', Nombre_original: 'Totem', Traducido: true };
const ALMA = { Id: 43, Nombre: 'Alma', Nombre_original: 'Soul', Traducido: true };

/** El moldeado del dragón de incarnum: joven adulto (2 crisoles, Coronilla) y adulto (3, Coronilla y Frente). */
const DRAGON = normalizarRacialMoldeado({
    Lista: { Id: 406, Nombre: 'Nacido del alma' },
    Caracteristica_cd: { Id: 3, Nombre: 'Constitución' },
    Caracteristica_fusiones: { Id: 3, Nombre: 'Constitución' },
    Limitado_por_alineamiento: false,
    Filas: [
        { Categoria_edad: { Id: 5, Nombre: 'Joven adulto' }, Fusiones: 2, Vinculos: 1, Esencia: 2, Nivel_moldeador: 10, Capacidad: 2,
            Chakras: [{ ...CORONILLA, Capacidad_bono: 0 }] },
        { Categoria_edad: { Id: 6, Nombre: 'Adulto' }, Fusiones: 3, Vinculos: 1, Esencia: 4, Nivel_moldeador: 12, Capacidad: 3,
            Chakras: [{ ...CORONILLA, Capacidad_bono: 0 }, { ...FRENTE, Capacidad_bono: 0 }] },
    ],
})!;

/** El del gigante totémico: una fila para todas, sin nivel ni capacidad propios, con el tótem a +1. */
const GIGANTE = normalizarRacialMoldeado({
    Lista: { Id: 407, Nombre: 'Totemista' },
    Caracteristica_cd: { Id: 3, Nombre: 'Constitución' },
    Caracteristica_fusiones: { Id: 3, Nombre: 'Constitución' },
    Limitado_por_alineamiento: false,
    Filas: [{ Categoria_edad: null, Fusiones: 2, Vinculos: 1, Esencia: 0, Nivel_moldeador: null, Capacidad: null,
        Chakras: [{ ...TOTEM, Capacidad_bono: 1 }] }],
})!;

const DRAGON_RACIAL = { id: 36120, nombre: 'Moldear crisoles de almas (dragón de incarnum)', esencia: null, moldeado: DRAGON };
const GIGANTE_RACIAL = { id: 36112, nombre: 'Crisoles de almas (gigante totémico)', esencia: null, moldeado: GIGANTE };

function entrada(cambios: Partial<EntradaIncarnumBorrador> = {}): EntradaIncarnumBorrador {
    return {
        clases: [],
        dotes: [],
        raciales: [DRAGON_RACIAL],
        especiales: [],
        puntuaciones: { fuerza: 20, destreza: 10, constitucion: 18, inteligencia: 12, sabiduria: 12, carisma: 12 },
        idCategoriaEdad: 6,
        dgsRaciales: 15,
        nivelPersonaje: 15,
        capacidad: TABLA,
        ...cambios,
    };
}

const FUSIONES = [
    normalizarFusion(fusionApi({ Id: 284, Nombre: 'Yelmo de cristal', Clases: [{ Id: 406, Nombre: 'Nacido del alma' }],
        Chakras: [{ ...CORONILLA, Ocupa: true, Vinculo: true }] })),
    normalizarFusion(fusionApi({ Id: 290, Nombre: 'Máscara de la verdad', Clases: [{ Id: 406, Nombre: 'Nacido del alma' }],
        Chakras: [{ ...FRENTE, Ocupa: true, Vinculo: true }] })),
    normalizarFusion(fusionApi({ Id: 300, Nombre: 'Llama del alma', Clases: [{ Id: 406, Nombre: 'Nacido del alma' }],
        Chakras: [{ ...ALMA, Ocupa: true, Vinculo: true }] })),
];
const ALINEAMIENTO = { actitudes: [], descriptoresSinAlineamiento: [] };

describe('incarnum: el moldeado racial y el chakra que pide Constitución', () => {
    it('la fila del moldeado racial: la de su categoría de edad o, sin ella, la de todas', () => {
        expect(filaDeMoldeadoRacial(DRAGON, 6)?.Fusiones).toBe(3);
        expect(filaDeMoldeadoRacial(DRAGON, 4)).toBeNull();
        expect(filaDeMoldeadoRacial(DRAGON, null)).toBeNull();
        expect(filaDeMoldeadoRacial(GIGANTE, 6)?.Fusiones).toBe(2);
        expect(filaDeMoldeadoRacial(GIGANTE, null)?.Fusiones).toBe(2);
    });

    it('el dragón adulto moldea como una clase con la fila de su edad: crisoles, vínculos, esencia, nivel, capacidad y chakras', () => {
        const bloque = calcularIncarnumBorrador(entrada())!;
        expect(bloque.clases.length).toBe(1);
        const dragon = bloque.clases[0];
        expect(dragon.origen).toBe('racial');
        expect(dragon.categoriaEdad).toEqual({ id: 6, nombre: 'Adulto' });
        expect([dragon.fusionesMaximas, dragon.vinculos, dragon.nivelMoldeador, dragon.capacidadFusiones]).toEqual([3, 1, 12, 3]);
        expect(dragon.chakrasAbiertos.map((c) => c.nombre)).toEqual(['Coronilla', 'Frente']);
        expect(dragon.lista).toEqual({ id: 406, nombre: 'Nacido del alma' });
        expect(dragon.cd?.base).toBe(14);
        expect(bloque.reserva.desglose).toEqual([{ tipo: 'racial', origen: DRAGON_RACIAL.nombre, valor: 4 }]);
        // Una categoría de edad sin fila (y sin la de todas): no moldea.
        expect(calcularIncarnumBorrador(entrada({ idCategoriaEdad: 4 }))).toBeNull();
    });

    it('el gigante totémico: sus DG raciales de nivel, la capacidad básica y el tótem a +1', () => {
        const bloque = calcularIncarnumBorrador(entrada({ raciales: [GIGANTE_RACIAL], idCategoriaEdad: null, dgsRaciales: 13, nivelPersonaje: 13 }))!;
        const gigante = bloque.clases[0];
        expect([gigante.nivelMoldeador, gigante.capacidadFusiones, gigante.fusionesMaximas]).toEqual([13, 3, 2]);
        expect(gigante.capacidadChakras).toEqual([{ chakra: { id: 44, nombre: 'Tótem', nombreOriginal: 'Totem', traducido: true }, capacidad: 4 }]);
        expect(bloque.reserva.total).toBe(0);
    });

    it('la formación con idRacial cuenta los crisoles del racial y da su fusión con `racial`', () => {
        const bloque = calcularIncarnumBorrador(entrada())!;
        const formacion: FormacionIncarnumDto = {
            fusiones: [{ idFusion: 284, idRacial: 36120, idChakra: 34, idChakraVinculo: 34, esencia: 3 }],
            receptaculos: [],
        };
        expect(validarFormacionIncarnum(formacion, bloque, FUSIONES, ALINEAMIENTO)).toBeNull();
        expect(capacidadesDeFormacion(bloque, formacion.fusiones, FUSIONES).bases).toEqual([3]);
        const conFormacion = calcularIncarnumBorrador(entrada({ formacion, fusiones: FUSIONES }))!;
        expect(conFormacion.formacion?.fusiones[0].clase).toBeNull();
        expect(conFormacion.formacion?.fusiones[0].racial).toEqual({ id: 36120, nombre: DRAGON_RACIAL.nombre });
        expect(conFormacion.formacion?.fusiones[0].nivelMoldeador).toBe(12);
        // Un racial que no moldea en el personaje, o la clase con el id del racial: no es suyo.
        const ajeno = validarFormacionIncarnum({ ...formacion, fusiones: [{ ...formacion.fusiones[0], idRacial: 99 }] }, bloque, FUSIONES, ALINEAMIENTO);
        expect([ajeno?.code, ajeno?.field]).toEqual(['clase_sin_moldeado', 'incarnum.fusiones[0].idRacial']);
        const comoClase = validarFormacionIncarnum(
            { ...formacion, fusiones: [{ idFusion: 284, idClase: 36120, idChakra: 34, esencia: 0 }] }, bloque, FUSIONES, ALINEAMIENTO);
        expect([comoClase?.code, comoClase?.field]).toEqual(['clase_sin_moldeado', 'incarnum.fusiones[0].idClase']);
    });

    it('sus crisoles y sus vínculos tienen su propio tope, aparte de los de sus clases', () => {
        const bloque = calcularIncarnumBorrador(entrada({ idCategoriaEdad: 5 }))!;
        const dos = validarFormacionIncarnum({
            fusiones: [
                { idFusion: 284, idRacial: 36120, idChakra: 34, idChakraVinculo: 34, esencia: 0 },
                { idFusion: 290, idRacial: 36120, idChakra: 38, idChakraVinculo: 38, esencia: 0 },
            ],
            receptaculos: [],
        }, bloque, FUSIONES, ALINEAMIENTO);
        // Joven adulto: la Frente aún no está abierta para vincular.
        expect(dos?.code).toBe('chakra_cerrado');
    });

    it('el racial no recibe aumentos de clase moldeadora', () => {
        const bloque = calcularIncarnumBorrador(entrada())!;
        expect(clasesObjetivoAumentoMoldeador(bloque, 1)).toEqual([]);
    });

    it('sin Constitución, el chakra del alma no está: ni se abre ni se ocupa (chakra_no_valido)', () => {
        const alma = { id: 43, nombre: 'Alma', nombreOriginal: 'Soul', traducido: true };
        const conAlma = normalizarRacialMoldeado({ ...GIGANTE, Filas: [{ ...GIGANTE.Filas[0], Chakras: [{ ...ALMA, Capacidad_bono: 0 }] }] })!;
        const base = entrada({ raciales: [{ ...GIGANTE_RACIAL, moldeado: conAlma }], idCategoriaEdad: null, dgsRaciales: 13, chakrasConConstitucion: [alma] });
        const conConstitucion = calcularIncarnumBorrador(base)!;
        expect(conConstitucion.chakrasNoDisponibles).toEqual([]);
        expect(conConstitucion.clases[0].chakrasAbiertos.map((c) => c.id)).toEqual([43]);
        const sin = calcularIncarnumBorrador({ ...base, sinConstitucion: true })!;
        expect(sin.chakrasNoDisponibles).toEqual([alma]);
        expect(sin.clases[0].chakrasAbiertos).toEqual([]);
        const fallo = validarFormacionIncarnum(
            { fusiones: [{ idFusion: 300, idRacial: 36112, idChakra: 43, esencia: 0 }], receptaculos: [] }, sin,
            [normalizarFusion(fusionApi({ Id: 300, Nombre: 'Llama del alma', Clases: [{ Id: 407, Nombre: 'Totemista' }],
                Chakras: [{ ...ALMA, Ocupa: true, Vinculo: true }] }))],
            ALINEAMIENTO);
        expect([fallo?.code, fallo?.field]).toEqual(['chakra_no_valido', 'incarnum.fusiones[0].idChakra']);
    });

    it('los mappers: el moldeado racial, Requiere_constitucion y la ficha con origen, categoría de edad y chakrasNoDisponibles', () => {
        expect(normalizarRacialMoldeado(null)).toBeNull();
        expect(normalizarRacialMoldeado({ Lista: null })).toBeNull();
        expect(GIGANTE.Filas[0]).toEqual(jasmine.objectContaining({ Categoria_edad: null, Nivel_moldeador: null, Capacidad: null }));
        expect(normalizarChakra({ ...ALMA, Requiere_constitucion: true }).Requiere_constitucion).toBeTrue();
        expect(normalizarChakra(ALMA).Requiere_constitucion).toBeFalse();
        const ficha = normalizarPersonajeIncarnum({
            reserva: { total: 4, desglose: [] }, capacidad: { basica: 3, modificadores: [] },
            clases: [{ id: 36120, nombre: 'Dragón', origen: 'racial', categoriaEdad: { id: 6, nombre: 'Adulto' } }, { id: 3, nombre: 'Totemista' }],
            chakrasNoDisponibles: [{ id: 43, nombre: 'Alma' }],
            formacion: { fusiones: [{ fusion: { id: 284, nombre: 'Yelmo' }, clase: null, racial: { id: 36120, nombre: 'Dragón' } }], esenciaInvertida: 0 },
        })!;
        expect(ficha.clases.map((c) => [c.origen, c.categoriaEdad?.nombre ?? null])).toEqual([['racial', 'Adulto'], ['clase', null]]);
        expect(ficha.chakrasNoDisponibles?.map((c) => c.id)).toEqual([43]);
        expect(ficha.formacion?.fusiones[0].racial).toEqual({ id: 36120, nombre: 'Dragón' });
    });
});
