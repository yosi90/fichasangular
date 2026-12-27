import {
    leerConsultaConjuro, leerConsultaEncargo, leerConsultaVentas, leerEncargo, leerMalditos, leerMercancia, leerPasoDelTiempo, leerPoblacion, leerPoblaciones,
} from './comercio-mapper';

describe('comercio-mapper (lo que responden las poblaciones, las ventas y los encargos)', () => {
    const cabecera = { id: 3, idCampana: 7, nombre: 'Vado Hondo', visible: true, grupo: true, revision: 4, dia: 7 };

    it('la población del máster, exacta y con lo que solo ve él', () => {
        const poblacion = leerPoblacion({
            ...cabecera, semilla: 'guia-2', manuales: [1, 2], sobra: ['barcos'], falta: [], malditos: 1,
            tiradas: { huecos: 93, descartes: { por_encima_del_limite: 9 } }, ultimoPaso: { dias: 7, nuevas: 23, retiradas: 24 },
            poblacion: {
                tamano: 'Aldehuela', habitantes: 63, puerto: true, limitePo: 40, dinero: { total: 126, disponible: 26.5 }, mezcla: 'mezclada',
                razas: [{ raza: 'Humano', cuantos: 50 }], centrosDePoder: [{ tipo: 'convencional', alineamiento: 'Legal bueno' }],
                condestable: { hay: true, quien: 'Guerrero 2' }, guardias: 1, milicia: 3, conjurosSeguros: null,
                gente: [{ idClase: 5, clase: 'Clérigo', niveles: [{ nivel: 2, cuantos: 1 }] }],
                lanzan: [{ idClase: 5, clase: 'Clérigo', nivel: 2, nivelLanzador: 2, conjurosHasta: 1 }],
                crean: [{ idDote: 8, dote: 'Inscribir rollo de pergamino', idClase: 5, clase: 'Clérigo', nivel: 2, nivelLanzador: 2 }],
            },
            tiendas: [{ clave: 'herreria', nombre: 'Herrería', establecimientos: 1, magicas: 0, corrientes: 12 }],
        });

        expect(poblacion.datos).toEqual({ tamano: 'Aldehuela', habitantes: 63, puerto: true, conjurosSeguros: null, razas: ['Humano'], dineroAOjo: '' });
        expect(poblacion.tiendas).toEqual([{ clave: 'herreria', nombre: 'Herrería', establecimientos: 1, magicas: 0, corrientes: 12 }]);
        expect(poblacion.master!.dinero).toEqual({ total: 126, disponible: 26.5 });
        expect(poblacion.master!.condestable).toBe('Guerrero 2');
        expect(poblacion.master!.tiradas).toEqual({ huecos: 93, demasiadoCaras: 9 });
        expect(poblacion.master!.ultimoPaso).toEqual({ dias: 7, nuevas: 23, retiradas: 24 });
        expect(poblacion.master!.crean[0].dote).toBe('Inscribir rollo de pergamino');
        expect(poblacion.master!.lanzan[0].conjurosHasta).toBe(1);
    });

    it('la del jugador, a ojo: el dinero en palabras y sin lo del máster', () => {
        const poblacion = leerPoblacion({ ...cabecera, poblacion: { tamano: 'Aldehuela', habitantes: 60, dinero: 'de sobra', razas: ['Humano', 'Enano'] }, tiendas: [] });

        expect(poblacion.master).toBeNull();
        expect(poblacion.datos.dineroAOjo).toBe('de sobra');
        expect(poblacion.datos.razas).toEqual(['Humano', 'Enano']);
    });

    it('la lista de la campaña, con su día y si se compra en todo el catálogo', () => {
        const lista = leerPoblaciones({ idCampana: 7, dia: 3, puedeCambiarlas: true, permitirTiendaGeneral: false,
            poblaciones: [{ id: 3, nombre: null, tamano: 'Pueblo', habitantes: 700, puerto: false, limitePo: 200, visible: false, grupo: false, revision: 1 }] });

        expect(lista.permitirTiendaGeneral).toBeFalse();
        expect(lista.poblaciones[0].nombre).toBeNull();
        expect(leerPoblaciones({}).permitirTiendaGeneral).toBeTrue();
    });

    it('la mercancía: lo que no tiene ficha no trae pieza y lo que no se acaba, unidades nulas', () => {
        const pagina = leerMercancia({ ...cabecera, total: 2, tiendas: [], mercancia: [
            { ids: ['4-0-0', '4-0-1'], pieza: { tipo: 'objeto', id: 9, cantidad: 1 }, nombre: 'Bolsa de contención tipo I', precio: 2500, tiendas: ['curiosidades'],
                magica: true, unidades: 2, nueva: true, seCompraCon: 'mercancia', peso: 15, manuales: [24, 54], precioOriginal: 2600, notas: ['con una pista'], maldita: { id: 1, nombre: 'Bolsa devoradora' }, seVaElDia: 25 },
            { ids: ['nombre:Poni'], pieza: null, nombre: 'Poni', precio: 30, tiendas: ['establo'], magica: false, unidades: null, seCompraCon: 'sinFicha', peso: null },
        ] });

        expect(pagina.total).toBe(2);
        expect(pagina.mercancia[0].maldita).toEqual({ nombre: 'Bolsa devoradora' });
        expect(pagina.mercancia[0].precioOriginal).toBe(2600);
        expect(pagina.mercancia.map((fila) => fila.manuales)).toEqual([[24, 54], []]);
        expect(pagina.mercancia.map((fila) => [fila.seCompraCon, fila.peso])).toEqual([['mercancia', 15], ['sinFicha', null]]);
        expect(pagina.mercancia[1]).toEqual(jasmine.objectContaining({ pieza: null, unidades: null, nueva: false, seVaElDia: null, notas: [], detalle: null }));
    });

    it('el detalle de una pieza a la venta: sus cifras y los daños que añaden sus aptitudes', () => {
        const [fila] = leerMercancia({ ...cabecera, total: 1, tiendas: [], mercancia: [{ ids: ['a'], nombre: 'Espada larga +1 flamígera', precio: 8315, magica: true, detalle: {
            encantamientos: [{ id: 3, nombre: 'Flamígera', cabeza: 1 }], material: null, tamano: { id: 4, nombre: 'Pequeño' }, conjuro: null, armadura: null,
            arma: { dano: '1d8+1', critico: '19-20/x2', ataque: 1, ataque2: null, danosExtra: [{ origen: 'Flamígera', dados: '1d6', tipoDano: { id: 11, nombre: 'Fuego' }, condicion: null }] },
        } }] }).mercancia;
        expect(fila.detalle!.arma).toEqual({ dano: '1d8+1', critico: '19-20/x2', ataque: 1, ataque2: null, danosExtra: [{ dados: '1d6', tipoDano: 'Fuego', condicion: null }],
            incrementoDistancia: null, mejoraPorPoder: null });
        expect(fila.detalle!.tamano).toEqual({ id: 4, nombre: 'Pequeño' });
        expect(fila.detalle!.encantamientos).toEqual([{ id: 3, nombre: 'Flamígera', cabeza: 1 }]);
        expect([fila.detalle!.armadura, fila.detalle!.municion, fila.detalle!.fortificacion]).toEqual([null, null, null]);
    });

    it('un encargo y la consulta de uno: cada manera con sus motivos y sus requisitos', () => {
        expect(leerEncargo({ id: 9, quien: 'personaje', que: 'mejora', nombre: 'Espada larga +2', po: 3000, px: 240, dias: 6, diaEntrega: 13, estado: 'en_curso',
            faltan: -2, listo: true })).toEqual(jasmine.objectContaining({ quien: 'personaje', que: 'mejora', enCurso: true, faltan: 0, listo: true, personaje: null }));

        const consulta = leerConsultaEncargo({
            que: 'mejora', nombre: 'Espada larga +2', dia: 7, precio: 6000, desglose: { queda: 8315, yaVale: 2315 },
            poblacion: { puede: false, motivos: [{ codigo: 'por_encima_del_limite', mensaje: 'Es demasiado cara.', loPermiteElMaster: true }], po: 6000, dias: 6, diaEntrega: 13 },
            personaje: { puede: false, motivos: [{ codigo: 'dinero_insuficiente', mensaje: 'No le llega.', loPermiteElMaster: false }], po: 3000, px: 240, dias: 6, diaEntrega: 13,
                requisitos: [{ que: 'nivel', nombre: 'Nivel de lanzador 6', cumple: false, tiene: '5' }, { que: 'conjuro', nombre: 'Volar', cumple: true, tiene: '', ayuda: { po: 90 } }],
                desglose: { materiales: 3000 }, aComprobar: 'El creador debe ser un elfo' },
        });
        expect(consulta.poblacion!.motivos[0].loPermiteElMaster).toBeTrue();
        expect(consulta.personaje.motivos[0].loPermiteElMaster).toBeFalse();
        expect(consulta.personaje.requisitos.map((r) => [r.cumple, r.conAyuda])).toEqual([[false, false], [true, true]]);
        expect(consulta.personaje.aComprobar).toBe('El creador debe ser un elfo');
        expect(leerConsultaEncargo({ personaje: {} }).poblacion).toBeNull();
    });

    it('las ventas, los conjuros, los días y lo maldito', () => {
        expect(leerConsultaVentas({ total: 127.5, piezas: [{ idPersonajeEquipo: 4, nombre: 'Espada larga', cantidad: 20, elegida: true, daPorUnidad: 7.5, compran: 17, po: 127.5,
            mensaje: 'Le compran 17.' }] }).piezas[0]).toEqual({ idPersonajeEquipo: 4, nombre: 'Espada larga', cantidad: 20, elegida: true, daPorUnidad: 7.5, compran: 17, po: 127.5,
            mensaje: 'Le compran 17.' });
        expect(leerConsultaConjuro({ puede: false, motivos: [{ codigo: 'sin_lanzador', mensaje: 'Nadie lo lanza.' }], nombre: 'Volar', precio: null }))
            .toEqual(jasmine.objectContaining({ puede: false, precio: null, loHace: null }));
        expect(leerPasoDelTiempo({ dia: 14, poblaciones: [{ id: 3, nombre: 'Vado Hondo', nuevas: 2, retiradas: 1 }] }).poblaciones[0].nuevas).toBe(2);
        expect(leerMalditos({ malditos: [{ idPersonajeEquipo: 5, personaje: { id: 1, nombre: 'Nerian' }, parece: 'Bolsa', es: { id: 2, nombre: 'Bolsa devoradora' } }] })[0].es.nombre)
            .toBe('Bolsa devoradora');
    });
});
