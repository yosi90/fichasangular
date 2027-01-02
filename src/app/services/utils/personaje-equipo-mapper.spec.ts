import { PersonajeService } from 'src/app/services/personaje.service';
import { Personaje } from 'src/app/interfaces/personaje';
import { crearDetalleApi } from 'src/testing/personaje-detalle-api';
import { ataqueConArmaApi, crearEquipoFichaApi } from 'src/testing/equipo-api';
import { camposPdfEquipo } from './ficha-pdf-equipo';
import {
    ayudaDelAlcance, casosDeLaPieza, desgloseDelArma, detallesPiezaEquipo, lineasDeFortificacion, textoAtaqueDelArma, textoDanoDelArma, textoEncargoPieza, textoEquipadoPieza,
    textoFortificacion, textoModificadorEquipo,
} from './equipo-texto';
import { leerFortificacion, normalizarDefensa, normalizarDinero, normalizarPiezasEquipo } from './personaje-equipo-mapper';
import { textoDesglose, sumarPartes } from './personaje-totales';

function fichaDeLaApi(cambios: Record<string, any> = {}): Personaje {
    const servicio = new PersonajeService({ currentUser: null } as any, {} as any);
    return (servicio as any).mapApiDetalleToPersonaje(crearDetalleApi(cambios));
}

