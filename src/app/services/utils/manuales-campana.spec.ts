import { ManualesDeLaCampana, normalizarManualesAdmitidos, nombresDeManuales } from './manuales-campana';
import { deManualesNoAdmitidos, elementosConManual } from './personaje-oficialidad';

describe('Los manuales que admite una campaña', () => {
    const catalogo = [{ Id: 54, Nombre: 'Manual del jugador' }, { Id: 39, Nombre: 'Libris Mortis' }, { Id: 47, Nombre: 'Manual de monstruos' }];
    const jugador = new ManualesDeLaCampana([54, 47], catalogo, false);
    const master = new ManualesDeLaCampana([54, 47], catalogo, true);

    it('mira el manual por su id o, en la raza y el conjuro, por su nombre; lo que no tiene manual vale siempre', () => {
        expect(jugador.admite({ Manual: { Id: 54, Nombre: 'Manual del jugador' } })).toBeTrue();
        expect(jugador.admite({ Manual: { Id: 39, Nombre: 'Libris Mortis' } })).toBeFalse();
        expect(jugador.admite({ Manual: 'manual de Monstruos, Página: 135' })).toBeTrue();
        expect(jugador.admite({ Manual: 'Libris Mortis, Página: 35' })).toBeFalse();
        expect(jugador.admite({ Manual: null })).toBeTrue();
        expect(jugador.admite({ Manual: { Id: 0, Nombre: '' } })).toBeTrue();
        expect(jugador.admite(null)).toBeTrue();
    });

    it('a un jugador no se le ofrece; su máster lo ve marcado', () => {
        const lista = [{ Nombre: 'Elfo', Manual: 'Manual del jugador' }, { Nombre: 'Caminante', Manual: 'Libris Mortis' }];
        expect(jugador.ofrecidos(lista).map((uno) => uno.Nombre)).toEqual(['Elfo']);
        expect(jugador.ofrecidos(lista)).toBe(jugador.ofrecidos(lista));
        expect(master.ofrecidos(lista)).toBe(lista);
        expect(master.marca(lista[0])).toBe('');
        expect(master.marca(lista[1])).toBe('Manual no admitido');
    });

    it('en la compra también valen los que ya usa el personaje, y su máster no se los salta', () => {
        const compra = master.con([{ Manual: 'Libris Mortis' }, null]);
        expect(compra.ofrece({ Manual: { Id: 39 } })).toBeTrue();
        expect(compra.ofrece({ Manual: { Id: 2 } })).toBeFalse();
    });

    it('los de una política: sin repetir; ninguno, cualquiera', () => {
        expect(normalizarManualesAdmitidos([54, '47', 54, 0])).toEqual([54, 47]);
        expect(normalizarManualesAdmitidos([])).toBeNull();
        expect(normalizarManualesAdmitidos(null)).toBeNull();
        expect(nombresDeManuales([39, 54, 999], catalogo)).toEqual(['Manual del jugador', 'Libris Mortis']);
    });

    it('lo del personaje que no admite, por manual: oficial o no, sin lo que no tiene manual ni las dotes derivadas', () => {
        const personaje: any = {
            Conjuros: [{ Id: 1, Nombre: 'Luz', Manual: 'Manual del jugador' }, { Id: 2, Nombre: 'Toque vampírico mayor', Manual: 'Libris Mortis' }],
            Raciales: [{ Nombre: 'Visión en la oscuridad' }],
            DotesContextuales: [],
            Sortilegas: [],
        };
        const elementos = elementosConManual(personaje, {
            raza: { Nombre: 'Elfo', Oficial: true, Manual: 'Manual del jugador' },
            clases: [{ Nombre: 'Caminante', Oficial: true, Manual: { Id: 39, Nombre: 'Libris Mortis' } as any }],
        }, [{ Nombre: 'Rico', Manual: { Id: 2, Nombre: 'Arcanos desenterrados' } }]);
        expect(deManualesNoAdmitidos(elementos, jugador)).toEqual([
            'Libris Mortis (Clase: Caminante, Conjuro: Toque vampírico mayor)',
            'Arcanos desenterrados (Rico)',
        ]);
    });
});
