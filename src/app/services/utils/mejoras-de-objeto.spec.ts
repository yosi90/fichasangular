import { EncantamientoDetalle, MejoraDeObjeto } from 'src/app/interfaces/equipo';
import { textoSumaAlConjuro } from 'src/app/services/utils/equipo-texto';
import { normalizeEncantamiento } from 'src/app/services/utils/equipo-mapper';
import {
    mejoraSePoneEn, mejoraValeCon, textoConjurosDeLaMejora, textoObjetosDeLaMejora, textoSumaDeLaMejora,
} from 'src/app/services/utils/mejoras-de-objeto';
import { articuloDeObjeto, aptitudesAplicables, construirCompra, motivoPiezaNoValida, nuevaPieza, precioEstimado } from 'src/app/services/utils/tienda-equipo';

const VARITA = 17;

function gema(cambios: Partial<MejoraDeObjeto> = {}, id = 1): EncantamientoDetalle {
    return normalizeEncantamiento({
        Id: id, Nombre: `Gema ${id}`, Coste: 1000, Mundana: true,
        Mejora_de_objeto: {
            Tipos_objeto: [{ Id: VARITA, Nombre: 'Varita' }], Objetos: [],
            Conjuros: [{ Escuela: { Id: 3, Nombre: 'Conjuración' }, Descriptor: { Id: 3, Nombre: 'Llamada' }, Conjuro: null }],
            Suma_cd: 1, Suma_nivel_lanzador: 1, Unica: true, ...cambios,
        },
    });
}

const varita = articuloDeObjeto({
    Id: 3, Nombre: 'Varita', Tipo: { Id: VARITA, Nombre: 'Varita', Categoria: 'magico' }, Precio: null, Peso: null,
    Generico_conjuro: { Precio_por_nivel: 750, Nivel_maximo: 4, Usos_componente_caro: 50 }, Cargas: 50, Cargas_se_recuperan: false,
    Arma_base: null, Armadura_base: null, Oficial: true, Magico: true,
} as any);

const llamar = { Id: 9, Nombre: 'Llamar', Escuela: { Id: 3 }, Descriptores: [{ Id: 3 }], Psionico: false, Oficial: true };
const curar = { Id: 10, Nombre: 'Curar', Escuela: { Id: 3 }, Descriptores: [{ Id: 29 }], Psionico: false, Oficial: true };

function piezaCon(conjuro: any, aptitudes: EncantamientoDetalle[]) {
    return { ...nuevaPieza(varita), idConjuro: conjuro.Id, nombreConjuro: conjuro.Nombre, conjuro, aptitudes };
}

describe('mejoras-de-objeto', () => {
    it('se pone por el tipo del objeto o por el propio objeto', () => {
        const mejora = gema({ Objetos: [{ Id: 50, Nombre: 'Libro' }] }).Mejora_de_objeto;
        expect(mejoraSePoneEn(mejora, 1, VARITA)).toBeTrue();
        expect(mejoraSePoneEn(mejora, 50, 1)).toBeTrue();
        expect(mejoraSePoneEn(mejora, 1, 1)).toBeFalse();
        expect(mejoraSePoneEn(null, 1, VARITA)).toBeFalse();
    });

    it('vale con el conjuro que cumple una condición entera; sin condiciones, siempre', () => {
        const mejora = gema().Mejora_de_objeto;
        expect(mejoraValeCon(mejora, llamar)).toBeTrue();
        expect(mejoraValeCon(mejora, curar)).toBeFalse();
        expect(mejoraValeCon(mejora, null)).toBeFalse();
        expect(mejoraValeCon(gema({ Conjuros: [] }).Mejora_de_objeto, null)).toBeTrue();
        const porConjuro = gema({ Conjuros: [{ Escuela: null, Descriptor: null, Conjuro: { Id: 10, Nombre: 'Curar' } }] }).Mejora_de_objeto;
        expect(mejoraValeCon(porConjuro, curar)).toBeTrue();
    });

    it('los textos: a qué se pone, con qué vale y lo que suma', () => {
        expect(textoObjetosDeLaMejora(gema().Mejora_de_objeto)).toBe('Varita');
        expect(textoConjurosDeLaMejora(gema().Mejora_de_objeto)).toBe('Conjuración (Llamada)');
        expect(textoSumaDeLaMejora(gema())).toBe('+1 a la CD o, sin salvación, +1 al nivel de lanzador');
        expect(textoSumaAlConjuro({ cd: 0, nivelLanzador: 2 })).toBe('+2 al nivel de lanzador');
        expect(textoSumaAlConjuro({ cd: 0, nivelLanzador: 0 })).toBe('');
    });

    it('la compra: la gema suma su precio, entero aunque la varita esté gastada, y va en el cuerpo', () => {
        expect(aptitudesAplicables(varita, [gema()]).length).toBe(1);
        const pieza = { ...piezaCon(llamar, [gema()]), cargasRestantes: 25 };
        expect(precioEstimado(pieza)).toBe(375 + 1000);
        expect(motivoPiezaNoValida(pieza)).toBeNull();
        expect(construirCompra(5000, [pieza]).piezas[0].encantamientos).toEqual([{ id: 1, cabeza: 1 }]);
    });

    it('no vale con otro conjuro ni con dos gemas', () => {
        expect(motivoPiezaNoValida(piezaCon(curar, [gema()]))).toBe('«Gema 1» no vale con ese conjuro.');
        expect(motivoPiezaNoValida(piezaCon(llamar, [gema(), gema({}, 2)]))).toBe('«Gema 1» y «Gema 2» no pueden ir en la misma pieza.');
    });

    it('si la campaña no deja comprar objetos mágicos, la mejora mágica de un objeto mundano, tampoco', () => {
        const libro = articuloDeObjeto({ Id: 50, Nombre: 'Libro', Tipo: { Id: 1, Nombre: 'Equipo', Categoria: 'mundano' }, Precio: 15, Peso: 3,
            Generico_conjuro: null, Arma_base: null, Armadura_base: null, Oficial: true } as any);
        const mejora = { ...gema({ Tipos_objeto: [], Objetos: [{ Id: 50, Nombre: 'Libro' }], Conjuros: [], Unica: false }), Mundana: false };
        const pieza = { ...nuevaPieza(libro), aptitudes: [mejora] };
        const politica = { objetosMagicos: false, aMedida: true, precioMaximo: null, copiarConjuros: true };
        expect(motivoPiezaNoValida(pieza)).toBeNull();
        expect(motivoPiezaNoValida(pieza, politica)).toContain('no permite comprar objetos mágicos');
        expect(motivoPiezaNoValida({ ...pieza, aptitudes: [] }, politica)).toBeNull();
    });
});
