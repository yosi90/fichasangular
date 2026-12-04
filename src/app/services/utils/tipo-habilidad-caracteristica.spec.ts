import { caracteristicaDeHabilidadPorTipo, normalizarHabilidadesCaracteristica } from './tipo-habilidad-caracteristica';

describe('tipo-habilidad-caracteristica', () => {
    const muertoViviente = {
        Habilidades_caracteristica: [{ Id_habilidad: 8, Habilidad: 'Concentración', Id_caracteristica: 6, Caracteristica: 'Carisma' }],
    };

    it('da la característica que el tipo cambia a una habilidad, por su id (el muerto viviente, Carisma en Concentración)', () => {
        expect(caracteristicaDeHabilidadPorTipo(muertoViviente, 8)).toBe('Carisma');
        expect(caracteristicaDeHabilidadPorTipo(muertoViviente, 9)).toBeNull();
    });

    it('un tipo sin el dato (o una caché anterior) no cambia ninguna', () => {
        expect(caracteristicaDeHabilidadPorTipo({ Habilidades_caracteristica: [] }, 8)).toBeNull();
        expect(caracteristicaDeHabilidadPorTipo({}, 8)).toBeNull();
        expect(caracteristicaDeHabilidadPorTipo(null, 8)).toBeNull();
    });

    it('normaliza la lista del contrato y descarta lo que no sirve', () => {
        expect(normalizarHabilidadesCaracteristica([
            { Id_habilidad: '8', Habilidad: 'Concentración', Id_caracteristica: '6', Caracteristica: 'Carisma' },
            { Id_habilidad: 0, Habilidad: 'Nada', Id_caracteristica: 6, Caracteristica: 'Carisma' },
            { Id_habilidad: 9, Habilidad: 'Sin característica', Id_caracteristica: 0, Caracteristica: 'Indefinido' },
        ])).toEqual([{ Id_habilidad: 8, Habilidad: 'Concentración', Id_caracteristica: 6, Caracteristica: 'Carisma' }]);
        expect(normalizarHabilidadesCaracteristica(null)).toEqual([]);
    });
});