describe('El equipo de la ficha', () => {
    it('la ficha de la API trae el equipo, la defensa, el peso y el dinero', () => {
        const pj = fichaDeLaApi(crearEquipoFichaApi());
        expect(pj.Ca).toBe(18);
        expect(pj.Equipo?.length).toBe(6);
        expect(pj.Equipo?.[1].armadura?.bonDes).toBeNull();
        expect(pj.Defensa?.toque.total).toBe(11);
        expect(pj.Defensa?.destrezaMaxima).toBe(2);
        expect(pj.PesoEquipo).toBe(96);
        expect(pj.Dinero).toEqual({ po: 12.5, dineroInicial: 240 });
        expect(pj.ModificadoresEquipo?.[1].sumado).toBeFalse();
        expect(sumarPartes(pj.Totales?.salvaciones.fortaleza, 'equipo')).toBe(1);
    });

    it('sin equipo la ficha se queda sin piezas ni dinero', () => {
        const pj = fichaDeLaApi();
        expect(pj.Equipo).toEqual([]);
        expect(pj.Dinero).toBeNull();
        expect(pj.Defensa).toBeNull();
    });

    it('el desglose de la CA dice el tipo de cada bonificador', () => {
        const defensa = normalizarDefensa(crearEquipoFichaApi()['defensa']);
        expect(textoDesglose(defensa?.ca)).toContain('Cota de mallas +5 (armadura)');
        expect(textoDesglose(defensa?.ca)).toContain('Tamaño (Grande) -1');
    });

    it('cada pieza enseña lo suyo', () => {
        const [cota, rodela, daga, flechas, capa, pocion] = normalizarPiezasEquipo(crearEquipoFichaApi()['equipo']);
        expect(detallesPiezaEquipo(cota)).toEqual(['Gran calidad', 'CA +5', 'Destreza máxima +2', 'Penalizador -4', 'Fallo arcano 30%', '80 lb']);
        expect(detallesPiezaEquipo(rodela)).toContain('Destreza máxima Sin límite');
        expect(detallesPiezaEquipo(daga)).toEqual(['+1', 'Afilada', 'Ataque +7/+2', 'Daño 1d6+1', 'Arrojada +8/+3, 1d6+1', 'Crítico 17-20/x2', '2 lb']);
        expect(desgloseDelArma(daga.arma?.ataques)).toBe([
            'Ataque: Ataque base +6, Fuerza +0, Mejora +1', 'Daño: Mejora +1',
            'Ataque (arrojada): Ataque base +6, Destreza +1, Mejora +1', 'Daño (arrojada): Mejora +1',
        ].join('\n'));
        expect(textoEquipadoPieza(daga)).toBe('Equipado (mano principal)');
        expect(textoEquipadoPieza(flechas)).toBe('');
        expect(textoEquipadoPieza(capa)).toBe('Equipado (hombros)');
        expect(detallesPiezaEquipo(pocion)).toEqual(['Curar heridas leves (nivel 1, NL 1)']);
        expect(detallesPiezaEquipo({ ...pocion, cargasRestantes: 1 })).toContain('1 carga');
    });

    it('el alcance, la mejora por puntos de poder, los dados de la munición y lo que protege una armadura (API 1.104.0)', () => {
        const [cota, , daga, flechas] = crearEquipoFichaApi()['equipo'];
        const protege = { origen: 'Cota de mallas (Fortificante leve)', porcentaje: 25, solo: null, aparte: false, cuenta: true };
        const [armadura, arma, municion] = normalizarPiezasEquipo([
            { ...cota, fortificacion: { criticos: 25, furtivos: 25, origenes: [protege], condicionales: [] } },
            { ...daga, arma: { ...daga.arma,
                incrementoDistancia: { pies: 20, maximo: 100, origenes: ['Distante'], condicionales: [{ origen: 'Tiro alto', condicion: 'desde el aire', pies: 30, maximo: 150 }] },
                mejoraPorPoder: { origen: 'Psíquica', puntos: 32, mejora: 3, tramos: [{ desde: 0, mejora: 1 }, { desde: 30, mejora: 3 }] } } },
            { ...flechas, municion: { danosExtra: [{ origen: 'Flamígera', dados: '1d6', tipoDano: { id: 11, nombre: 'Fuego' }, condicion: null }] } },
        ]);
        expect(detallesPiezaEquipo(armadura)).toContain('Anula el 25% de críticos y furtivos');
        expect(detallesPiezaEquipo(arma)).toEqual(jasmine.arrayContaining(['Incremento de distancia 20 pies (hasta 100)', 'Psíquica +3 con 32 puntos de poder']));
        expect(ayudaDelAlcance(arma.arma)).toBe([
            'Incremento de distancia: Distante', 'Incremento de distancia 30 pies (hasta 150): Tiro alto, desde el aire', 'Psíquica: +1 desde 0, +3 desde 30 puntos de poder',
        ].join('\n'));
        expect(detallesPiezaEquipo(municion)).toContain('Añade 1d6 de fuego');
        expect(ayudaDelAlcance(null)).toBe('');
    });

    it('los dados aparte van junto al daño, y lo que solo vale en un caso, en su línea', () => {
        const daga = crearEquipoFichaApi()['equipo'][2];
        const extra = (dados: string, tipo: string | null, condicion: string | null) => ({ origen: 'Una', dados, tipoDano: tipo && { id: 1, nombre: tipo }, condicion });
        const de = (...ataques: object[]) => normalizarPiezasEquipo([{ ...daga, arma: { ...daga.arma, ataques } }])[0];
        const ataque = (mas: object) => ({ uso: 'unaMano', cabeza: null, texto: '+7', ataque: null, dano: { texto: '1d8+5', total: 5, minimo: null, desglose: [] }, critico: null, danosExtra: [], ...mas });

        const ignea = de(ataque({ danosExtra: [extra('1d6', 'Fuego', null), extra('1d6', 'Frío', null), extra('1d10', 'Fuego', 'en un crítico'), extra('1d8', 'Sónico', 'en un crítico')],
            critico: { texto: '19-20/x2', origenes: [], condicionales: [{ origen: 'Matadragones', condicion: 'contra dragones', texto: '19-20/x3' }] } }));
        expect(detallesPiezaEquipo(ignea)).toContain('Daño 1d8+5 más 1d6 de fuego y 1d6 de frío');
        expect(detallesPiezaEquipo({ ...ignea, tamano: { id: 6, nombre: 'Grande' } })).toContain('Tamaño grande');
        expect(detallesPiezaEquipo({ ...ignea, tamano: { id: 5, nombre: 'Mediano' } }).join()).not.toContain('Tamaño');
        expect(textoDanoDelArma(ignea)).toBe('1d8+5');
        const pdf = camposPdfEquipo({ Equipo: [ignea] } as unknown as Personaje);
        expect(pdf['daño_arma1']).toBe('1d8+5');
        expect(pdf['notas_arma1']).toContain('Más 1d6 de fuego y 1d6 de frío, En un crítico, más 1d10 de fuego');
        expect(casosDeLaPieza(ignea)).toEqual(['En un crítico, más 1d10 de fuego y 1d8 de sónico', 'Contra dragones, crítico 19-20/x3']);

        const doble = de(ataque({ cabeza: 1, danosExtra: [extra('1d6', 'Fuego', null), extra('2d6', null, 'contra malignos')] }), ataque({ cabeza: 2 }));
        expect(detallesPiezaEquipo(doble)).toContain('Daño 1d8+5 más 1d6 de fuego / 1d8+5');
        expect(casosDeLaPieza(doble)).toEqual(['Contra malignos, más 2d6 (cabeza 1)']);
        expect(camposPdfEquipo({ Equipo: [doble] } as unknown as Personaje)['notas_arma1']).toContain('Más 1d6 de fuego (cabeza 1), Contra malignos, más 2d6 (cabeza 1)');
        expect(casosDeLaPieza(normalizarPiezasEquipo([daga])[0])).toEqual([]);

        // Atacar solo con la mano torpe (API 1.134.0); lo que suma la propia pieza ya se dice con ella.
        const torpe = de(ataque({ uso: 'manoTorpe', condicionales: {
            ataque: [
                { tipo: 'penalizador', origen: 'Mano torpe', valor: -4, condicion: 'Al atacar solo con la mano torpe', bonificador: null },
                { tipo: 'equipo', origen: 'Azote', valor: 2, condicion: 'contra orcos', bonificador: 'Mejora' },
            ], dano: [],
        } }));
        expect(casosDeLaPieza(torpe)).toEqual(['Al atacar solo con la mano torpe, ataque −4']);
        expect(camposPdfEquipo({ Equipo: [torpe] } as unknown as Personaje)['notas_arma1']).toContain('Al atacar solo con la mano torpe, ataque −4');
    });

    it('la fortificación: una cifra si es la misma, dos si no, y lo que solo vale en un caso', () => {
        const de = (origen: string, porcentaje: number, solo: string | null, mas: object) => ({ origen, porcentaje, solo, aparte: false, ...mas });
        const lineas = (raw: object) => lineasDeFortificacion(leerFortificacion(raw));
        expect(lineas({ criticos: 100, furtivos: 100, origenes: [de('Muerto viviente', 100, null, { cuenta: true }), de('Escudo', 25, null, { cuenta: false })], condicionales: [] }))
            .toEqual([{ nombre: 'Críticos y furtivos', valor: 'Inmune', de: 'Muerto viviente 100%' }]);
        expect(lineas({ criticos: 25, furtivos: 62.5, origenes: [de('Armadura', 25, null, { cuenta: true }), de('Anatomía mutable', 50, 'furtivos', { cuenta: true })], condicionales: [] })).toEqual([
            { nombre: 'Críticos', valor: 'Anula el 25%', de: 'Armadura 25%' }, { nombre: 'Furtivos', valor: 'Anula el 62,5%', de: 'Armadura 25% · Anatomía mutable 50%' },
        ]);
        expect(lineas({ criticos: 0, furtivos: 0, origenes: [], condicionales: [de('Yelmo', 50, 'criticos', { condicion: 'contra gigantes' })] }))
            .toEqual([{ nombre: 'Críticos', valor: 'Solo en un caso', de: 'Yelmo 50% (contra gigantes)' }]);
        expect(lineasDeFortificacion(null)).toEqual([]);
        expect(textoFortificacion(leerFortificacion({ criticos: 100, furtivos: 25 }))).toBe('Inmune a críticos · Anula el 25% de furtivos');
    });

    it('una pieza que ha dejado lo dice; sin `llevado` (una ficha de antes), la lleva encima', () => {
        const { llevado, ...deAntes } = crearEquipoFichaApi()['equipo'][3];
        const [fuera, antigua] = normalizarPiezasEquipo([{ ...deAntes, llevado: false }, deAntes]);
        expect(llevado).toBeTrue();
        expect(textoEquipadoPieza(fuera)).toBe('No lo lleva encima');
        expect(antigua.llevado).toBeTrue();
        expect(textoEquipadoPieza(antigua)).toBe('');
    });

    it('una pieza que se está mejorando dice quién la tiene y desde qué día se recoge', () => {
        const [suya, ajena, normal] = normalizarPiezasEquipo([
            { ...crearEquipoFichaApi()['equipo'][2], encargo: { id: 9, nombre: 'Daga +2', quien: 'personaje', lugar: null, diaEntrega: 13 } },
            { ...crearEquipoFichaApi()['equipo'][2], encargo: { id: 10, nombre: 'Daga +2', quien: 'poblacion', lugar: 'Vado Hondo', diaEntrega: 8 } },
            crearEquipoFichaApi()['equipo'][2],
        ]);
        expect(textoEncargoPieza(suya.encargo)).toBe('La está mejorando él mismo: se recoge desde el día 13');
        expect(textoEncargoPieza(ajena.encargo)).toBe('La mejoran en Vado Hondo: se recoge desde el día 8');
        expect(textoEncargoPieza(normal.encargo)).toBe('');

        const [lista, listaSuya] = normalizarPiezasEquipo([
            { ...crearEquipoFichaApi()['equipo'][2], encargo: { id: 10, nombre: 'Daga +2', quien: 'poblacion', lugar: 'Puerto Alto', diaEntrega: 8, listo: true } },
            { ...crearEquipoFichaApi()['equipo'][2], encargo: { id: 9, nombre: 'Daga +2', quien: 'personaje', lugar: null, diaEntrega: 13, listo: true } },
        ]);
        expect(textoEncargoPieza(lista.encargo)).toBe('Lista para recoger en Puerto Alto');
        expect(textoEncargoPieza(listaSuya.encargo)).toBe('Lista para recoger');
    });

    it('un objeto con otro poder añadido lo dice', () => {
        const [capa] = normalizarPiezasEquipo([{ ...crearEquipoFichaApi()['equipo'][4], poderes: [{ id: 7, nombre: 'Capa élfica' }] }]);
        expect(detallesPiezaEquipo(capa)).toContain('Con el poder de Capa élfica');
    });

    it('un modificador condicional se enseña con su condición', () => {
        const pj = fichaDeLaApi(crearEquipoFichaApi());
        expect(textoModificadorEquipo(pj.ModificadoresEquipo![0])).toBe('Salvaciones +1 (resistencia)');
        expect(textoModificadorEquipo(pj.ModificadoresEquipo![1])).toBe('Salvaciones +2 (competencia) contra encantamientos');
    });

    it('el dinero sin compra es null', () => {
        expect(normalizarDinero(null)).toBeNull();
        expect(normalizarDinero({ po: '3.5', dineroInicial: 10 })).toEqual({ po: 3.5, dineroInicial: 10 });
    });
});

