import { leerResumenCampana } from './resumen-campana';

describe('leerResumenCampana', () => {
    it('lee el de la API y el de Firestore, con el id del documento si no viene dentro', () => {
        expect(leerResumenCampana({ i: 7, n: 'El paso gris', campaignRole: 'Master', membershipStatus: 'activo', isOwner: true, comercioRevision: 'a1' })).toEqual({
            id: 7, nombre: 'El paso gris', campaignRole: 'master', membershipStatus: 'activo', isOwner: true, comercioRevision: 'a1',
        });
        expect(leerResumenCampana({ role: 'otro', detailRevision: 'r2' }, '9')).toEqual({
            id: 9, nombre: 'Campaña 9', campaignRole: null, membershipStatus: null, detailRevision: 'r2',
        });
        expect(leerResumenCampana({ nombre: 'Sin id' })).toBeNull();
    });
});
