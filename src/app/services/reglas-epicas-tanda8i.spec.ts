import { Dote } from 'src/app/interfaces/dote';
import { normalizeClase } from './clase.service';
import { normalizeEspecial } from './especial.service';
import { NuevoPersonajeService } from './nuevo-personaje.service';
import { extrasDisponiblesDeDote, opcionesDeExtrasDeDote } from './utils/dote-mapper';
import { idsDeExtrasDisponiblesPorClave } from './utils/dote-formulario';
import { extrasDeCriaturaDeLaDote, motivoSinExtrasDeCriatura } from './utils/dote-extras-de-criatura';
import { normalizeConjuroElegido } from './utils/dote-mapper';
import { leerFamiliarProgresion } from './utils/monstruo-mapper';

// Tanda 8i de las reglas épicas: la montura especial en el contrato (`Otorga_montura` y lo de la montura en la `Mascota`
// de la tabla de la clase) y dos propuestas de la revisión de duplicados de la 8h. Con las correcciones del máster: el
// *Conjuro de familiar* que se repite cada 10 niveles desde el 21 (`Repite_cada`, E5) y el conjuro que puede lanzar
// (`Conjuro_elegido.Conocido`, E6).

function dote(parcial: Partial<Dote> & { Id: number; Nombre: string; }): Dote {
    return {
        Descripcion: '', Beneficio: '', Normal: '', Especial: '',
        Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
        Tipos: [], Repetible: 0, Repetible_distinto_extra: 0, Repetible_comb: 0, Comp_arma: 0, Oficial: true,
        Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0 },
        Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] },
        Extras_de_todo_el_catalogo: { Armas: false, Armaduras: false, Escuelas: false, Habilidades: false },
        Modificadores: {},
        Prerrequisitos: {},
        ...parcial,
    } as Dote;
}