describe('camposPdfEquipo', () => {
    it('la armadura natural, la del desglose de la CA: la suya, la de sus rasgos y la mejora de un objeto', () => {
        const pj = fichaDeLaApi(crearEquipoFichaApi());
        pj.Defensa!.ca.desglose.push(
            { tipo: 'bonificador', origen: 'Armadura natural', valor: 3, bonificador: 'Armadura natural' },
            { tipo: 'bonificador', origen: 'Amuleto', valor: 1, bonificador: 'Mejora de la armadura natural' });
        expect(camposPdfEquipo(pj)['armadura_natural']).toBe('5'); // La ficha de ejemplo ya trae 1.
    });

    it('las armas naturales, en los huecos de armas que quedan (API 1.103.0)', () => {
        const garra = { Id_arma_natural: 2, Arma_natural: 'Garra', Cantidad: 2, Dano: '1d4', Primaria: true, Forma: 'normal', Texto: '2 garras 1d4',
            Ataques: [{ uso: 'natural', cabeza: null, texto: '+3', ataque: { total: 3, desglose: [] }, dano: { texto: '1d4-2', total: -2, minimo: 1, desglose: [] },
                critico: { texto: '19-20/x2', origenes: ['Crítico mejorado'] } }] };
        const campos = (cambios: Record<string, any>) => camposPdfEquipo(fichaDeLaApi({ ...cambios, armasNaturales: [garra] }));
        const con = campos(crearEquipoFichaApi());
        expect([con['ataque_arma1'], con['ataque_arma2'], con['mod_ataque_arma2'], con['daño_arma2'], con['critico_arma2']])
            .toEqual(['Daga', 'Garra (2)', '+3', '1d4-2 (mínimo 1)', '19-20/x2']);
        expect(campos({})['ataque_arma1']).toBe('Garra (2)');
    });

    it('rellena la defensa, la armadura, el escudo, las armas, los objetos, el peso y el dinero', () => {
        const campos = camposPdfEquipo(fichaDeLaApi(crearEquipoFichaApi()));
        expect(campos['ca_toque']).toBe('11');
        expect(campos['ca_desprevenido']).toBe('16');
        expect(campos['ca_armadura']).toBe('5');
        expect(campos['ca_escudo']).toBe('1');
        expect(campos['fallo_arcano']).toBe('35');
        expect(campos['mod_magico_fortaleza']).toBe('1');
        expect(campos['armadura']).toBe('Cota de mallas');
        expect(campos['armadura_max_des']).toBe('+2');
        expect(campos['armadura_desc']).toBe('Gran calidad');
        expect(campos['escudo']).toBe('Rodela');
        expect(campos['escudo_penalizador']).toBe('-1');
        expect(campos['ataque_arma1']).toBe('Daga');
        expect(campos['mod_ataque_arma1']).toBe('+7/+2');
        expect(campos['daño_arma1']).toBe('1d6+1');
        expect(campos['critico_arma1']).toBe('17-20/x2');
        expect(campos['notas_arma1']).toBe('+1, Afilada, Arrojada +8/+3, 1d6+1');
        expect(campos['objeto1']).toBe('Flechas ×20');
        expect(campos['objeto2']).toBe('Capa de resistencia +1');
        expect(campos['loc_objeto2']).toBe('Hombros');
        expect(campos['objeto3']).toBe('Poción ×2');
        expect(campos['peso_total']).toBe('96');
        expect(campos['monedas_oro']).toBe('12,5');
    });

    it('sin defensa ni equipo no toca la hoja', () => {
        const pj = fichaDeLaApi();
        const campos = camposPdfEquipo({ ...pj, Totales: undefined });
        expect(campos).toEqual({});
    });

describe('Los ajustes del 2026-10-25 en la ficha', () => {
    const espadaSolar = {
        id: 7, orden: 7, tipo: 'objeto', elemento: { id: 120, nombre: 'Espada solar' }, elementoBase: { id: 33, nombre: 'Espada bastarda', tipo: 'arma' },
        nombre: 'Espada solar', cantidad: 1, equipado: true, ranura: null, empunadura: { id: 1, nombre: 'Mano principal' }, tamano: null,
        material: null, granCalidad: true, bonificadorMejora: 2, bonificadorMejora2: null, indiceFuerza: null,
        encantamientos: [{ id: 1, nombre: 'Afilada', cabeza: 1 }], conjuro: null, nivelConjuro: null, nivelLanzador: null,
        cargasRestantes: null, notas: null, peso: 2, arma: { dano: '1d10', critico: '17-20/x2' }, armadura: null,
    };

    it('el NEP sale de `nivelEfectivo`, sin calcularlo en la web', () => {
        expect(fichaDeLaApi({ nivelEfectivo: 16 }).NEP).toBe(16);
    });

    it('un arma mágica específica es un objeto con su arma base', () => {
        const [pieza] = normalizarPiezasEquipo([espadaSolar]);
        expect(pieza.tipo).toBe('objeto');
        expect(pieza.elementoBase).toEqual({ id: 33, nombre: 'Espada bastarda', tipo: 'arma' });
        expect(detallesPiezaEquipo(pieza)).toEqual(['Espada bastarda', 'Gran calidad', '+2', 'Afilada', 'Daño 1d10', 'Crítico 17-20/x2', '2 lb']);
        expect(normalizarPiezasEquipo([{ ...espadaSolar, elementoBase: undefined }])[0].elementoBase).toBeNull();
    });

    it('un arma doble enseña sus dos cabezas, y una que solo se lanza, su ataque', () => {
        const pieza = (...ataques: unknown[]) => normalizarPiezasEquipo([{ ...espadaSolar, arma: { dano: '1d8/1d6', critico: 'x2', ataques } }])[0];
        const doble = pieza(ataqueConArmaApi('dosManos', [7], ['Fuerza', 3], '1d8+5', 1), ataqueConArmaApi('dosManos', [6], ['Fuerza', 3], '1d6+4', 2));
        expect([textoAtaqueDelArma(doble), textoDanoDelArma(doble)]).toEqual(['+7 y +6', '1d8+5/1d6+4']);
        expect(textoAtaqueDelArma(pieza(ataqueConArmaApi('arrojada', [5], ['Destreza', 2], '1d6+3')))).toBe('+5');
        // Sin poder empuñarla, solo sus dados.
        expect([textoAtaqueDelArma(pieza()), textoDanoDelArma(pieza())]).toEqual(['', '1d8/1d6']);
    });

    it('en el PDF va con las armas', () => {
        const equipo = crearEquipoFichaApi();
        const campos = camposPdfEquipo(fichaDeLaApi({ ...equipo, equipo: [espadaSolar, ...equipo['equipo']] }));
        expect(campos['ataque_arma1']).toBe('Espada solar');
        expect(campos['daño_arma1']).toBe('1d10');
        expect(campos['ataque_arma2']).toBe('Daga');
        expect(campos['notas_arma1']).toBe('Espada bastarda, Gran calidad, +2, Afilada');
    });
});
});
