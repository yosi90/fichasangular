import { Clase } from 'src/app/interfaces/clase';
import { Dote } from 'src/app/interfaces/dote';
import { getPrerequisiteDefinition } from 'src/app/components/shared/prerrequisito-editor/prerrequisito-editor.registry';
import { prerrequisitosDeClase } from './clase-formulario';
import { prerrequisitosDeDote } from './dote-formulario';
import { HabilidadParaPrerrequisitos, compararRangosHabilidad, sinLosRangosDe } from './prerrequisitos-evaluacion';

describe('los rangos en una habilidad personalizada como prerrequisito (`Custom`)', () => {
    // La personalizada 2 (Autohipnosis) y la habilidad 2 del catálogo (Artesanía 1) comparten id.
    const habilidades: HabilidadParaPrerrequisitos[] = [
        { id: 2, nombre: 'Artesanía 1', rangos: 9, idsExtras: [5, 6] },
        { id: 2, nombre: 'Autohipnosis', rangos: 4, idsExtras: [], custom: true },
    ];
    const cumple = (pedido: Record<string, unknown>) => compararRangosHabilidad(pedido, habilidades).cumple;

    it('cada pedido mira solo su catálogo', () => {
        expect(cumple({ Id_habilidad: 2, Habilidad: 'Autohipnosis', Cantidad: 4, Custom: true })).toBeTrue();
        expect(cumple({ Id_habilidad: 2, Habilidad: 'Autohipnosis', Cantidad: 5, Custom: true })).toBeFalse();
        expect(cumple({ Id_habilidad: 2, Habilidad: 'Artesanía 1', Cantidad: 9 })).toBeTrue();
        expect(cumple({ Id_habilidad: 5, Habilidad: 'Conocimiento de psiónica', Rangos: 1, Custom: true })).toBeFalse();
    });

    it('quitar los rangos de unos niveles no toca la personalizada del mismo id', () => {
        const antes = sinLosRangosDe(habilidades, [{ tipo: 'rangos', idElemento: 2, valor: 3 }]);
        expect(antes.map((h) => h.rangos)).toEqual([6, 4]);
    });

    it('la edición de una dote no pierde los requisitos que su formulario no ofrece', () => {
        const ficha = { Clave: 'idiomas_minimos', Valor: 3, Cantidad: 1, Opcional: 0, Frase: 'Hablar tres idiomas o más' };
        const { filas, conservados } = prerrequisitosDeDote({ Prerrequisitos: {
            ficha: [ficha], genero: [{ Id_genero: 2, Opcional: 0, Frase: 'Mujer' }], esencia_minima: [{ Cantidad: 1, Frase: 'Reserva de esencia 1' }],
        } } as unknown as Dote, new Set(['habilidad'] as const), () => 'u');
        expect(filas).toEqual([]);
        expect(conservados.map((c) => [c.clave, c.frase, c.fila?.id ?? null])).toEqual([['ficha', 'Hablar tres idiomas o más', null], ['genero', 'Mujer', 2]]);
        expect(conservados[0].item).toBe(ficha);
    });

    it('los editores la conservan con su marca, sin confundirla con la del catálogo', () => {
        const item = { Id_habilidad: 5, Habilidad: 'Conocimiento de psiónica', Opcional: 0, Requiere_extra: 0, Extras: [], Custom: true, Frase: 'Conocimiento de psiónica 4 rangos' };
        const tipos = new Set(['habilidad'] as const);
        const dote = prerrequisitosDeDote({ Prerrequisitos: { habilidad: [{ ...item, Cantidad: 4 }] } } as unknown as Dote, tipos, () => 'u');
        expect(dote.filas).toEqual([]);
        expect(dote.conservados[0].frase).toBe('Conocimiento de psiónica 4 rangos');
        const cuerpo = getPrerequisiteDefinition('habilidad').toPayload(dote.conservados[0].fila!, { getCatalogName: () => '' } as any) as Record<string, unknown>;
        expect([cuerpo['Id_habilidad'], cuerpo['Cantidad'], cuerpo['Custom']]).toEqual([5, 4, true]);

        const clase = prerrequisitosDeClase({ Prerrequisitos: { rangos_habilidad: [{ ...item, Rangos: 4 }] } } as unknown as Clase, tipos, () => 'u');
        expect(clase.filas).toEqual([]);
        expect(clase.conservados[0].item['Custom']).toBeTrue();
    });
});
