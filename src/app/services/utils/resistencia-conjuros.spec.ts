import { RcFormulaDato } from 'src/app/interfaces/resistencia-conjuros';
import { baseApi, claseDeMonstruoApi, ENGENDRO_VAMPIRICO, guerreroApi, razaDeMonstruoSobreApi } from 'src/testing/clases-de-monstruo-api';
import { crearDetalleApi } from 'src/testing/personaje-detalle-api';
import { normalizeClase } from '../clase.service';
import { NuevoPersonajeService } from '../nuevo-personaje.service';
import { PersonajeService } from '../personaje.service';
import { normalizeRacial } from './racial-mapper';
import { normalizeRazaApi } from './raza-mapper';
import {
    calcularResistenciaConjuros, cifraDeRc, datosDeRc, filasDeCambioDeRc, filasDeResistenciaConjuros, fraseDeRc, medidasDelPersonaje,
    MedidasDelPersonaje, normalizarRcFormulas, rcDeLaRaza, rcDeLosRasgos, rcFija,
} from './resistencia-conjuros';
import { cuerpoDeRcFormulas, filaRcNueva, filasDeRcFormulas, problemaDeFilaRc } from './resistencia-conjuros-formulario';

// Los mismos casos que `tests/test_resistencia_conjuros.py` de la API.
const fila = (Base = 0, Por: string | null = null, extra: Record<string, unknown> = {}): RcFormulaDato => normalizarRcFormulas([{ Tipo: 'conjuros', Base, Por, ...extra }])[0];
const MEDIDAS: MedidasDelPersonaje = { dg: 8, nivel_de_clase: 6, nivel_de_personaje: 8, vd: 5, clase_racial: 0, dg_clase_racial: 0 };
const mod = (nombre: string) => nombre === 'Carisma' ? 3 : 0;
const totales = (filas: RcFormulaDato[], dotes: Array<{ origen: string; valor: number; }> = [], medidas = MEDIDAS) =>
    calcularResistenciaConjuros(filas.map((f, i) => ({ origen: `F${i}`, filas: [f] })), medidas, mod, dotes);
const CARISMA = { Id: 6, Nombre: 'Carisma' };

