import { Dote } from 'src/app/interfaces/dote';
import { CompaneroMonstruoDetalle } from 'src/app/interfaces/monstruo';
import { leerCompaneroProgresion, leerMonturaProgresion } from './utils/monstruo-mapper';
import { construirCompaneroParaGuardar, pgMediosDelCompanero, vidaMediaDelMonstruo } from './utils/mascota-payload';
import { dotesParaLosPg, pgDeLasDotesDeLaMascota, pgMediosDeLaMascota } from './utils/mascota-pg';
import { monturaParaGuardar, MonturaDelPersonaje, ValoresMontura } from './utils/montura-reglas';

// Tanda 8n de las reglas épicas: los PG de las mascotas con una sola regla, como la API (E1-E3 de la revisión del máster de
// la 8m): lo que dan sus dotes (Dureza, de sus `Modificadores`), el dado de sus DG adicionales (d8, `Dado_dg_adicionales`
// de su progresión) y la fracción de los DG de su monstruo.

const D8 = { Id: 3, Nombre: 'd8' };
const DUREZA = { Id: 43, Nombre: 'Dureza', Modificadores: { Pg_a: 3 } } as unknown as Dote;
const MEJORADA = { Id: 383, Nombre: 'Dureza mejorada', Modificadores: { Pg_a_n: 1 } } as unknown as Dote;
const CATALOGO: Record<number, Dote> = { 43: DUREZA, 383: MEJORADA };
const doteDelCatalogo = (id: number) => CATALOGO[id];

/** Una dote de su monstruo (la forma de `GET /monstruos`, con su `Dote` completa). */
function deSuMonstruo(dote: Dote) {
    return { Dote: dote, Contexto: { Entidad: 'Monstruo', Id_extra: -1 } };
}

/** Un compañero de prueba: su monstruo (DG, dado y Constitución), sus DG adicionales y sus dotes. */
function companero(cantidad: string, dado: string, mod: number, dgAdi = 0, dotes: any[] = [], datos: Partial<CompaneroMonstruoDetalle> = {}) {
    return {
        Id: 1, Id_companero: 1, Nombre: 'Prueba', Plantilla: { Id: 0, Nombre: '' }, Dg_adi: dgAdi, Trucos_adi: 0,
        Dados_golpe: { Cantidad: cantidad, Tipo_dado: { Id: 0, Nombre: dado }, Suma: 0 },
        Caracteristicas: { Fuerza: 10, Destreza: 10, Constitucion_modificador: mod, Inteligencia: 2 },
        Defensa: { Armadura_natural: 0 }, Habilidades: [], Especiales: [], Dotes: dotes, Dotes_monstruo: dotes.filter((d) => d.Contexto.Entidad === 'Monstruo'),
        ...datos,
    } as unknown as CompaneroMonstruoDetalle;
}

