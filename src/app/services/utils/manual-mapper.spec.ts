import { citaDelManual, etiquetaManual, normalizeManualOpcional } from './manual-mapper';

describe('manual-mapper', () => {
    it('enseña el manual con su página, sin página si no la dice, y el texto de «sin manual» si falta', () => {
        expect(etiquetaManual({ Id: 1, Nombre: 'Manual del jugador 1', Pagina: 118 })).toBe('Manual del jugador 1 (p. 118)');
        expect(etiquetaManual({ Id: 1, Nombre: ' Manual ', Pagina: 0 })).toBe('Manual');
        expect(etiquetaManual(null)).toBe('Sin manual');
        expect(etiquetaManual({ Id: 0, Nombre: '', Pagina: 4 }, 'No disponible')).toBe('No disponible');
    });

    it('lee el manual que puede no venir, con la página que puede faltar', () => {
        expect(normalizeManualOpcional({ Id: 3, Nombre: 'Manual del jugador 1', Pagina: 55 })).toEqual({ Id: 3, Nombre: 'Manual del jugador 1', Pagina: 55 });
        expect(normalizeManualOpcional({ Id: 3, Nombre: 'Manual del jugador 1', Pagina: null })).toEqual({ Id: 3, Nombre: 'Manual del jugador 1', Pagina: null });
        expect(normalizeManualOpcional(null)).toBeNull();
        expect(normalizeManualOpcional('Manual del jugador 1')).toBeNull();
    });

    it('cita el manual entre paréntesis, con «pág.» solo si hay página, y nada sin manual', () => {
        expect(citaDelManual({ Nombre: 'Manual del jugador 1', Pagina: 55 })).toBe('(Manual del jugador 1, pág. 55)');
        expect(citaDelManual({ Nombre: 'Manual del jugador 1', Pagina: null })).toBe('(Manual del jugador 1)');
        expect(citaDelManual({ Nombre: ' ', Pagina: 4 })).toBe('');
        expect(citaDelManual(null)).toBe('');
    });
});