describe('resistencia-conjuros: la cifra', () => {
    it('las fórmulas de los libros', () => {
        const casos: Array<[RcFormulaDato, number]> = [
            [fila(18), 18], [fila(11, 'nivel_de_clase'), 17], [fila(10, 'dg', { Maximo: 15 }), 15],
            [fila(12, 'nivel_de_personaje', { Cada: 3 }), 14], [fila(20, 'nivel_de_personaje', { Por_encima_de: 10 }), 20],
            [fila(0, 'dg', { Veces: 5 }), 40], [fila(10, null, { Caracteristica: CARISMA }), 13], [fila(13, 'vd'), 18],
            [fila(2, 'dg', { Minimo: 12 }), 12],
        ];
        casos.forEach(([f, espera]) => expect(cifraDeRc(f, MEDIDAS, mod)).withContext(fraseDeRc(f)).toBe(espera));
    });

    it('el nivel de clase no cuenta la clase de su raza', () => {
        expect(medidasDelPersonaje([{ nivel: 4, dgs: 4, deRaza: false }, { nivel: 2, dgs: 0, deRaza: true }], { dg: 4, nivel: 6, vd: 6 }))
            .toEqual({ dg: 4, nivel_de_clase: 4, nivel_de_personaje: 6, vd: 6, clase_racial: 2, dg_clase_racial: 0 });
    });

    it('cuenta la mejor y las dotes se suman, pero no dan una a quien no la tiene', () => {
        const mejorada = [{ origen: 'Resistencia a conjuros mejorada', valor: 2 }];
        expect(totales([fila(14), fila(11, 'nivel_de_clase')], mejorada)).toEqual([
            { tipo: 'conjuros', total: 19, condicion: null, partes: [{ origen: 'F1', valor: 17 }, mejorada[0]] }]);
        expect(totales([], mejorada)).toEqual([]);
    });

    it('la que se suma a la que ya tiene, con su mínimo', () => {
        const dracoliche = fila(3, null, { Suma: true, Minimo: 16 });
        expect([[dracoliche], [fila(5), dracoliche], [fila(20), dracoliche]].map((f) => totales(f)![0].total)).toEqual([16, 16, 23]);
        expect(totales([fila(3, null, { Suma: true })])).toEqual([]);
    });

    it('con una condición solo si mejora la de siempre, y a poderes aparte', () => {
        expect(totales([fila(22), fila(27, null, { Condicion: 'contra energía positiva' }), fila(20, null, { Condicion: 'a oscuras' }),
            fila(5, 'dg', { Tipo: 'poderes' })])!.map((r) => [r.tipo, r.total, r.condicion]))
            .toEqual([['conjuros', 22, null], ['conjuros', 27, 'contra energía positiva'], ['poderes', 13, null]]);
    });

    it('por tramos de DG', () => {
        const tramos = [fila(18, 'vd', { Dg_hasta: 6 }), fila(18, 'vd', { Dg_desde: 7, Dg_hasta: 15 }), fila(40, null, { Dg_desde: 16 })];
        expect(totales(tramos)![0].total).toBe(23);
        // Sin saber el VD (un PNJ), no se inventa; con los DG de un tramo que no lo usa, sí.
        expect(totales(tramos, [], { ...MEDIDAS, vd: null })).toBeNull();
        expect(totales(tramos, [], { ...MEDIDAS, vd: null, dg: 16 })![0].total).toBe(40);
    });

    it('el texto que es una cifra, los rasgos una vez y la edad de un dragón antes que las filas de su raza', () => {
        const rasgo = normalizeRacial({ Id: 1, Nombre: 'RC', Resistencia_conjuros: '16' });
        expect(rcDeLosRasgos([rasgo, rasgo])).toEqual([{ origen: 'RC', filas: [fila(16)] }]);
        expect(rcFija('11 + nivel de clase')).toEqual([]);
        const raza: any = { Nombre: 'Dragón', Resistencia_magica: '21', Rc_formulas: [fila(11, 'dg')], Paso_edad: null };
        expect(rcDeLaRaza(raza).filas).toEqual([fila(11, 'dg')]);
        expect(rcDeLaRaza({ ...raza, Paso_edad: { Id: 1 } }).filas).toEqual([fila(21)]);
        // Con una mutada que se queda con la de su base, el origen es la base.
        expect(rcDeLaRaza(raza, { Nombre: 'Base', Resistencia_magica: '21' }).origen).toBe('Base');
        expect(rcDeLaRaza(raza, { Nombre: 'Base', Resistencia_magica: '' }).origen).toBe('Dragón');
    });
});

