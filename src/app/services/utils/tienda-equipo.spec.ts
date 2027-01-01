import { normalizeArma } from 'src/app/services/arma.service';
import { normalizeArmadura } from 'src/app/services/armadura.service';
import { normalizeEncantamiento, normalizeEquipoCatalogos, normalizeMaterial, normalizeMunicion, normalizeObjeto } from './equipo-mapper';
import {
    crearArmaApi,
    crearArmaduraApi,
    crearEncantamientoApi,
    crearEquipoCatalogosApi,
    crearMaterialApi,
    crearMunicionApi,
    crearObjetoApi,
    crearObjetoGenericoApi,
    crearRodelaApi,
} from 'src/testing/equipo-api';
import { crearArmaEspecificaApi } from 'src/testing/equipo-api';
import {
    aplicacionesDeArticulo,
    aptitudSeAplica,
    aptitudesAplicables,
    aptitudesConSuPrevia,
    indicePiezaDelCampo,
    indiceConjuroLibroDelCampo,
    motivoPiezaNoValida,
    normalizarPrecioMaximoPorPieza,
    pestanasTienda,
    politicaTienda,
    textoCarga,
    articuloDeArma,
    articuloDeArmadura,
    articuloDeMunicion,
    articuloDeObjeto,
    construirCompra,
    faltaEnPieza,
    nuevaPieza,
    precioEstimado,
    pesoEstimado,
    reglaDineroInicial,
    resumenCompra,
    sePuedeComprar,
    tirarOroInicial,
} from './tienda-equipo';

