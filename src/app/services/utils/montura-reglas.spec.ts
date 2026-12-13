import { MonturaProgresion } from 'src/app/interfaces/monstruo';
import { FuenteMascota } from './mascota-cupos';
import {
    aptitudesMonturaDelNivel, monturaParaGuardar, MonturaDelPersonaje, nivelesDeLaMontura, valoresDeLaMontura,
} from './montura-reglas';

/** Una tabla de montura de prueba (la forma de `GET /monturas/progresion`), con sus incrementos épicos y una plantilla con RC. */
const PROGRESION: MonturaProgresion = {
    Tablas: [{
        Id: 7, Nombre: 'Tabla de prueba', Por_defecto: true,
        Incremento: { Dg_adicionales: 2, Armadura_natural: 2, Fuerza: 1, Inteligencia: 1 },
        Bonos: [
            { Nivel: 5, Dg_adicionales: 2, Armadura_natural: 4, Fuerza: 1, Inteligencia: 6, Rc_sobre_nivel: null },
            { Nivel: 8, Dg_adicionales: 4, Armadura_natural: 6, Fuerza: 2, Inteligencia: 7, Rc_sobre_nivel: null },
            { Nivel: 11, Dg_adicionales: 6, Armadura_natural: 8, Fuerza: 3, Inteligencia: 8, Rc_sobre_nivel: null },
            { Nivel: 15, Dg_adicionales: 8, Armadura_natural: 10, Fuerza: 4, Inteligencia: 9, Rc_sobre_nivel: 5 },
        ],
    }],
    Aptitudes: [
        { Id: 1, Tabla: 7, Nivel: 5, Destinatario: 'amo', Especial: { Id: 50, Nombre: 'Vínculo' }, Dote: null, Nota: null } as any,
        { Id: 2, Tabla: 7, Nivel: 5, Destinatario: 'mascota', Especial: { Id: 51, Nombre: 'Evasión mejorada' }, Dote: null, Nota: null } as any,
        { Id: 3, Tabla: 7, Nivel: 11, Destinatario: 'ambos', Especial: { Id: 52, Nombre: 'Compartir' }, Dote: null, Nota: null } as any,
    ],
    Tipo_prerrequisitos: null,
    Dado_dg_adicionales: null,
    Plantillas: [{ Id: 9, Nombre: 'Infernal', Rc_sobre_dg: 5, Rc_maximo: 25 }],
};

function fuente(nivel: number, datos: Record<string, unknown> = {}): FuenteMascota {
    return {
        idClase: 10, nombreClase: 'Clase de prueba', nivelActual: nivel, idEspecial: 99, nivelInicio: 5, divisor: 1, ajuste: 0, aporta: nivel,
        lista: { id: 1, nombre: 'Lista' }, soloListaPropia: false,
        datos: { Divisor: 1, Ajuste: 0, Lista: { Id: 1, Nombre: 'Lista' }, Solo_lista_propia: false, Incremento_desde: 20, Incremento_cada: 5, ...datos } as any,
    };
}

