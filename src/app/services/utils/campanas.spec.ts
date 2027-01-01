import { idCampanaDelEspacio, llevaElGrupo, tramasParaElegir } from './campanas';

describe('campanas', () => {
    it('saca la campaña de su espacio, y de otro espacio, ninguna', () => {
        expect(idCampanaDelEspacio('campana-47')).toBe(47);
        for (const otro of ['campana-', 'campana-47-x', 'campana-0', 'mesa-47', '', null, undefined])
            expect(idCampanaDelEspacio(otro)).withContext(`${otro}`).toBeNull();
    });

    it('el grupo lo lleva el máster o, en una de la aventura, su propietario', () => {
        expect(llevaElGrupo({ campaignRole: 'master' })).toBeTrue();
        expect(llevaElGrupo({ campaignRole: 'jugador', propietarioDeAventura: true })).toBeTrue();
        for (const otra of [{ campaignRole: 'jugador' as const }, { campaignRole: null }, {}, null, undefined])
            expect(llevaElGrupo(otra)).withContext(JSON.stringify(otra)).toBeFalse();
    });

    it('da las tramas con sus subtramas, como se eligen', () => {
        const trama = { id: 1, nombre: 'La mina', visibleParaJugadores: true, subtramas: [{ id: 2, nombre: 'El pozo', visibleParaJugadores: false }] };
        expect(tramasParaElegir([trama] as Parameters<typeof tramasParaElegir>[0])).toEqual([
            { Id: 1, Nombre: 'La mina', VisibleParaJugadores: true, Subtramas: [{ Id: 2, Nombre: 'El pozo', VisibleParaJugadores: false }] },
        ]);
    });
});