describe('tienda-equipo', () => {
    const catalogos = normalizeEquipoCatalogos(crearEquipoCatalogosApi());
    const espada = articuloDeArma(normalizeArma(crearArmaApi({ Id: 30, Nombre: 'Espada larga', Precio: 15, Peso: 4 })));
    const cota = articuloDeArmadura(normalizeArmadura(crearArmaduraApi()));
    const rodela = articuloDeArmadura(normalizeArmadura(crearRodelaApi()));
    const flechas = articuloDeMunicion(normalizeMunicion(crearMunicionApi()));
    const capa = articuloDeObjeto(normalizeObjeto(crearObjetoApi()));
    const pocion = articuloDeObjeto(normalizeObjeto(crearObjetoGenericoApi()));

    describe('el dinero inicial', () => {
        it('en nivel 1, el oro de su clase con sus dados', () => {
            const regla = reglaDineroInicial({ nivelEfectivo: 1, clases: [{ Id: 9, Nombre: 'Guerrero' }], duplicaOro: false, aumentaOro: false }, catalogos);
            expect(regla).toEqual(jasmine.objectContaining({ modo: 'dados', dados: '6d4', multiplicador: 10, maximo: 240, sugerido: 0 }));
            expect(regla.descripcion).toContain('Guerrero');
        });

        it('la ventaja que duplica el oro dobla la tirada y el tope', () => {
            const regla = reglaDineroInicial({ nivelEfectivo: 1, clases: [{ Id: 9, Nombre: 'Guerrero' }], duplicaOro: true, aumentaOro: false }, catalogos);
            expect(regla.multiplicador).toBe(20);
            expect(regla.maximo).toBe(480);
        });

        it('sin id, busca la clase por su nombre (sin tildes ni mayúsculas)', () => {
            const regla = reglaDineroInicial({ nivelEfectivo: 1, clases: [{ Nombre: 'barbaro' }], duplicaOro: false, aumentaOro: false }, catalogos);
            expect(regla.dados).toBe('4d4');
        });

        it('la ventaja que aumenta el oro, o una clase sin oro, no tienen tope', () => {
            expect(reglaDineroInicial({ nivelEfectivo: 1, clases: [{ Id: 9, Nombre: 'Guerrero' }], duplicaOro: false, aumentaOro: true }, catalogos).maximo).toBeNull();
            expect(reglaDineroInicial({ nivelEfectivo: 1, clases: [{ Id: 77, Nombre: 'Clase rara' }], duplicaOro: false, aumentaOro: false }, catalogos).modo).toBe('libre');
        });

        it('en nivel 2 o más, la riqueza de su nivel; por encima de la tabla, sin tope', () => {
            const regla = reglaDineroInicial({ nivelEfectivo: 3, clases: [], duplicaOro: false, aumentaOro: false }, catalogos);
            expect(regla).toEqual(jasmine.objectContaining({ modo: 'riqueza', maximo: 2700, sugerido: 2700 }));
            expect(reglaDineroInicial({ nivelEfectivo: 25, clases: [], duplicaOro: false, aumentaOro: false }, catalogos).maximo).toBeNull();
        });

        it('en una campaña que da el dinero, ese y no el de su nivel; el doble con la ventaja en NEP 1, o más con la que lo aumenta', () => {
            const con = (nivelEfectivo: number, duplicaOro = false, aumentaOro = false, pnj = false) =>
                reglaDineroInicial({ nivelEfectivo, clases: [{ Id: 9, Nombre: 'Guerrero' }], duplicaOro, aumentaOro, pnj, deLaCampana: 500 }, catalogos);
            expect(con(3)).toEqual(jasmine.objectContaining({ modo: 'campana', minimo: 500, maximo: 500, sugerido: 500, descripcion: '' }));
            expect(con(1, true)).toEqual(jasmine.objectContaining({ minimo: 1000, maximo: 1000, descripcion: 'En esta campaña se empieza con 500 po, el doble por tu ventaja.' }));
            expect(con(2, true).maximo).toBe(500);
            expect(con(1, false, true)).toEqual(jasmine.objectContaining({ minimo: 500, maximo: null }));
            expect(con(3, false, false, true).modo).not.toBe('campana');
        });

        it('un PNJ compra con el valor del equipo de un PNJ (Guía del DM, tabla 4-23 y pág. 199), también en el nivel 1', () => {
            const guerrero = [{ Id: 9, Nombre: 'Guerrero' }];
            const pnj5 = reglaDineroInicial({ nivelEfectivo: 5, pnj: true, clases: guerrero, duplicaOro: false, aumentaOro: false }, catalogos);
            expect(pnj5).toEqual(jasmine.objectContaining({ modo: 'riqueza', maximo: 4300, sugerido: 4300 }));
            expect(pnj5.descripcion).toContain('PNJ de nivel 5');
            // El mismo nivel como PJ: 9.000 po.
            expect(reglaDineroInicial({ nivelEfectivo: 5, clases: guerrero, duplicaOro: false, aumentaOro: false }, catalogos).maximo).toBe(9000);
            // En el nivel 1, sin los dados de su clase ni la ventaja del oro.
            expect(reglaDineroInicial({ nivelEfectivo: 1, pnj: true, clases: guerrero, duplicaOro: true, aumentaOro: false }, catalogos))
                .toEqual(jasmine.objectContaining({ modo: 'riqueza', dados: null, maximo: 900 }));
            // Sin NEP (una edad sin ajuste), por su nivel de personaje; sin fila, sin tope.
            expect(reglaDineroInicial({ nivelEfectivo: 0, nivelPersonaje: 3, pnj: true, clases: [], duplicaOro: false, aumentaOro: false }, catalogos).maximo).toBe(2500);
            expect(reglaDineroInicial({ nivelEfectivo: 25, pnj: true, clases: [], duplicaOro: false, aumentaOro: false }, catalogos).modo).toBe('libre');
        });

        it('tira los dados del oro inicial', () => {
            const regla = reglaDineroInicial({ nivelEfectivo: 1, clases: [{ Id: 9, Nombre: 'Guerrero' }], duplicaOro: false, aumentaOro: false }, catalogos);
            expect(tirarOroInicial(regla, () => 0)).toBe(60);
            expect(tirarOroInicial(regla, () => 0.999)).toBe(240);
        });
    });

    describe('los precios', () => {
        it('el del catálogo por cantidad', () => {
            expect(precioEstimado({ ...nuevaPieza(espada), cantidad: 2 })).toBe(30);
            expect(precioEstimado(nuevaPieza(capa))).toBe(1000);
        });

        it('la munición se compra por piezas, con el precio del lote entre sus piezas', () => {
            const pieza = nuevaPieza(flechas);
            expect(pieza.cantidad).toBe(20);
            expect(precioEstimado(pieza)).toBe(1);
            expect(precioEstimado({ ...pieza, cantidad: 10 })).toBe(0.5);
            expect(pesoEstimado(pieza)).toBe(3);
        });

        it('la gran calidad y la mejora (que la incluye)', () => {
            expect(precioEstimado({ ...nuevaPieza(espada), granCalidad: true })).toBe(315);
            expect(precioEstimado({ ...nuevaPieza(espada), bonificadorMejora: 1 })).toBe(2315);
            expect(precioEstimado({ ...nuevaPieza(cota), bonificadorMejora: 2 })).toBe(150 + 150 + 4000);
            expect(precioEstimado({ ...nuevaPieza(flechas), cantidad: 1, bonificadorMejora: 1 })).toBe(46.05);
        });

        it('un genérico de un conjuro con su fórmula; el nivel 0 cuenta ½', () => {
            const pieza = { ...nuevaPieza(pocion), idConjuro: 1, nombreConjuro: 'Curar heridas leves', nivelConjuro: 1, nivelLanzador: 1 };
            expect(precioEstimado(pieza)).toBe(50);
            expect(precioEstimado({ ...pieza, nivelConjuro: 0 })).toBe(25);
            expect(precioEstimado({ ...pieza, nivelConjuro: 3, nivelLanzador: 5, cantidad: 2 })).toBe(1500);
        });
    });

    it('a un genérico le falta el conjuro hasta elegirlo, y no pasa de su nivel máximo', () => {
        const pieza = nuevaPieza(pocion);
        expect(faltaEnPieza(pieza)).toBe('Elige el conjuro');
        expect(faltaEnPieza({ ...pieza, idConjuro: 1, nivelConjuro: 4 })).toBe('Admite conjuros hasta el nivel 3');
        expect(faltaEnPieza({ ...pieza, idConjuro: 1 })).toBeNull();
        expect(faltaEnPieza(nuevaPieza(espada))).toBeNull();
    });

    it('una prenda corriente con aura es mágica: lo dice la API, no su categoría', () => {
        const prenda = (Magico: boolean) => articuloDeObjeto(normalizeObjeto(crearObjetoApi({ Tipo: { Id: 2, Nombre: 'Indumentaria', Categoria: 'mundano' }, Magico })));
        expect([prenda(true).magico, prenda(false).magico]).toEqual([true, false]);
    });

    describe('los objetos gastados (Guía del DM, pág. 199)', () => {
        const varita = articuloDeObjeto(normalizeObjeto(crearObjetoGenericoApi({ Id: 3, Nombre: 'Varita', Cargas: 50,
            Generico_conjuro: { Precio_por_nivel: 750, Nivel_maximo: 4, Usos_componente_caro: 50 } })));
        const guanteletes = articuloDeObjeto(normalizeObjeto(crearObjetoApi({ Id: 91215, Nombre: 'Guanteletes relampagueantes', Precio: 1000,
            Cargas: 3, Cargas_se_recuperan: true })));
        const conConjuro = { ...nuevaPieza(varita), idConjuro: 1, nombreConjuro: 'Proyectil mágico', nivelConjuro: 1, nivelLanzador: 1 };

        it('solo un objeto con cargas que se gastan se puede comprar gastado', () => {
            expect(varita.cargas).toBe(50);
            expect(guanteletes.cargas).toBeNull();
            expect(capa.cargas).toBeNull();
            expect(espada.cargas).toBeNull();
            expect(nuevaPieza(varita).cargasRestantes).toBeNull();
        });

        it('cuesta en proporción a las cargas que le quedan: la mitad con 25, el 20 % con 10', () => {
            expect(precioEstimado(conConjuro)).toBe(750);
            expect(precioEstimado({ ...conConjuro, cargasRestantes: 25 })).toBe(375);
            expect(precioEstimado({ ...conConjuro, cargasRestantes: 10, cantidad: 2 })).toBe(300);
            expect(precioEstimado({ ...conConjuro, cargasRestantes: 50 })).toBe(750);
        });

        it('no pasa de las cargas del objeto y la compra las manda solo si está gastado', () => {
            expect(faltaEnPieza({ ...conConjuro, cargasRestantes: 51 })).toBe('Entre 1 y 50 cargas');
            expect(faltaEnPieza({ ...conConjuro, cargasRestantes: 0 })).toBe('Entre 1 y 50 cargas');
            expect(faltaEnPieza({ ...nuevaPieza(guanteletes), cargasRestantes: 1 })).toBe('Se compra con todas sus cargas');
            expect(faltaEnPieza({ ...conConjuro, cargasRestantes: 25 })).toBeNull();
            expect(construirCompra(1000, [{ ...conConjuro, cargasRestantes: 25 }]).piezas[0].cargasRestantes).toBe(25);
            expect(construirCompra(1000, [conConjuro]).piezas[0].cargasRestantes).toBeUndefined();
            expect(construirCompra(1000, [{ ...conConjuro, cargasRestantes: 50 }]).piezas[0].cargasRestantes).toBeUndefined();
        });
    });

    it('lo que no tiene precio ni fórmula no se puede comprar', () => {
        expect(sePuedeComprar(capa)).toBeTrue();
        expect(sePuedeComprar(pocion)).toBeTrue();
        expect(sePuedeComprar({ ...capa, precio: null })).toBeFalse();
        expect(sePuedeComprar({ ...espada, id: 0 })).toBeFalse();
    });

    it('el resumen dice lo gastado, lo que queda y si alcanza', () => {
        const regla = reglaDineroInicial({ nivelEfectivo: 1, clases: [{ Id: 9, Nombre: 'Guerrero' }], duplicaOro: false, aumentaOro: false }, catalogos);
        const piezas = [nuevaPieza(espada), nuevaPieza(cota), nuevaPieza(rodela)];
        expect(resumenCompra(200, piezas, regla)).toEqual({ gastado: 180, queda: 20, peso: 49, alcanza: true, dentroDelTope: true });
        expect(resumenCompra(100, piezas, regla).alcanza).toBeFalse();
        expect(resumenCompra(300, piezas, regla).dentroDelTope).toBeFalse();
    });

    it('construye el cuerpo de la compra', () => {
        const compra = construirCompra(150, [
            { ...nuevaPieza(cota) },
            { ...nuevaPieza(espada), granCalidad: true },
            nuevaPieza(flechas),
            { ...nuevaPieza(pocion), idConjuro: 1, nivelConjuro: 1, nivelLanzador: 1, cantidad: 2 },
        ]);
        expect(compra).toEqual({
            dineroInicial: 150,
            piezas: [
                { tipo: 'armadura', id: 8, cantidad: 1, equipado: true },
                { tipo: 'arma', id: 30, cantidad: 1, equipado: true, granCalidad: true },
                { tipo: 'municion', id: 1, cantidad: 20, equipado: false },
                { tipo: 'objeto', id: 1, cantidad: 2, equipado: false, idConjuro: 1, nivelConjuro: 1, nivelLanzador: 1 },
            ],
        });
    });

    describe('los ajustes del 2026-10-25', () => {
        it('cuenta por el NEP: un guerrero de nivel 1 con ajuste +1 (NEP 2) compra con la riqueza de NEP 2', () => {
            const regla = reglaDineroInicial({ nivelEfectivo: 2, clases: [{ Id: 9, Nombre: 'Guerrero' }], duplicaOro: false, aumentaOro: false }, catalogos);
            expect(regla).toEqual(jasmine.objectContaining({ modo: 'riqueza', maximo: 900, sugerido: 900 }));
            expect(regla.descripcion).toContain('NEP 2');
        });

        it('el error de la compra señala la pieza de su `field`', () => {
            expect(indicePiezaDelCampo('piezas[2].cantidad')).toBe(2);
            expect(indicePiezaDelCampo('piezas[0]')).toBe(0);
            expect(indicePiezaDelCampo('piezas')).toBeNull();
            expect(indicePiezaDelCampo(null)).toBeNull();
            expect(indicePiezaDelCampo('dineroInicial')).toBeNull();
            expect(indicePiezaDelCampo('conjurosLibro[0]')).toBeNull();
            expect(indiceConjuroLibroDelCampo('conjurosLibro[3].idConjuro')).toBe(3);
            expect(indiceConjuroLibroDelCampo('conjurosLibro')).toBeNull();
            expect(indiceConjuroLibroDelCampo('piezas[1]')).toBeNull();
        });

        it('un arma mágica específica se compra como objeto, a su precio, y se lleva puesta', () => {
            const espadaSolar = articuloDeObjeto(normalizeObjeto(crearArmaEspecificaApi()));
            const pieza = nuevaPieza(espadaSolar);
            expect(espadaSolar.tipo).toBe('objeto');
            expect(pieza.equipado).toBeTrue();
            expect(precioEstimado(pieza)).toBe(50335);
            expect(construirCompra(60000, [{ ...pieza, granCalidad: true, bonificadorMejora: 2 }]).piezas).toEqual([
                { tipo: 'objeto', id: 120, cantidad: 1, equipado: true },
            ]);
            expect(nuevaPieza(capa).equipado).toBeFalse();
        });
    });

    describe('material, aptitudes y la política de la campaña (2026-10-26)', () => {
        const larga = articuloDeArma(normalizeArma(crearArmaApi({ Id: 30, Nombre: 'Espada larga', Precio: 15, Peso: 4, Manejo: { Id: 3, Nombre: 'A una mano' }, Tipo_dano: { Id: 3, Nombre: 'Cortante' } })));
        const maza = articuloDeArma(normalizeArma(crearArmaApi({ Id: 31, Nombre: 'Maza', Tipo_dano: { Id: 1, Nombre: 'Contundente' } })));

        it('las aplicaciones de material, de la más concreta a la más general, según los datos', () => {
            expect(aplicacionesDeArticulo(larga, catalogos.Aplicaciones_material)).toEqual([3, 1, 10]);
            expect(aplicacionesDeArticulo(flechas, catalogos.Aplicaciones_material)).toEqual([5, 1, 10]);
            expect(aplicacionesDeArticulo(rodela, catalogos.Aplicaciones_material)).toEqual([9, 10]);
            expect(aplicacionesDeArticulo(capa, catalogos.Aplicaciones_material)).toEqual([]);
        });

        it('las aptitudes que piden un tipo de daño', () => {
            const afilada = normalizeEncantamiento(crearEncantamientoApi());
            expect(aptitudSeAplica(afilada, larga)).toBeTrue();
            expect(aptitudSeAplica(afilada, maza)).toBeFalse();
            expect(aptitudSeAplica(afilada, cota)).toBeFalse();
        });

        it('las que piden otra antes, y las épicas, solo para quien puede llevarlas', () => {
            const aptitud = (Id: number, Nombre: string, cambios = {}) => normalizeEncantamiento(crearEncantamientoApi({ Id, Nombre, ...cambios }));
            const llameante = aptitud(4, 'Llameante');
            const explosiva = aptitud(5, 'Explosiva', { Aptitudes_previas: [{ Id: 4, Nombre: 'Llameante' }, { Id: 6, Nombre: 'Gélida' }] });
            const mayor = aptitud(7, 'Explosiva mayor', { Aptitudes_previas: [{ Id: 5, Nombre: 'Explosiva' }] });
            const epica = aptitud(8, 'Poder supremo', { Epica: true });
            expect(aptitudesAplicables(larga, [llameante, epica])).toEqual([llameante]);
            expect(aptitudesAplicables(larga, [llameante, epica], true)).toEqual([llameante, epica]);

            const pieza = { ...nuevaPieza(larga), bonificadorMejora: 1 };
            expect(motivoPiezaNoValida({ ...pieza, aptitudes: [explosiva] })).toBe('«Explosiva» pide antes «Llameante» o «Gélida».');
            expect(motivoPiezaNoValida({ ...pieza, aptitudes: [llameante, explosiva, mayor] })).toBeNull();
            // Al quitar la primera se van las que se apoyaban en ella, también las encadenadas.
            expect(aptitudesConSuPrevia([explosiva, mayor])).toEqual([]);
        });

        it('lo épico: desde el nivel 21 y con el bonificador a diez veces su precio (Manual de niveles épicos, pág. 124)', () => {
            const pieza = { ...nuevaPieza(larga), bonificadorMejora: 6 };
            // 15 + 300 de gran calidad + 6 × 6 × 2.000 × 10.
            expect(precioEstimado(pieza)).toBe(720315);
            expect(motivoPiezaNoValida(pieza)).toBe('El equipo épico se compra desde el nivel 21.');
            expect(motivoPiezaNoValida(pieza, undefined, true)).toBeNull();
            expect(construirCompra(800000, [pieza]).piezas[0].bonificadorMejora).toBe(6);
            const riqueza = (nivelEfectivo: number) => reglaDineroInicial({ nivelEfectivo, clases: [], duplicaOro: false, aumentaOro: false, pnj: false, nivelPersonaje: null }, catalogos).epico;
            expect([riqueza(20), riqueza(21)]).toEqual([false, true]);
        });

        it('las mejoras sin magia no piden un +1 ni hacen mágica la pieza', () => {
            const mejora = (cambios = {}) => normalizeEncantamiento(crearEncantamientoApi({
                Id: 928, Nombre: 'Quilla', Modificador: 0, Coste: 50, Mundana: true, Peso: 2, Tipos_dano_requeridos: [], ...cambios }));
            const pieza = { ...nuevaPieza(larga), aptitudes: [mejora()] };
            expect(motivoPiezaNoValida(pieza)).toBeNull();
            expect(precioEstimado(pieza)).toBe(65);
            expect(pesoEstimado(pieza)).toBe(6);
            // En una campaña sin objetos a medida también se puede: no es magia.
            expect(motivoPiezaNoValida(pieza, politicaTienda({ permitirObjetosAMedida: false } as any))).toBeNull();
            // La espada nodal es siempre de gran calidad.
            expect(precioEstimado({ ...pieza, aptitudes: [mejora({ Coste: 200, Exige_gran_calidad: true })] })).toBe(515);
        });

        it('la compra lleva el material y las aptitudes', () => {
            const material = normalizeMaterial(crearMaterialApi({ Id: 7, Nombre: 'Adamantina' }));
            const afilada = normalizeEncantamiento(crearEncantamientoApi());
            const pieza = { ...nuevaPieza(larga), bonificadorMejora: 1, material, costeMaterial: null, aptitudes: [afilada] };
            expect(construirCompra(10000, [pieza]).piezas).toEqual([
                { tipo: 'arma', id: 30, cantidad: 1, equipado: true, bonificadorMejora: 1, idMaterial: 7, encantamientos: [{ id: 1, cabeza: 1 }] },
            ]);
        });

        it('las reglas de la pieza y lo que no deja la campaña', () => {
            const afilada = normalizeEncantamiento(crearEncantamientoApi());
            expect(motivoPiezaNoValida({ ...nuevaPieza(larga), aptitudes: [afilada] })).toContain('al menos un +1');
            expect(motivoPiezaNoValida({ ...nuevaPieza(larga), bonificadorMejora: 1 }, { objetosMagicos: true, aMedida: false, precioMaximo: null, copiarConjuros: true }))
                .toBe('Esta campaña no permite objetos a medida.');
            expect(motivoPiezaNoValida(nuevaPieza(capa), { objetosMagicos: false, aMedida: true, precioMaximo: null, copiarConjuros: true }))
                .toBe('Esta campaña no permite comprar objetos mágicos.');
            expect(motivoPiezaNoValida({ ...nuevaPieza(flechas), cantidad: 200 }, { objetosMagicos: true, aMedida: true, precioMaximo: 1, copiarConjuros: true })).toBeNull();
        });

        it('la política: sin campaña, todo; con campaña, la suya; y las pestañas que salen', () => {
            expect(politicaTienda(null)).toEqual({ objetosMagicos: true, aMedida: true, precioMaximo: null, copiarConjuros: true });
            const estricta = politicaTienda({ permitirObjetosMagicos: false, permitirObjetosAMedida: false, precioMaximoPorObjeto: 500 });
            expect(estricta).toEqual({ objetosMagicos: false, aMedida: false, precioMaximo: 500, copiarConjuros: true });
            expect(pestanasTienda({ politica: estricta }).map((p) => p.id)).not.toContain('especifica');
            // «Conjuros para el libro»: si alguna clase tiene libro y la campaña deja copiarlos.
            expect(pestanasTienda({ politica: estricta }).map((p) => p.id)).not.toContain('libro');
            expect(pestanasTienda({ politica: estricta, libro: true }).map((p) => p.id)).toContain('libro');
            const sinCopiar = politicaTienda({ permitirCopiarConjuros: false });
            expect(sinCopiar.copiarConjuros).toBeFalse();
            expect(pestanasTienda({ politica: sinCopiar, libro: true }).map((p) => p.id)).not.toContain('libro');
        });

        it('el precio máximo por pieza de la campaña: po enteros, 0 o más; si no, sin tope', () => {
            expect(normalizarPrecioMaximoPorPieza(500)).toBe(500);
            expect(normalizarPrecioMaximoPorPieza('250.9')).toBe(250);
            expect(normalizarPrecioMaximoPorPieza(0)).toBe(0);
            [null, undefined, '', '  ', -1, 'mucho'].forEach((valor) => expect(normalizarPrecioMaximoPorPieza(valor)).toBeNull());
        });

        it('la carga según su capacidad', () => {
            const capacidad = { Ligera: 76, Media: 153, Pesada: 230 };
            expect(textoCarga(61, capacidad)).toBe('carga ligera, hasta 76 lb');
            expect(textoCarga(100, capacidad)).toBe('carga media, hasta 153 lb');
            expect(textoCarga(300, capacidad)).toContain('pasa de su carga pesada');
            expect(textoCarga(10, null)).toBe('');
        });
    });
});