describe('resistencia-conjuros: cómo se enseña', () => {
    it('las frases del detalle', () => {
        const casos: Array<[RcFormulaDato, string]> = [
            [fila(18), '18'], [fila(11, 'nivel_de_clase'), '11 + nivel de clase'], [fila(10, 'dg', { Maximo: 25 }), '10 + DG, 25 como mucho'],
            [fila(12, 'nivel_de_personaje', { Cada: 3 }), '12 + 1 por cada 3 niveles de personaje'],
            [fila(20, 'nivel_de_personaje', { Por_encima_de: 10 }), '20 + 1 por cada nivel de personaje por encima de 10'],
            [fila(0, 'dg', { Veces: 5 }), '5 × DG'], [fila(-2, 'dg'), 'DG − 2'],
            [fila(10, null, { Caracteristica: CARISMA }), '10 + modificador de Carisma'],
            [fila(3, null, { Suma: true, Minimo: 16 }), '+3 a la que tenga, 16 como mínimo'],
            [fila(27, null, { Condicion: 'contra energía positiva' }), '27 (contra energía positiva)'],
            [fila(18, 'vd', { Dg_desde: 7, Dg_hasta: 15 }), '18 + VD de la criatura base (de 7 a 15 DG)'],
            [fila(18, null, { Dg_hasta: 6 }), '18 (hasta 6 DG)'], [fila(40, null, { Dg_desde: 16, Condicion: 'a oscuras' }), '40 (desde 16 DG, a oscuras)'],
        ];
        casos.forEach(([f, espera]) => expect(fraseDeRc(f)).toBe(espera));
    });

    it('el dato del detalle: sus filas por tipo o, sin ellas, su texto', () => {
        expect(datosDeRc([], '11 + nivel')).toEqual([{ etiqueta: 'Resistencia a conjuros', valor: '11 + nivel' }]);
        expect(datosDeRc([fila(18), fila(22, null, { Condicion: 'a oscuras' }), fila(5, 'dg', { Tipo: 'poderes' })], 'lo que diga')).toEqual([
            { etiqueta: 'Resistencia a conjuros', valor: '18; 22 (a oscuras)' }, { etiqueta: 'Resistencia a poderes', valor: '5 + DG' }]);
    });

    it('en la ficha, la cifra de la API; sin ella, el texto guardado', () => {
        const svc = new PersonajeService({ currentUser: null } as any, {} as any);
        const guardada = { resistenciasConjuros: [{ rc: '11 + nivel de clase', origen: 'Drow' }] };
        const con = svc.fichaDeApi(crearDetalleApi({ ...guardada, resistenciaConjurosTotal: [
            { tipo: 'conjuros', total: 19, condicion: null, partes: [{ origen: 'Drow', valor: 17 }, { origen: 'Resistencia a conjuros mejorada', valor: 2 }] }] }));
        expect(filasDeResistenciaConjuros(con)).toEqual([{ tipo: 'conjuros', nombre: 'Resistencia a conjuros', valor: '19', condicion: '',
            origen: 'Drow 17, Resistencia a conjuros mejorada 2' }]);
        expect(filasDeResistenciaConjuros({ ResistenciaConjurosTotal: [], Rcs: [{ Modificador: '11 + nivel', Origen: 'Drow' }] }).map((f) => f.valor)).toEqual(['11 + nivel']);
        expect(filasDeResistenciaConjuros({ ResistenciaConjurosTotal: null, Rcs: [] })).toEqual([]);
    });

    it('la fila de «Lo que cambia», solo si cambia y se sabe', () => {
        const con = (total: number) => ({ ResistenciaConjurosTotal: [{ tipo: 'conjuros' as const, total, condicion: null, partes: [] }] });
        expect(filasDeCambioDeRc(con(12), con(13))).toEqual([{ que: 'Resistencia a conjuros', antes: '12', ahora: '13' }]);
        expect(filasDeCambioDeRc({ ResistenciaConjurosTotal: [] }, con(13))[0].antes).toBe('—');
        expect([filasDeCambioDeRc(con(12), con(12)), filasDeCambioDeRc(con(12), { ResistenciaConjurosTotal: null })]).toEqual([[], []]);
    });
});

describe('resistencia-conjuros: el formulario', () => {
    it('las filas van y vuelven sin tocarlas, también con lo que falta en la RTDB', () => {
        const datos = [fila(11, 'nivel_de_clase'), fila(3, null, { Suma: true, Minimo: 16 }),
            fila(5, 'dg', { Tipo: 'poderes', Veces: 2, Cada: 3, Por_encima_de: 1, Caracteristica: CARISMA, Maximo: 40, Dg_desde: 7, Dg_hasta: 15, Condicion: 'a oscuras' })];
        const defecto = { tipo: 'conjuros', por: null, veces: 1, cada: 1, por_encima_de: 0, id_caracteristica: null, minimo: null, maximo: null,
            dg_desde: null, dg_hasta: null, suma: false, condicion: null };
        expect(cuerpoDeRcFormulas(filasDeRcFormulas(datos))).toEqual([
            { ...defecto, base: 11, por: 'nivel_de_clase' }, { ...defecto, base: 3, suma: true, minimo: 16 },
            { tipo: 'poderes', base: 5, por: 'dg', veces: 2, cada: 3, por_encima_de: 1, id_caracteristica: 6, minimo: null, maximo: 40,
                dg_desde: 7, dg_hasta: 15, suma: false, condicion: 'a oscuras' }] as any);
    });

    it('sin nada que la haga crecer, los campos del crecimiento vuelven a su defecto', () => {
        expect(cuerpoDeRcFormulas([{ ...filaRcNueva(1), base: 18, veces: 4, cada: 2, porEncimaDe: 3 }])[0])
            .toEqual(jasmine.objectContaining({ por: null, veces: 1, cada: 1, por_encima_de: 0 }));
    });

    it('lo que rechaza la API', () => {
        const problema = (cambio: object) => problemaDeFilaRc({ ...filaRcNueva(1), base: 10, ...cambio });
        expect(problema({})).toBeNull();
        expect(problema({ base: null })).toBe('Escribe la cifra.');
        expect(problema({ base: null, por: 'dg' })).toBeNull();
        [{ base: 101 }, { minimo: -1 }, { minimo: 9, maximo: 5 }, { dgDesde: 9, dgHasta: 5 }, { por: 'dg', cada: 0 }, { condicion: 'x'.repeat(201) }]
            .forEach((cambio) => expect(problema(cambio)).withContext(JSON.stringify(cambio)).not.toBeNull());
    });
});

