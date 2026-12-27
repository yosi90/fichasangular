import { ManualesDeLaCampana, limiteDeMascotas, manualesDelPersonaje, normalizarManualesAdmitidos, nombresDeManuales } from './manuales-campana';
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

    it('en un personaje guardado valen los de su campaña y los que ya usa; su máster ve marcado lo demás', () => {
        const politica = { manualesAdmitidos: [54], manualesQueUsa: [39] };
        const suyos = manualesDelPersonaje(politica, catalogo, false)!;
        expect([54, 39, 47].map((Id) => suyos.ofrece({ Manual: { Id } }))).toEqual([true, true, false]);
        expect(suyos.admiteTodos([54, 39])).toBeTrue();
        expect(suyos.admiteTodos([54, 47])).toBeFalse();
        expect(suyos.admiteTodos([])).toBeTrue();
        const delMaster = manualesDelPersonaje(politica, catalogo, true)!;
        expect(delMaster.ofrece({ Manual: { Id: 47 } })).toBeTrue();
        expect(delMaster.marca({ Manual: { Id: 47 } })).toBe('Manual no admitido');
        expect(manualesDelPersonaje({ manualesAdmitidos: null, manualesQueUsa: null }, catalogo, false)).toBeNull();
        expect(manualesDelPersonaje(null, catalogo, false)).toBeNull();
    });

    it('el familiar y el compañero cuentan por su manual y el de su plantilla; la montura, no', () => {
        const plantillas = [{ Id: 7, Nombre: 'Celestial', Manual: { Id: 47 } }, { Id: 8, Nombre: 'Espectral', Manual: { Id: 39 } }];
        const lobo = { Nombre: 'Lobo', Manual: { Id: 47 } };
        const criaturas = [lobo, { ...lobo, Plantilla: { Id: 7 } }, { ...lobo, Plantilla: { Id: 8 } }, { Nombre: 'Rata', Manual: { Id: 39 } }];
        const limite = limiteDeMascotas('companero', jugador, plantillas)!;
        expect(criaturas.map((una) => limite.ofrece(una))).toEqual([true, true, false, false]);
        const marcado = limiteDeMascotas('familiar', master, plantillas)!;
        expect(criaturas.map((una) => marcado.ofrece(una))).toEqual([true, true, true, true]);
        expect(criaturas.map((una) => marcado.marca(una))).toEqual(['', '', 'Manual no admitido', 'Manual no admitido']);
        expect(limiteDeMascotas('montura', jugador, plantillas)).toBeNull();
        expect(limiteDeMascotas('companero', null, plantillas)).toBeNull();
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