describe('Reglas épicas, tanda 8i', () => {
    describe('un solo lector de Extras_disponibles (propuesta 1 de la revisión de duplicados de la 8h)', () => {
        const penetrar = dote({
            Id: 1, Nombre: 'Penetrar reducción al daño',
            Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [],
                Materiales: [{ Id: 3, Nombre: 'Plata alquímica' }, { Id: 4, Nombre: 'Hierro frío' }] },
        });
        const resistencia = dote({
            Id: 2, Nombre: 'Resistencia a la energía',
            Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [], Energias: [{ Id: 10, Nombre: 'Frío' }] },
        });
        const soltura = dote({
            Id: 3, Nombre: 'Soltura con un arma',
            Extras_disponibles: { Armas: [{ Id: 30, Nombre: 'Espada larga' }], Armaduras: [], Escuelas: [], Habilidades: [] },
        });

        it('los extras seguidos incluyen los materiales y las energías', () => {
            expect(extrasDisponiblesDeDote(penetrar).map((e) => e.Nombre)).toEqual(['Plata alquímica', 'Hierro frío']);
            expect(extrasDisponiblesDeDote(resistencia).map((e) => e.Id)).toEqual([10]);
            expect(extrasDisponiblesDeDote(soltura).map((e) => e.Id)).toEqual([30]);
            expect(extrasDisponiblesDeDote(null)).toEqual([]);
        });

        it('las opciones del «Extra» de las filas de dotes de la plantilla y el monstruo, también de material o energía', () => {
            expect(opcionesDeExtrasDeDote([penetrar, resistencia], 2)).toEqual([{ id: 10, nombre: 'Frío' }]);
        });

        it('los ids por clave del formulario de dotes, con los del conjuro elegido', () => {
            const familiar = dote({
                Id: 4, Nombre: 'Conjuro de familiar',
                Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [{ Id: 0, Nombre: 'Elegir' }] },
                Conjuro_elegido: { Tipo: 'arcano', Nivel_maximo: 8, Coste_material_maximo: 1, Sin_coste_px: true,
                    Conjuros: [{ Id: 401, Nombre: 'Luz' }] },
            } as any);
            expect(idsDeExtrasDisponiblesPorClave(penetrar)).toEqual({
                armas: [], armaduras: [], escuelas: [], habilidades: [], materiales: [3, 4], energias: [], dragones: [], opciones: [], conjuros: [],
            });
            expect(idsDeExtrasDisponiblesPorClave(familiar)).toEqual({
                armas: [], armaduras: [], escuelas: [], habilidades: [0], materiales: [], energias: [], dragones: [], opciones: [], conjuros: [401],
            });
        });
    });

    describe('las marcadas del cuerpo que siguen sin cumplir (propuesta 2)', () => {
        const marcadasDelCuerpoQueSiguen = NuevoPersonajeService.prototype.marcadasDelCuerpoQueSiguen;

        it('son las de dotesSinSusPrerrequisitos marcadas en el cuerpo, con el mismo extra (-1, 0 o nada, sin extra)', () => {
            const sinEllos = [
                { idDote: 10, idExtra: 0, origen: 'Druida 2', nombre: 'Forma salvaje Diminuta', razones: [], nivel: 2 },
                { idDote: 11, idExtra: 5, origen: 'Nivel 3', nombre: 'Soltura con un arma', razones: [], nivel: 3 },
                { idDote: 12, idExtra: 0, origen: 'Nivel 6', nombre: 'Otra', razones: [], nivel: 6 },
            ];
            const cuerpo = [
                { idDote: 10, idExtra: -1, sinPrerrequisitos: true },
                { idDote: 11, idExtra: 6, sinPrerrequisitos: true },
                { idDote: 12, idExtra: 0 },
            ];
            expect(marcadasDelCuerpoQueSiguen.call({} as any, cuerpo, sinEllos).map((d) => d.idDote)).toEqual([10]);
            expect(marcadasDelCuerpoQueSiguen.call({} as any, null, sinEllos)).toEqual([]);
        });
    });

    describe('la montura en el contrato', () => {
        it('la aptitud dice si da una montura', () => {
            expect(normalizeEspecial({ Id: 1, Nombre: 'Montura especial', Otorga_montura: true }).Otorga_montura).toBeTrue();
            expect(normalizeEspecial({ Id: 2, Nombre: 'Compañero animal' }).Otorga_montura).toBeFalse();
        });

        it('la Mascota de la tabla de la clase trae lo de la montura', () => {
            const clase = normalizeClase({
                Id: 9, Nombre: 'Guardia negro',
                Desglose_niveles: [{ Nivel: 5, Especiales: [{
                    Especial: { Id: 7, Nombre: 'Siervo infernal', Otorga_montura: true },
                    Mascota: { Divisor: 1, Ajuste: 0, Lista: { Id: 9, Nombre: 'Guardia negro' }, Id_tabla_montura: 2,
                        Solo_mejora: false, Incremento_desde: 10, Incremento_cada: 5, Nivel_personaje_hasta: 20 },
                }] }],
            });
            const mascota = clase.Desglose_niveles[0].Especiales[0].Mascota!;
            expect([mascota.Id_tabla_montura, mascota.Solo_mejora, mascota.Incremento_desde, mascota.Incremento_cada,
                mascota.Nivel_personaje_hasta]).toEqual([2, false, 10, 5, 20]);
            const sinMontura = normalizeClase({
                Id: 1, Nombre: 'Druida',
                Desglose_niveles: [{ Nivel: 1, Especiales: [{ Especial: { Id: 3 }, Mascota: { Divisor: 1, Ajuste: 0, Lista: { Id: 1 } } }] }],
            }).Desglose_niveles[0].Especiales[0].Mascota!;
            expect([sinMontura.Id_tabla_montura, sinMontura.Solo_mejora, sinMontura.Nivel_personaje_hasta]).toEqual([null, false, null]);
        });
    });

    describe('las correcciones del máster', () => {
        it('E5: la fila del familiar épico que se repite (`Repite_cada`), y sin él, una sola vez', () => {
            const progresion = leerFamiliarProgresion({ Tablas: [{ Id: 1, Nombre: 'MJ', Por_defecto: true, Bonos: [], Aptitudes: [
                { Id: 7, Nivel: 21, Dote: { Id: 3439, Nombre: 'Conjuro de familiar' }, Destinatario: 'amo', Nota: null, Repite_cada: 10 },
                { Id: 8, Nivel: 1, Especial: { Id: 2, Nombre: 'Alerta' }, Destinatario: 'amo', Nota: null },
            ] }], Plantillas: [] });
            expect(progresion.Tablas[0].Aptitudes.map((a) => [a.Nivel, a.Repite_cada])).toEqual([[1, null], [21, 10]]);
        });

        describe('E6: el conjuro que conoce o que puede lanzar', () => {
            const conConjuro = (conocido: boolean) => dote({
                Id: 9, Nombre: conocido ? 'Conjuro de familiar' : 'Conjuro espontáneo',
                Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0, Extra_conjuro: 1 } as any,
                Conjuro_elegido: normalizeConjuroElegido({ Conocido: conocido }),
            });
            const criatura = {
                armasNaturales: [], ataquesEspeciales: [], sortilegas: [],
                conjuros: [{ Id: 1, Nombre: 'Bendecir' }],
                conjurosLanzables: () => [{ Id: 2, Nombre: 'Curar heridas graves', Nivel_clase: [{ Id_clase: 4, Nivel: 3 }] }],
            };

            it('el mapper lee `Conocido` (sin él, uno que puede lanzar)', () => {
                expect(normalizeConjuroElegido({ Conocido: true }).Conocido).toBeTrue();
                expect(normalizeConjuroElegido({}).Conocido).toBeFalse();
            });

            it('uno que puede lanzar ofrece también los de su lista y sus dominios que no ha elegido; desde la tanda 8o, uno que conoce también (los «conoce»)', () => {
                expect(extrasDeCriaturaDeLaDote(conConjuro(false), criatura).map((e) => e.Nombre)).toEqual(['Bendecir', 'Curar heridas graves']);
                expect(extrasDeCriaturaDeLaDote(conConjuro(true), criatura).map((e) => e.Nombre)).toEqual(['Bendecir', 'Curar heridas graves']);
            });

            it('el motivo sin ninguno dice «conoce» o «puede lanzar»', () => {
                const arcano = (conocido: boolean) => dote({ Id: 9, Nombre: 'x',
                    Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0, Extra_conjuro: 1 } as any,
                    Conjuro_elegido: normalizeConjuroElegido({ Tipo: 'arcano', Conocido: conocido }) });
                expect(motivoSinExtrasDeCriatura(arcano(true))).toContain('No conoce');
                expect(motivoSinExtrasDeCriatura(arcano(false))).toContain('No puede lanzar');
            });
        });
    });
});
