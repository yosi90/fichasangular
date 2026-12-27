import { cambiosDeLaSubida, EntradaCambiosSubida } from './subida-nivel-vista';

describe('cambiosDeLaSubida', () => {
    const personaje = (extra: Record<string, unknown>) => ({ Fuerza: 14, Sabiduria: 15, Ataque_base: '+3', Raciales: [{ Id: 1, Nombre: 'Alerta (línea de sangre)' }], ...extra });
    const cambios = (despues: Record<string, unknown>, elecciones: unknown[]) => cambiosDeLaSubida({
        antes: personaje({}), despues: personaje(despues), clase: { Nombre: 'Guerrero' }, nivelClase: 4, nivelNuevo: 5, pg: null, tirada: null, caras: 10,
        elecciones, nombreConjuro: () => '',
    } as unknown as EntradaCambiosSubida);

    it('dice los rasgos que llegan con el nivel, sin los que ya tenía', () => {
        const filas = cambios({ Raciales: [{ Id: 1, Nombre: 'Alerta (línea de sangre)' }, { Id: 2, Nombre: 'Protección contra el mal 1/día (línea de sangre)' }] }, []);
        expect(filas.find((f) => f.que === 'Rasgos')?.ahora).toBe('Protección contra el mal 1/día (línea de sangre)');
        expect(cambios({}, []).some((f) => f.que === 'Rasgos')).toBeFalse();
    });

    it('dice los rangos con la especialidad de cada habilidad', () => {
        const Habilidades = [{ Id: 3, Nombre: 'Artesanía', Extra: 'Alfarería' }, { Id: 4, Nombre: 'Artesanía', Extra: 'Herrería' }, { Id: 9, Nombre: 'Trepar', Extra: '' }];
        const filas = cambios({ Habilidades }, [3, 4, 9].map((idElemento) => ({ tipo: 'rangos', idElemento, valor: 1 })));
        expect(filas.find((f) => f.que === 'Habilidades')?.ahora).toBe('Artesanía (Alfarería) +1, Artesanía (Herrería) +1, Trepar +1');
    });

    it('una aptitud que ya tenía sin su extra no es nueva; otra igual, sí, sin repetir el extra que ya dice su nombre', () => {
        const antes = [{ Nombre: 'Vínculo', Extra: '' }, { Nombre: 'Fuente', Extra: '' }];
        const filas = cambiosDeLaSubida({
            antes: personaje({ Claseas: antes }), clase: { Nombre: 'Druida' }, nivelClase: 2, nivelNuevo: 2, pg: null, tirada: null, caras: 8, elecciones: [], nombreConjuro: () => '',
            despues: personaje({ Claseas: [{ Nombre: 'Vínculo', Extra: 'Compañero animal' }, antes[1], { Nombre: 'Fuente', Extra: 'Fuego' }, { Nombre: 'Compartir (Compañero animal)', Extra: 'Compañero animal' }] }),
        } as unknown as EntradaCambiosSubida);
        expect(filas.find((f) => f.que === 'Aptitudes')?.ahora).toBe('Fuente (Fuego), Compartir (Compañero animal)');
    });

    it('a dónde van los conjuros diarios adicionales del nivel', () => {
        const fila = (nivelClaseAplicado: number, nivelConjuro: number) => ({ idClaseAplicada: 90, nivelClaseAplicado, idClaseObjetivo: 8, nivelConjuro });
        const filas = cambiosDeLaSubida({
            antes: personaje({ ConjurosAdicionales: { selecciones: [fila(1, 1)] } }), clase: { Id: 90, Nombre: 'Discípulo del dragón' }, nivelClase: 2, nivelNuevo: 7,
            pg: null, tirada: null, caras: 12, elecciones: [], nombreConjuro: () => '',
            despues: personaje({ ConjurosAdicionales: { selecciones: [fila(1, 1), fila(2, 2)] }, desgloseClases: [{ Id: 8, Nombre: 'Hechicero', Nivel: 5 }] }),
        } as unknown as EntradaCambiosSubida);
        expect(filas.find((f) => f.que === 'Conjuros al día')).toEqual(jasmine.objectContaining({ ahora: '+1 de hechicero de nivel 2', porque: 'Discípulo del dragón 2' }));
    });

    it('una característica que sube por un rasgo no es el incremento del nivel', () => {
        const filas = cambios({ Fuerza: 15, Sabiduria: 16 }, [{ tipo: 'incremento', idElemento: 1, valor: 1 }]);
        expect(filas.find((f) => f.que === 'Fuerza')?.porque).toBe('Incremento del nivel 5');
        expect(filas.find((f) => f.que === 'Sabiduría')?.porque).toBe('Nivel 5 del personaje');
    });
});
