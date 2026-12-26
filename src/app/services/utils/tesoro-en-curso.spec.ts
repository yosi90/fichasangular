import { normalizeArma } from 'src/app/services/arma.service';
import { crearObjetoTirado, crearTesoro } from 'src/testing/botin';
import { crearArmaApi } from 'src/testing/equipo-api';
import { detalleDelObjeto, enRevision, noTieneNada, objetoDelCatalogo, parteDelReparto, tesoroEnCurso, tesoroVacio, textoDelAviso, valorDelTesoro } from './tesoro-en-curso';
import { articuloDeArma, nuevaPieza } from './tienda-equipo';

describe('tesoro-en-curso', () => {
    const anillo = crearObjetoTirado({ nombre: 'Anillo de caída de pluma', pieza: { tipo: 'objeto', id: 3 }, valor: 2200, parece: 'anillo', maldita: { id: 88, nombre: 'Anillo de torpeza' } });

    it('lo mágico sale sin identificar; lo demás y lo que no tiene ficha, no', () => {
        expect(enRevision(anillo)).toEqual(jasmine.objectContaining({ sinIdentificar: true, ven: 'Anillo' }));
        expect(enRevision(crearObjetoTirado({ magica: false })).sinIdentificar).toBeFalse();
        expect(enRevision(crearObjetoTirado({ pieza: null })).sinIdentificar).toBeFalse();
    });

    it('lo que vale, por partes y en total', () => {
        expect(valorDelTesoro(tesoroEnCurso(crearTesoro()))).toEqual({ monedas: 530, bienes: 100, objetos: 2315, total: 2945 });
        expect(noTieneNada(tesoroVacio())).toBeTrue();
        expect(noTieneNada(tesoroEnCurso(crearTesoro({ objetos: [], bienes: [] })))).toBeFalse();
    });

    it('el reparto: solo lo que hay, y lo que ven, si el máster lo ha cambiado', () => {
        const tesoro = tesoroEnCurso(crearTesoro({ objetos: [anillo, crearObjetoTirado({ pieza: null, nombre: 'Tapiz', valor: 50, magica: false })] }));
        expect(parteDelReparto(tesoro)).toEqual({
            monedas: { pp: 300, po: 500 }, bienes: [{ nombre: 'Amatista', valor: 100 }],
            objetos: [{ pieza: { tipo: 'objeto', id: 3 }, maldita: 88, sinIdentificar: true }, { nombre: 'Tapiz', cantidad: 1, valor: 50 }],
        } as any);

        tesoro.objetos[0].ven = ' Un aro de plata ';
        expect(parteDelReparto(tesoro).objetos![0]).toEqual({ pieza: { tipo: 'objeto', id: 3 }, maldita: 88, sinIdentificar: true, parece: 'Un aro de plata' } as any);
        tesoro.objetos[0].sinIdentificar = false;
        expect(parteDelReparto(tesoro).objetos![0]).toEqual({ pieza: { tipo: 'objeto', id: 3 }, maldita: 88 } as any);
        expect(parteDelReparto(tesoroVacio())).toEqual({});
    });

    it('lo del catálogo lleva el nombre con lo que lo distingue', () => {
        const espada = nuevaPieza(articuloDeArma(normalizeArma(crearArmaApi({ Id: 30, Nombre: 'Espada larga' }))));
        const de = (cambios: object) => {
            const { nombre, magica } = objetoDelCatalogo({ ...espada, ...cambios });
            return [nombre, magica];
        };
        expect(de({})).toEqual(['Espada larga', false]);
        expect(de({ granCalidad: true })).toEqual(['Espada larga (gran calidad)', false]);
        expect(de({ granCalidad: true, bonificadorMejora: 1, aptitudes: [{ Nombre: 'Flamígera', Modificador: 1, Coste: 0 }] })).toEqual(['Espada larga +1 (flamígera)', true]);
    });

    it('lo que se dice de un objeto y lo que la tirada no puede dar', () => {
        const pergamino = crearObjetoTirado({ notas: ['Inteligente'], pieza: { tipo: 'objeto', id: 4, idTamano: 6, cargasRestantes: 11, magia: 'divina' } as any });
        expect(detalleDelObjeto(pergamino, new Map([[6, 'Grande']]))).toBe('Inteligente · Tamaño grande · 11 cargas · Divino');
        expect(textoDelAviso('Osgo: más su equipo')).toBe('Osgo: «más su equipo». Añádelo tú.');
        expect(textoDelAviso('No hay ningún objeto de esa clase.')).toBe('No hay ningún objeto de esa clase.');
    });
});
