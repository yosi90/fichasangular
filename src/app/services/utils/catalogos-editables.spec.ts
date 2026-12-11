import { TIPOS_EDICION, tipoRolDeEdicion } from './catalogos-editables';

describe('catalogos-editables', () => {
    it('da el icono de la pestaña de «Modificar» de cada catálogo: el de su listado o el suyo', () => {
        TIPOS_EDICION.forEach((tipo) => expect(tipoRolDeEdicion(tipo)).withContext(tipo).not.toBeNull());
        expect(tipoRolDeEdicion('racial')).toBe('racial');
        expect(tipoRolDeEdicion('ventaja')).toBe('ventaja');
        expect(tipoRolDeEdicion('desventaja')).toBe('desventaja');
        expect(tipoRolDeEdicion('fusion')).toBe('fusion');
        expect(tipoRolDeEdicion('encantamiento')).toBe('aptitud-equipo');
        expect(tipoRolDeEdicion('tipo_criatura')).toBe('tipo-criatura');
    });
});