describe('resistencia-conjuros: la creación y las sesiones', () => {
    const guerrero = normalizeClase(guerreroApi());
    const DROW = { ...baseApi('humano'), i: 700, n: 'Drow', rc: '11 + nivel de clase', Rc_formulas: [{ Tipo: 'conjuros', Base: 11, Suma: false, Por: 'nivel_de_clase', Veces: 1, Cada: 1, Por_encima_de: 0 }] };

    function crear(raza: any, base: any = null): NuevoPersonajeService {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoClases([guerrero, normalizeClase(claseDeMonstruoApi(ENGENDRO_VAMPIRICO))]);
        expect(svc.seleccionarRaza(normalizeRazaApi(raza), base ? normalizeRazaApi(base) : null)).toBeTrue();
        svc.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 11, Carisma: 10 });
        return svc;
    }
    const cifras = (svc: NuevoPersonajeService) => svc.PersonajeCreacion.ResistenciaConjurosTotal?.map((r) => [r.total, r.partes.map((p) => p.origen).join()]);

    it('el drow la sube con sus niveles de clase, y al perder uno baja sin tocar el motor', () => {
        const svc = crear(DROW);
        svc.aplicarSiguienteNivelClase(guerrero);
        expect(cifras(svc)).toEqual([[12, 'Drow']]);
        svc.aplicarSiguienteNivelClase(guerrero);
        expect(cifras(svc)).toEqual([[13, 'Drow']]);
        const { antes, despues } = svc.resistenciaConjurosAlPerder({ idClase: guerrero.Id });
        expect(filasDeCambioDeRc(antes, despues)).toEqual([{ que: 'Resistencia a conjuros', antes: '13', ahora: '12' }]);
        expect(svc.PersonajeCreacion.desgloseClases[0].Nivel).toBe(2);
        // El texto que se guarda sigue siendo el de la raza.
        expect(svc.PersonajeCreacion.Rcs).toEqual([{ Modificador: '11 + nivel de clase', Origen: 'Drow' }]);
    });

    it('con una raza mutada que conserva la de su base, los niveles de la clase de monstruo no cuentan', () => {
        const combinada = { ...razaDeMonstruoSobreApi(ENGENDRO_VAMPIRICO, DROW, {}), rc: DROW.rc, Rc_formulas: DROW.Rc_formulas };
        const svc = crear(combinada, DROW);
        svc.aplicarSiguienteNivelClase(normalizeClase(claseDeMonstruoApi(ENGENDRO_VAMPIRICO)));
        expect(cifras(svc)).toEqual([[11, 'Drow']]);
    });

    it('la que va por el VD: en un PJ, su nivel de personaje; en un PNJ no se sabe', () => {
        const svc = crear({ ...DROW, Rc_formulas: [{ Tipo: 'conjuros', Base: 13, Por: 'vd', Veces: 1, Cada: 1, Por_encima_de: 0 }] });
        svc.PersonajeCreacion.tipo = 'pj' as any;
        svc.aplicarSiguienteNivelClase(guerrero);
        expect(cifras(svc)).toEqual([[14, 'Drow']]);
        svc.PersonajeCreacion.tipo = 'pnj' as any;
        (svc as any).recalcularDefensasYPresa();
        expect(svc.PersonajeCreacion.ResistenciaConjurosTotal).toBeNull();
    });
});