describe('montura-reglas', () => {
    it('a nivel 5 la tabla da sus bonos sin incrementos', () => {
        const niveles = nivelesDeLaMontura([fuente(5)], 5);
        const v = valoresDeLaMontura(PROGRESION, niveles, niveles.nivel, { inteligencia: 2, dados: 3 }, 0);
        expect([v.dgAdi, v.armaduraNatural, v.fuerza, v.inteligencia, v.rc]).toEqual([2, 4, 1, 6, null]);
    });

    it('a nivel 25 suma un incremento épico y su resistencia a conjuros', () => {
        const niveles = nivelesDeLaMontura([fuente(25)], 25);
        expect(niveles.incrementos).toBe(1);
        const v = valoresDeLaMontura(PROGRESION, niveles, niveles.nivel, { inteligencia: 2, dados: 3 }, 0);
        expect([v.dgAdi, v.armaduraNatural, v.fuerza, v.inteligencia, v.rc]).toEqual([10, 12, 5, 10, 30]);
    });

    it('la que solo mejora no la da, pero suma a su resistencia a conjuros y a sus incrementos', () => {
        const niveles = nivelesDeLaMontura([fuente(20), fuente(10, { Solo_mejora: true, Incremento_desde: 0, Incremento_cada: 5 })], 30);
        expect(niveles.nivel).toBe(20);
        expect(niveles.nivelRc).toBe(30);
        expect(niveles.incrementos).toBe(2);
    });

    it('la de Nivel_personaje_hasta aporta el nivel del amo hasta su tope', () => {
        const niveles = nivelesDeLaMontura([fuente(3, { Nivel_personaje_hasta: 20, Incremento_desde: null, Incremento_cada: null })], 12);
        expect(niveles.nivel).toBe(12);
    });

    it('la plantilla con RC da sus DG más el suyo, con su máximo', () => {
        const niveles = nivelesDeLaMontura([fuente(5)], 5);
        expect(valoresDeLaMontura(PROGRESION, niveles, 5, { inteligencia: 2, dados: 3 }, 9).rc).toBe(10);
        const altos = nivelesDeLaMontura([fuente(15)], 15);
        expect(valoresDeLaMontura(PROGRESION, altos, 15, { inteligencia: 2, dados: 30 }, 9).rc).toBe(25);
    });

    it('lo que da la tabla a su nivel, a ella y a su amo', () => {
        const tabla = PROGRESION.Tablas[0];
        const a5 = aptitudesMonturaDelNivel(PROGRESION, tabla, 5);
        expect(a5.especiales).toEqual([51]);
        expect(a5.delAmo.map((a) => a.Id)).toEqual([1]);
        const a11 = aptitudesMonturaDelNivel(PROGRESION, tabla, 11, [1]);
        expect(a11.especiales).toEqual([51, 52]);
        expect(a11.delAmo.map((a) => a.Id)).toEqual([3]);
    });

    it('para guardar conserva lo que eligió con los DG que le quedan, con sus PG medios, y, inactiva, no lleva RC', () => {
        const montura = {
            Id: 40, Id_companero: 40, Nombre: 'Trueno', Plantilla: { Id: 0, Nombre: '' },
            Dados_golpe: { Cantidad: '3', Tipo_dado: { Id: 3, Nombre: 'd8' }, Suma: 0 },
            Caracteristicas: { Fuerza: 18, Destreza: 13, Constitucion_modificador: 3, Inteligencia: 2 },
            Defensa: { Armadura_natural: 4 },
            Guardada: {
                nombre: 'Trueno', idMonstruo: 40, idPlantilla: 0, vida: 40, dgAdi: 2, armaduraNatural: 8, fuerza: 19, destreza: 13, inteligencia: 6,
                rc: 'No', habilidades: [{ idHabilidad: 1, idExtra: 0, rangos: 2 }], especiales: [],
                dotes: [{ idDote: 5, idExtra: 0, dg: 4 }, { idDote: 6, idExtra: 0, dg: 7 }], mejoras: [{ dg: 4, idCaracteristica: 1 }],
            },
        } as unknown as MonturaDelPersonaje;
        const niveles = nivelesDeLaMontura([fuente(5)], 5);
        const valores = valoresDeLaMontura(PROGRESION, niveles, 5, { inteligencia: 2, dados: 3 }, 0);
        const activa = monturaParaGuardar(montura, { valores, especiales: [51], dotes: [] });
        // Los medios de sus 5 DG de d8 con Con +3 (22 + 15), no los 40 de la ficha: Rol no tira los PG de una mascota (tanda 8n).
        expect(activa.vida).toBe(37);
        expect(activa.fuerza).toBe(18 + 1 + 1);
        expect(activa.armaduraNatural).toBe(8);
        expect(activa.dotes.map((d) => d.idDote)).toEqual([5]);
        expect(activa.especiales).toEqual([{ idEspecial: 51, idExtra: 0 }]);
        const inactiva = monturaParaGuardar(montura, null);
        expect(inactiva.inactiva).toBeTrue();
        expect(inactiva.rc).toBe('No');
        expect(inactiva.dgAdi).toBe(0);
        expect(inactiva.dotes).toEqual([]);
    });
});
