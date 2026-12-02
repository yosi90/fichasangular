import { sinLosQueIncluyeElTipo, subtiposQueIncluyeElTipo } from './subtipos-del-tipo';

describe('subtipos-del-tipo (C24, Races of the Dragon, pág. 4)', () => {
    const CATALOGO = [
        { Id: 3, Nombre: 'Sangre dracónica', Incluido_en_tipo: { Id: 7, Nombre: 'Dragón' } },
        { Id: 16, Nombre: 'Reptiliano', Incluido_en_tipo: null },
        { Id: 20, Nombre: 'Sin el dato' },
    ] as any;

    it('los que incluye un tipo, del dato del catálogo', () => {
        expect(subtiposQueIncluyeElTipo(CATALOGO, [7])).toEqual([{ Id: 3, Nombre: 'Sangre dracónica' }]);
        expect(subtiposQueIncluyeElTipo(CATALOGO, [1, 0])).toEqual([]);
        expect(subtiposQueIncluyeElTipo(null, [7])).toEqual([]);
    });

    it('la criatura de ese tipo no los tiene', () => {
        const subtipos = [{ Id: 16, Nombre: 'Reptiliano' }, { Id: 3, Nombre: 'Sangre dracónica' }];
        expect(sinLosQueIncluyeElTipo(subtipos, CATALOGO, 7)).toEqual([{ Id: 16, Nombre: 'Reptiliano' }]);
        expect(sinLosQueIncluyeElTipo(subtipos, CATALOGO, 1)).toEqual(subtipos);
    });
});
