import { conjuroSinSuDote, dotesRequeridasPorDescriptor } from './conjuros-dote-requerida';

describe('conjuros-dote-requerida ([Incarnum] pide Moldear conjuros de incarnum)', () => {
    const porDescriptor = dotesRequeridasPorDescriptor([
        { Id: 7, Nombre: 'Incarnum', Dotes_requeridas: [{ Id: 1100, Nombre: 'Moldear conjuros de incarnum' }] },
        { Id: 3, Nombre: 'Fuego', Dotes_requeridas: [] },
        { Id: 9, Nombre: 'Otro', Dotes_requeridas: [{ Id: 20, Nombre: 'A' }, { Id: 21, Nombre: 'B' }] },
        { Id: 4, Nombre: 'Sin el campo' },
    ]);
    const incarnum = { Descriptores: [{ Id: 3 }, { Id: 7 }] };

    it('solo guarda los descriptores que piden alguna dote', () => {
        expect([...porDescriptor.keys()].sort()).toEqual([7, 9]);
    });

    it('sin la dote de su descriptor, falta; con ella, no', () => {
        expect(conjuroSinSuDote(incarnum, porDescriptor, new Set([5]))).toBeTrue();
        expect(conjuroSinSuDote(incarnum, porDescriptor, new Set([1100]))).toBeFalse();
    });

    it('basta con una de las dotes del descriptor', () => {
        expect(conjuroSinSuDote({ Descriptores: [{ Id: 9 }] }, porDescriptor, new Set([21]))).toBeFalse();
    });

    it('un conjuro sin esos descriptores, o sin catálogo de descriptores, no pide nada', () => {
        expect(conjuroSinSuDote({ Descriptores: [{ Id: 3 }] }, porDescriptor, new Set())).toBeFalse();
        expect(conjuroSinSuDote({ Descriptores: [] }, porDescriptor, new Set())).toBeFalse();
        expect(conjuroSinSuDote(incarnum, dotesRequeridasPorDescriptor([]), new Set())).toBeFalse();
        expect(conjuroSinSuDote(null, porDescriptor, new Set())).toBeFalse();
    });
});
