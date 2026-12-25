import { contarArmasNaturalesDelTipo } from './armas-naturales';
import { evaluarElegibilidadDote } from './dote-elegibilidad';
import { RasgosDeLaFicha, compararConLaFicha } from './prerrequisitos-de-ficha';

describe('prerrequisitos-de-ficha', () => {
    const cumple = (entry: Record<string, unknown>, rasgos: RasgosDeLaFicha, idExtra = 0) => {
        const r = compararConLaFicha(entry, rasgos, idExtra);
        return r.evaluable ? r.cumple : null;
    };

    it('las cifras: la maniobrabilidad, los idiomas y el alcance', () => {
        expect(cumple({ Clave: 'maniobrabilidad', Valor: 3 }, { idManiobrabilidad: 4 })).toBeTrue();
        expect(cumple({ Clave: 'maniobrabilidad', Valor: 3 }, { idManiobrabilidad: 0 })).toBeFalse();
        expect(cumple({ Clave: 'idiomas_minimos', Valor: 4 }, { idiomas: 3 })).toBeFalse();
        expect(cumple({ Clave: 'idiomas_minimos', Valor: 4 }, { idiomas: 4 })).toBeTrue();
        expect(cumple({ Clave: 'alcance_natural', Valor: 10 }, { alcance: 5 })).toBeFalse();
    });

    it('lo que no tiene que ser o tener', () => {
        expect(cumple({ Clave: 'sin_caracteristica', Valor: 3 }, { sinCaracteristicas: [3] })).toBeTrue();
        expect(cumple({ Clave: 'sin_caracteristica', Valor: 3 }, { sinCaracteristicas: [] })).toBeFalse();
        expect(cumple({ Clave: 'no_tipo_criatura', Valor: 2 }, { tiposCriatura: [11, 2] })).toBeFalse();
        expect(cumple({ Clave: 'no_subtipo', Valor: 3 }, { subtipos: [1] })).toBeTrue();
    });

    it('las armas naturales de un tipo, en la forma en que más tiene', () => {
        const arma = (Id_arma_natural: number, Cantidad: number, resto = {}) => ({ Id_arma_natural, Arma_natural: `${Id_arma_natural}`, Cantidad, ...resto }) as any;
        const raza = { Armas_naturales: [arma(1, 1)] };
        const licantropo = { Armas_naturales: [arma(2, 2, { Modo: 'suma', Forma: 'hibrida' })] };
        expect(contarArmasNaturalesDelTipo(2, raza)).toBe(0);
        expect(contarArmasNaturalesDelTipo(2, raza, [licantropo])).toBe(2);
        const armasNaturales = (id: number) => contarArmasNaturalesDelTipo(id, raza, [licantropo]);
        expect(cumple({ Clave: 'arma_natural', Valor: 2, Cantidad: 2 }, { armasNaturales })).toBeTrue();
        expect(cumple({ Clave: 'arma_natural', Valor: 5, Cantidad: 1 }, { armasNaturales })).toBeFalse();
    });

    it('su deidad: los pasos de su alineamiento y su arma', () => {
        const deidad = (ley: number, moral: number, competenteConSuArma = false) => ({ alineamiento: { ley, moral }, idBasico: 0, competenteConSuArma });
        const alineamiento = { ley: 1, moral: 1 };
        expect(cumple({ Clave: 'alineamiento_deidad' }, { alineamiento, deidad: deidad(0, 1) })).toBeTrue();
        expect(cumple({ Clave: 'alineamiento_deidad' }, { alineamiento, deidad: deidad(0, 0) })).toBeFalse();
        expect(cumple({ Clave: 'alineamiento_deidad' }, { alineamiento, deidad: null })).toBeFalse();
        expect(cumple({ Clave: 'arma_de_la_deidad' }, { deidad: deidad(0, 0, true) })).toBeTrue();
        expect(cumple({ Clave: 'arma_de_la_deidad' }, { deidad: null })).toBeFalse();
        expect(cumple({ Clave: 'deidad_no', Valor: 5 }, { deidad: null })).toBeTrue();
    });

    it('la resistencia a la energía elegida: sin elegirla, alguna', () => {
        const pide = { Clave: 'resistencia_energia_elegida' };
        expect(cumple(pide, { energiasQueResiste: [4] })).toBeTrue();
        expect(cumple(pide, { energiasQueResiste: [] })).toBeFalse();
        expect(cumple(pide, { energiasQueResiste: [4] }, 4)).toBeTrue();
        expect(cumple(pide, { energiasQueResiste: [4] }, 5)).toBeFalse();
    });

    it('sin el dato o con una clave que no conoce, no se puede comprobar', () => {
        expect(cumple({ Clave: 'idiomas_minimos', Valor: 4 }, {})).toBeNull();
        expect(cumple({ Clave: 'otra', Valor: 4 }, { idiomas: 9 })).toBeNull();
    });

    it('la dote los comprueba, y el género', () => {
        const contexto = (idiomas: number, genero: string) => ({ genero, rasgosDeFicha: { idiomas }, dotes: [], nivelesClase: [], identidad: { razas: [], tiposCriatura: [], subtipos: [] } }) as any;
        const estado = (prerrequisitos: object, ctx: any) => evaluarElegibilidadDote({ dote: { Id: 1, Nombre: 'X', Prerrequisitos: prerrequisitos } as any, contexto: ctx }).estado;
        const idiomas = { ficha: [{ Clave: 'idiomas_minimos', Valor: 4, Cantidad: 1, Opcional: 0, Frase: 'Hablar cuatro idiomas o más' }] };
        const mujer = { genero: [{ Id_genero: 2, Genero_nombre: 'Hembra', Opcional: 0, Frase: 'Género hembra' }] };
        expect(estado(idiomas, contexto(4, 'Macho'))).toBe('eligible');
        expect(estado(idiomas, contexto(1, 'Macho'))).toBe('blocked_failed');
        expect(estado(mujer, contexto(1, 'Hembra'))).toBe('eligible');
        expect(estado(mujer, contexto(1, 'Macho'))).toBe('blocked_failed');
    });
});