describe('Reglas épicas, tanda 8n', () => {
    describe('la regla de los PG de una mascota', () => {
        it('el glotón y el tejón terrible con su Dureza: 28 (MM, 3d8+15)', () => {
            expect(pgMediosDeLaMascota({ dados: '3', caras: 8, modConstitucion: 4, pgDotes: 3 })).toBe(28);
            const gloton = companero('3', 'd8', 4, 0, [deSuMonstruo(DUREZA)]);
            expect(pgMediosDelCompanero(gloton, 0, 4)).toBe(28);
            expect(construirCompaneroParaGuardar(gloton, [], doteDelCatalogo).vida).toBe(28);
        });

        it('el sabueso élfico con sus DG adicionales de d8: 24 (con d10, 26)', () => {
            const sabueso = companero('2', 'd10', 1, 2, [], { Dado_dg_adicionales: D8 });
            expect(construirCompaneroParaGuardar(sabueso).vida).toBe(24);
            expect(construirCompaneroParaGuardar({ ...sabueso, Dado_dg_adicionales: null }).vida).toBe(26);
        });

        it('el sapo del siervo infernal con 2 DG: ¼ d8 y 2d8, 10', () => {
            expect(pgMediosDeLaMascota({ dados: '1/4', caras: 8, modConstitucion: 0, adicionales: 2, carasAdicionales: 8 })).toBe(10);
            expect(pgMediosDeLaMascota({ dados: '1/4', caras: 8, modConstitucion: 0 })).toBe(1);
            // Al menos 1 por DG, con la fracción como uno.
            expect(pgMediosDeLaMascota({ dados: '1/4', caras: 4, modConstitucion: -5, adicionales: 2 })).toBe(3);
        });

        it('cuenta la Dureza de su monstruo una vez y cada una de las que eligió con sus DG', () => {
            const elegida = { Dote: { Id: 43, Nombre: 'Dureza' }, Contexto: { Entidad: 'personaje', Id_extra: 0, Dg: 6 } };
            const deSuTabla = { Dote: { Id: 43, Nombre: 'Dureza' }, Contexto: { Entidad: 'personaje', Id_extra: 0 } };
            const mascota = companero('3', 'd8', 4, 3, [deSuMonstruo(DUREZA), deSuTabla, elegida]);
            expect(dotesParaLosPg(mascota).length).toBe(2);
            expect(pgDeLasDotesDeLaMascota(mascota, 6, doteDelCatalogo)).toBe(6);
            // Dureza mejorada, +1 por DG (los enteros: los de su monstruo y los adicionales).
            const conMejorada = companero('3', 'd8', 0, 3, [{ Dote: { Id: 383, Nombre: '' }, Contexto: { Entidad: 'personaje', Id_extra: 0, Dg: 6 } }]);
            expect(pgDeLasDotesDeLaMascota(conMejorada, 6, doteDelCatalogo)).toBe(6);
            expect(pgDeLasDotesDeLaMascota(conMejorada, 6)).toBe(0);
        });

        it('el familiar con las dotes de su monstruo', () => {
            const familiar = { Dados_golpe: { Cantidad: '1/2', Tipo_dado: { Id: 3, Nombre: 'd8' }, Suma: 0 },
                Caracteristicas: { Constitucion_modificador: 0 }, Dotes: [deSuMonstruo(DUREZA), { Dote: MEJORADA, Contexto: { Entidad: 'personaje' } }] } as any;
            expect(vidaMediaDelMonstruo(familiar)).toBe(2 + 3);
        });
    });

    describe('la montura', () => {
        const valores: ValoresMontura = { tabla: null, incrementos: 0, dgAdi: 2, armaduraNatural: 0, fuerza: 0, inteligencia: 3, rc: null };

        it('el sapo del siervo infernal con sus 2 DG de d8, y sus PG siempre los medios', () => {
            const sapo = {
                Id: 15, Id_companero: 15, Nombre: 'Sapo', Plantilla: { Id: 0, Nombre: '' }, Dado_dg_adicionales: D8,
                Dados_golpe: { Cantidad: '1/4', Tipo_dado: { Id: 3, Nombre: 'd8' }, Suma: 0 },
                Caracteristicas: { Fuerza: 1, Destreza: 12, Constitucion: 11, Constitucion_modificador: 0, Inteligencia: 1 },
                Defensa: { Armadura_natural: 0 }, Dotes: [],
                Guardada: { vida: 13, dgAdi: 2, dotes: [], mejoras: [], habilidades: [] },
            } as unknown as MonturaDelPersonaje;
            expect(monturaParaGuardar(sapo, { valores, especiales: [], dotes: [] }).vida).toBe(10);
            // Con Dureza elegida en su 2.º DG adicional (su DG 3), sube.
            const conDureza = { ...sapo, Guardada: { ...sapo.Guardada!, dotes: [{ idDote: 43, idExtra: 0, dg: 3 }] } } as MonturaDelPersonaje;
            expect(monturaParaGuardar(conDureza, { valores, especiales: [], dotes: [] }, doteDelCatalogo).vida).toBe(13);
        });
    });

    describe('las progresiones', () => {
        it('leen el dado de los DG adicionales', () => {
            expect(leerCompaneroProgresion({ Dado_dg_adicionales: { Id: 3, Nombre: 'd8' } }).Dado_dg_adicionales).toEqual(D8);
            expect(leerCompaneroProgresion({}).Dado_dg_adicionales).toBeNull();
            expect(leerMonturaProgresion({ Dado_dg_adicionales: { Id: 3, Nombre: 'd8' } }).Dado_dg_adicionales).toEqual(D8);
            expect(leerMonturaProgresion({ Dado_dg_adicionales: null }).Dado_dg_adicionales).toBeNull();
        });
    });
});
