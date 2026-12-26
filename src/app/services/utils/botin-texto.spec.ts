import { BRANN, crearObjetoDelBotin, crearSecreto } from 'src/testing/botin';
import {
    lineaDelMaster, nombreDelBotin, textoComoSeIdentifica, textoCriaturas, textoDeDonde, textoDescubreLaMaldicion, textoMaldita, textoMonedas, valorDeMonedas,
} from './botin-texto';

describe('botin-texto', () => {
    const conjuro = { idConjuro: 71, nombre: 'Identificar', tiempo: '1 hora', costePo: 100, focoPo: 0, descubreLaMaldicion: null };

    it('las monedas: lo que hay y lo que valen, en po', () => {
        const monedas = { pc: 5, pp: 300, po: 500, ppt: 2 };
        expect(textoMonedas(monedas)).toBe('2 ppt, 500 po, 300 pp y 5 pc');
        expect(valorDeMonedas(monedas)).toBe(550.05);
        expect(textoMonedas({ pc: 0, pp: 0, po: 0, ppt: 0 })).toBe('');
    });

    it('algo del botín: su nombre o lo que parece, cuántas y de dónde ha salido', () => {
        expect(nombreDelBotin(crearObjetoDelBotin())).toBe('Varita');
        expect(nombreDelBotin(crearObjetoDelBotin({ nombre: 'Poción (curar heridas leves)', cantidad: 2 }))).toBe('Poción (curar heridas leves) ×2');
        expect(nombreDelBotin({ parece: null, cantidad: 1 })).toBe('Algo');
        expect(textoDeDonde(crearObjetoDelBotin())).toBe('La cueva del ogro');
        expect(textoDeDonde(crearObjetoDelBotin({ loDejo: BRANN }))).toBe('Lo dejó Brann');
    });

    it('al máster, lo que es, lo que ven y lo maldito', () => {
        const varita = crearObjetoDelBotin({ nombre: 'Varita (agrandar persona)', master: crearSecreto({ cargas: 11, tamano: 'Pequeño' }) });
        expect(lineaDelMaster(varita, 'Ven')).toBe('Tamaño pequeño · 11 cargas · 165 po · Ven «Varita» · La cueva del ogro');
        expect(lineaDelMaster({ ...varita, sinIdentificar: false, tesoro: null, master: crearSecreto({ cargas: 1 }) }, 'Ve')).toBe('1 carga · 165 po');
        expect(textoMaldita({ nombre: 'Anillo de torpeza' })).toBe('En realidad, anillo de torpeza. Solo lo ves tú.');
    });

    it('cómo se identifica y con qué probabilidad se ve la maldición', () => {
        expect(textoComoSeIdentifica(conjuro)).toBe('1 hora y 100 po en materiales');
        expect(textoComoSeIdentifica({ ...conjuro, tiempo: '1 acción estándar', costePo: 0, focoPo: 1500 })).toBe('1 acción estándar, con un foco de 1500 po que no se gasta');
        expect(textoDescubreLaMaldicion(conjuro)).toBe('');
        expect(textoDescubreLaMaldicion({ ...conjuro, descubreLaMaldicion: { porcentaje: 1, porNivelDeLanzador: true } })).toBe('un 1 % por nivel de lanzador de ver la maldición');
        expect(textoDescubreLaMaldicion({ ...conjuro, descubreLaMaldicion: { porcentaje: 100, porNivelDeLanzador: false } })).toBe('siempre');
    });

    it('de qué criaturas sale un tesoro', () => {
        expect(textoCriaturas([{ nombre: 'Ogro', cuantas: 2 }, { nombre: 'Osgo', cuantas: 2 }, { nombre: 'Huargo' }] as any)).toBe('Ogro ×2, osgo ×2 y huargo');
    });
});
