import { leerBotin, leerObjetoDelBotin, leerSinIdentificarDeFicha, leerTesoro } from './botin-mapper';

describe('botin-mapper', () => {
    it('un tesoro tirado: las gemas, con el nombre de la elegida, y lo maldito, con lo que es', () => {
        const tesoro = leerTesoro({
            semilla: 9, monedas: { po: 500, pp: '300' }, bienes: [{ tipo: 'gema', nombre: 'Amatista', valor: 100, ejemplos: ['Granate'] }],
            objetos: [
                { categoria: 'menor', pieza: { tipo: 'objeto', id: 3 }, nombre: 'Anillo de caída de pluma', valor: 2200, magica: true, parece: 'anillo',
                    maldita: { pieza: { tipo: 'objeto', id: 88 }, nombre: 'Anillo de torpeza' } },
                { nombre: 'Tapiz', valor: 50 },
            ], avisos: ['Osgo: más su equipo', ''],
        });
        expect(tesoro.monedas).toEqual({ pc: 0, pp: 300, po: 500, ppt: 0 });
        expect(tesoro.bienes).toEqual([{ tipo: 'gema', nombre: 'Amatista', valor: 100 }]);
        expect(tesoro.objetos.map(({ cantidad, maldita }) => ({ cantidad, maldita }))).toEqual([{ cantidad: 1, maldita: { id: 88, nombre: 'Anillo de torpeza' } }, { cantidad: 1, maldita: null }]);
        expect(tesoro.objetos[1].pieza).toBeNull();
        expect(tesoro.avisos).toEqual(['Osgo: más su equipo']);
    });

    it('lo que es de verdad solo está si la API lo da: es del máster', () => {
        const deQuienJuega = { id: 12, sinIdentificar: true, parece: 'varita', nombre: null, cantidad: 1, tesoro: 'La cueva del ogro', personaje: null };
        expect(leerObjetoDelBotin(deQuienJuega).master).toBeNull();
        expect(leerObjetoDelBotin({ ...deQuienJuega, descubierta: false, valor: 165, maldita: null, tamano: null, pieza: { cargasRestantes: 11 } }).master)
            .toEqual({ valor: 165, maldita: null, descubierta: false, tamano: null, cargas: 11 });
    });

    it('el botín: quién juega, lo que hay y lo que ya se ha cogido', () => {
        const botin = leerBotin({
            po: 1200, objetos: [], personajes: [{ id: 31, nombre: 'Sira', pnj: false, sesionAbierta: 4, mio: true }, { id: 32, nombre: 'Brann', sesionAbierta: null }],
            cogido: {
                dinero: [{ personaje: null, po: 50, devolvible: 0, motivo: { codigo: 'gastado', mensaje: 'Ya lo ha gastado.' } }],
                objetos: [{ id: 5, nombre: 'Poción', cantidad: 2, personaje: { id: 31, nombre: 'Sira' }, mio: true, devolvibles: 1 }],
            },
            comoSeIdentifica: [{ idConjuro: 71, nombre: 'Identificar', tiempo: '1 hora', costePo: 100, focoPo: 0, descubreLaMaldicion: { porcentaje: 1, porNivelDeLanzador: true } }],
        });
        expect(botin.personajes.map(({ sesionAbierta, mio }) => [sesionAbierta, mio])).toEqual([[4, true], [null, false]]);
        expect(botin.cogido.dinero[0]).toEqual({ personaje: null, mio: false, po: 50, devolvible: 0, motivo: { codigo: 'gastado', mensaje: 'Ya lo ha gastado.' } });
        expect(botin.cogido.objetos[0].devolvibles).toBe(1);
        expect(botin.comoSeIdentifica[0].descubreLaMaldicion).toEqual({ porcentaje: 1, porNivelDeLanzador: true });
    });

    it('en la ficha, sin nada (o de una API de antes) no hay nada', () => {
        expect(leerSinIdentificarDeFicha(undefined)).toBeNull();
        expect(leerSinIdentificarDeFicha({ objetos: [] })).toBeNull();
        expect(leerSinIdentificarDeFicha({ objetos: [{ id: 9, parece: 'poción', cantidad: 2, conSorbo: true }] })!.objetos)
            .toEqual([{ id: 9, parece: 'poción', cantidad: 2, tesoro: null, conSorbo: true }]);
    });
});
