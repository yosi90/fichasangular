import { Clase } from 'src/app/interfaces/clase';
import { Personaje } from 'src/app/interfaces/personaje';
import { PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import { esFuenteDeMascotaConDg, NuevoPersonajeService } from './nuevo-personaje.service';
import { textoListasRaciales } from '../components/detalles/ficha/personaje-edad';
import { origenDeLaDoteDelCompanero, origenDeLaMejoraDelCompanero } from './utils/companero-dotes';
import { cumpleElConjuroElegido, nivelesDeLosConjuros } from './utils/dote-extras-de-criatura';
import { fichaDeLaCorreccion } from './utils/correccion-ficha';
import { aptitudesMascotaDeLaClase, FuenteMascota, fuentesMascota, subtituloDelSelectorDeMascota } from './utils/mascota-cupos';
import { TEXTOS_MASCOTA, textosDeLaMascota } from './utils/mascota-sesion';
import {
    conLoQueEligeConSusDg, conLosValoresDeSuTabla, monturaParaGuardar, MonturaDelPersonaje, ValoresMontura,
} from './utils/montura-reglas';
import {
    cambiarMascotaEnElMotor, conLosRangosDelCompaneroNuevo, derivadosDeLaMascota, fichaConLaMascota, huecosDeMascota, PlanMascota,
    reciclajeDeLaMascota,
} from './utils/reciclaje-mascota';

// Tanda 8l de las reglas épicas: la montura en el reciclaje, lo que elige con sus DG adicionales (como el compañero), la
// montura que se añade al corregir la ficha y la cita de la aptitud que da cada mascota (el manual de su especial), y las
// listas que la raza lanza además con su lanzamiento racial en el conjuro elegido de las dotes (E6, como la API).

const MANUAL = { Id: 1, Nombre: 'Manual de prueba', Pagina: 55 };

/** Una fuente de mascota de prueba, con el nombre y el manual de su aptitud. */
function fuente(datos: Partial<FuenteMascota> = {}): FuenteMascota {
    return {
        idClase: 10, nombreClase: 'Paladín', nivelActual: 5, idEspecial: 99, nivelInicio: 5, divisor: 1, ajuste: 0, aporta: 5,
        lista: { id: 10, nombre: 'Paladín' }, soloListaPropia: false, ...datos,
    };
}

/** Una montura de prueba con 3 DG de su monstruo (la forma de la creación, sin lo que eligió). */
function montura(): MonturaDelPersonaje {
    return {
        Id: 40, Id_companero: 40, Nombre: 'Trueno', Plantilla: { Id: 0, Nombre: '' }, Monstruo_origen: { Id: 40, Nombre: 'Caballo' },
        Dados_golpe: { Cantidad: '3', Tipo_dado: { Id: 3, Nombre: 'd8' }, Suma: 0 },
        Caracteristicas: { Fuerza: 18, Destreza: 13, Constitucion: 17, Constitucion_modificador: 3, Inteligencia: 2, Sabiduria: 13, Carisma: 6 },
        Defensa: { Armadura_natural: 4 },
        Habilidades: [{ Id_habilidad: 1, Habilidad: 'Escuchar', Id_caracteristica: 5, Caracteristica: 'Sabiduria', Rangos: 1 }],
        Dotes: [{ Dote: { Id: 2, Nombre: 'Alerta' }, Contexto: { Entidad: 'monstruo', Id_extra: 0 } }],
    } as unknown as MonturaDelPersonaje;
}

/** Lo que guardó la ficha: sus rangos, una dote en su 4.º DG y otra en el 7.º, y una mejora de Fuerza en el 4.º. */
const GUARDADA = {
    nombre: 'Trueno', idMonstruo: 40, idPlantilla: 0, vida: 40, dgAdi: 2, armaduraNatural: 8, fuerza: 20, destreza: 13, inteligencia: 6,
    rc: 'No', habilidades: [{ idHabilidad: 1, idExtra: 0, rangos: 4 }], especiales: [],
    dotes: [{ idDote: 5, idExtra: 0, dg: 4 }, { idDote: 6, idExtra: 0, dg: 7 }], mejoras: [{ dg: 4, idCaracteristica: 1 }],
} as any;

const VALORES: ValoresMontura = { tabla: null, incrementos: 0, dgAdi: 2, armaduraNatural: 4, fuerza: 1, inteligencia: 6, rc: null };

describe('Reglas épicas, tanda 8l', () => {
    describe('la cita de la aptitud que da la mascota', () => {
        it('las tres mascotas citan el manual de la aptitud de su clase principal', () => {
            const conManual = [fuente({ manualEspecial: MANUAL, nombreEspecial: 'Montura especial' })];
            expect(textosDeLaMascota('montura', conManual).cita).toBe('(Manual de prueba, pág. 55)');
            expect(textosDeLaMascota('companero', [fuente({ manualEspecial: { ...MANUAL, Pagina: 35 } })]).cita).toBe('(Manual de prueba, pág. 35)');
            expect(textosDeLaMascota('familiar', [fuente({ manualEspecial: { ...MANUAL, Pagina: null } })]).cita).toBe('(Manual de prueba)');
        });

        it('sin el manual de su aptitud no hay cita, y los textos son los de siempre', () => {
            expect(textosDeLaMascota('companero', [fuente()])).toBe(TEXTOS_MASCOTA.companero);
            expect(textosDeLaMascota('familiar', [fuente({ manualEspecial: null })])).toBe(TEXTOS_MASCOTA.familiar);
            expect(textosDeLaMascota('montura', []).cita).toBeUndefined();
        });

        it('la montura cita la aptitud que la da por sí sola, no la que solo la mejora', () => {
            const fuentes = [
                fuente({ idClase: 11, nombreEspecial: 'Montura mejorada', manualEspecial: { ...MANUAL, Pagina: 99 }, datos: { Solo_mejora: true } as any }),
                fuente({ nombreEspecial: 'Montura especial', manualEspecial: MANUAL }),
            ];
            expect(textosDeLaMascota('montura', fuentes).cita).toBe('(Manual de prueba, pág. 55)');
        });

        it('el subtítulo del selector lleva sus cupos y la cita, cada uno si lo hay', () => {
            expect(subtituloDelSelectorDeMascota(1, '(Manual de prueba, pág. 55)')).toBe('Cupos disponibles: 1 · (Manual de prueba, pág. 55)');
            expect(subtituloDelSelectorDeMascota(0, '(Manual de prueba, pág. 55)')).toBe('(Manual de prueba, pág. 55)');
            expect(subtituloDelSelectorDeMascota(2, '')).toBe('Cupos disponibles: 2');
            expect(subtituloDelSelectorDeMascota(0, null)).toBe('');
        });

        it('la aptitud de la tabla de la clase y la fuente de la mascota llevan el manual de su especial', () => {
            const clase = {
                Id: 10, Nombre: 'Paladín',
                Desglose_niveles: [{ Nivel: 5, Especiales: [{ Nivel: 5, Especial: { Id: 99, Nombre: 'Montura especial', Otorga_montura: true, Manual: MANUAL } }] }],
            } as unknown as Clase;
            expect(aptitudesMascotaDeLaClase(clase, 'Otorga_montura').map((a) => a.manual)).toEqual([MANUAL]);
            const pj = { desgloseClases: [{ Nombre: 'Paladín', Nivel: 5 }], Claseas: [] } as unknown as Personaje;
            const [deLaClase] = fuentesMascota(pj, [clase], 'Otorga_montura');
            expect(deLaClase.manualEspecial).toEqual(MANUAL);
            expect(textosDeLaMascota('montura', [deLaClase]).cita).toBe('(Manual de prueba, pág. 55)');
            // Sin manual en el especial, sin cita.
            const sinManual = JSON.parse(JSON.stringify(clase));
            delete sinManual.Desglose_niveles[0].Especiales[0].Especial.Manual;
            expect(aptitudesMascotaDeLaClase(sinManual, 'Otorga_montura')[0].manual).toBeNull();
        });
    });

    describe('lo que elige la montura con sus DG adicionales', () => {
        it('la fuente de sus dotes pendientes es de una mascota que elige con sus DG, como el compañero; el familiar no', () => {
            expect(esFuenteDeMascotaConDg('montura')).toBeTrue();
            expect(esFuenteDeMascotaConDg('companero')).toBeTrue();
            expect(esFuenteDeMascotaConDg('familiar')).toBeFalse();
            expect(esFuenteDeMascotaConDg(null)).toBeFalse();
        });

        it('sus huecos se llaman como su aptitud', () => {
            const m = montura();
            expect(origenDeLaDoteDelCompanero(m, 4, 'Montura especial')).toBe('Montura especial (Trueno): la de su 4.º DG');
            expect(origenDeLaMejoraDelCompanero(m, 4, 'Siervo infernal')).toBe('Siervo infernal (Trueno): su 4.º DG');
            expect(origenDeLaDoteDelCompanero(m, 4)).toBe('Compañero animal (Trueno): la de su 4.º DG');
        });

        it('nueva, con las habilidades, las dotes y las puntuaciones de su monstruo y los puntos de su tipo', () => {
            const nueva = conLoQueEligeConSusDg(montura(), 2);
            expect(nueva.Puntos_habilidad_tipo).toBe(2);
            expect(nueva.Habilidades_monstruo?.map((h) => h.Id_habilidad)).toEqual([1]);
            expect(nueva.Habilidades?.map((h) => h.Rangos)).toEqual([1]);
            expect(nueva.Dotes_monstruo?.map((d) => d.Dote.Id)).toEqual([2]);
            expect(nueva.Mejoras).toEqual([]);
            expect(nueva.Caracteristicas_del_monstruo?.['Fuerza']).toBe(18);
            expect(conLoQueEligeConSusDg(montura(), null).Puntos_habilidad_tipo).toBeUndefined();
        });

        it('de la ficha, con lo que ya eligió: sus rangos, sus dotes con su DG y sus mejoras', () => {
            const delCatalogo = (id: number) => ({ Id: id, Nombre: `Dote ${id}` }) as any;
            const cargada = conLoQueEligeConSusDg(montura(), 2, GUARDADA, delCatalogo);
            expect(cargada.Habilidades?.map((h) => [h.Id_habilidad, h.Habilidad, h.Rangos])).toEqual([[1, 'Escuchar', 4]]);
            expect(cargada.Dotes?.map((d) => [d.Dote.Id, d.Dote.Nombre, (d.Contexto as any).Dg ?? 0])).toEqual([[2, 'Alerta', 0], [5, 'Dote 5', 4], [6, 'Dote 6', 7]]);
            expect(cargada.Mejoras?.map((m) => [m.Dg, m.Caracteristica])).toEqual([[4, 'Fuerza']]);
        });

        it('con su tabla a su nivel: sin lo de los DG que no tiene y con sus puntuaciones (la Fuerza y la Inteligencia de su tabla, y sus mejoras)', () => {
            const cargada = conLoQueEligeConSusDg(montura(), 2, GUARDADA);
            const tipo = { Id: 8, Nombre: 'Bestia mágica' };
            conLosValoresDeSuTabla(cargada, VALORES, tipo);
            expect(cargada.Dg_adi).toBe(2);
            expect(cargada.Tipo_prerrequisitos).toEqual(tipo);
            // 3 DG de su monstruo + 2: la dote del 7.º DG se va.
            expect(cargada.Dotes?.map((d) => d.Dote.Id)).toEqual([2, 5]);
            const c = cargada.Caracteristicas as any;
            expect([c.Fuerza, c.Fuerza_modificador, c.Inteligencia, c.Destreza]).toEqual([18 + 1 + 1, 5, 6, 13]);
            // Inactiva (sin su tabla): sin DG adicionales, sin la mejora del 4.º DG y con la Inteligencia de su monstruo.
            conLosValoresDeSuTabla(cargada, null, null);
            expect(cargada.Dg_adi).toBe(0);
            expect(cargada.Mejoras).toEqual([]);
            expect([(cargada.Caracteristicas as any).Fuerza, (cargada.Caracteristicas as any).Inteligencia]).toEqual([18, 2]);
        });

        it('la de la ficha sin la forma del motor solo toma sus DG adicionales', () => {
            const vieja = montura();
            conLosValoresDeSuTabla(vieja, VALORES, null);
            expect(vieja.Dg_adi).toBe(2);
            expect((vieja.Caracteristicas as any).Fuerza).toBe(18);
            expect(vieja.Tipo_prerrequisitos).toBeUndefined();
        });

        it('se guarda con lo que eligió en el motor (sus rangos, sus dotes y sus mejoras) sobre las puntuaciones de su monstruo', () => {
            const delMotor = conLoQueEligeConSusDg(montura(), 2, GUARDADA);
            conLosValoresDeSuTabla(delMotor, VALORES, null);
            delMotor.Habilidades = [{ ...delMotor.Habilidades![0], Rangos: 5 }];
            const guardada = monturaParaGuardar(delMotor, { valores: VALORES, especiales: [51], dotes: [] });
            expect(guardada.habilidades.map((h) => [h.idHabilidad, h.rangos])).toEqual([[1, 5]]);
            expect(guardada.dotes).toEqual([{ idDote: 5, idExtra: 0, dg: 4 }]);
            expect(guardada.mejoras).toEqual([{ dg: 4, idCaracteristica: 1 }]);
            // La Fuerza de su monstruo (no la del motor, que ya lleva la tabla y la mejora), su tabla y su mejora.
            expect([guardada.fuerza, guardada.inteligencia, guardada.dgAdi]).toEqual([18 + 1 + 1, 6, 2]);
        });

        it('sus PG cuentan el modificador de Constitución con su mejora (C2 de la revisión del máster): paladín 8, caballo de 8 DG', () => {
            // El caballo de guerra pesado (4 DG, Con 17) de un paladín 8 (+4 DG) pone en Constitución la mejora de su 8.º DG:
            // Con 18, +4, y sus PG medios suben 8 (de 8 × 4,5 + 8 × 3 = 60 a 68).
            const caballo = { ...montura(), Dados_golpe: { Cantidad: '4', Tipo_dado: { Id: 3, Nombre: 'd8' }, Suma: 0 } } as MonturaDelPersonaje;
            const valores: ValoresMontura = { ...VALORES, dgAdi: 4 };
            const sinMejora = conLoQueEligeConSusDg(caballo, 4, { ...GUARDADA, vida: 0, dgAdi: 4, dotes: [], mejoras: [] });
            conLosValoresDeSuTabla(sinMejora, valores, null);
            expect(monturaParaGuardar(sinMejora, { valores, especiales: [], dotes: [] }).vida).toBe(60);
            const conMejora = conLoQueEligeConSusDg(caballo, 4, { ...GUARDADA, vida: 0, dgAdi: 4, dotes: [], mejoras: [{ dg: 8, idCaracteristica: 3 }] });
            conLosValoresDeSuTabla(conMejora, valores, null);
            const guardada = monturaParaGuardar(conMejora, { valores, especiales: [], dotes: [] });
            expect(guardada.mejoras).toEqual([{ dg: 8, idCaracteristica: 3 }]);
            expect(guardada.vida).toBe(68);
        });

        it('el motor no le da rangos que repartir a la montura si ya los repartió o si no tiene las habilidades de su monstruo', () => {
            const puntos = (NuevoPersonajeService.prototype as any).puntosDelCompaneroPorRepartir;
            const conHabilidades = { ...conLoQueEligeConSusDg(montura(), 2), Dg_adi: 2 };
            const motor = (repartidos: boolean) => ({ rangosDeLaMonturaRepartidos: repartidos, rangosDelCompaneroRepartidos: true });
            expect(puntos.call(motor(true), conHabilidades, 'montura')).toBe(0);
            expect(puntos.call(motor(false), { ...montura(), Dg_adi: 2 }, 'montura')).toBe(0);
            // Los del compañero ya repartidos no cuentan para la montura.
            expect(puntos.call(motor(false), conHabilidades, 'montura')).toBeGreaterThan(0);
        });
    });

    describe('la montura en el reciclaje', () => {
        const hueco = {
            tipo: 'mascota', clave: 'mascota:montura', mascota: 'montura', etiqueta: 'Montura especial', idClase: 10, clase: 'Paladín',
            tiene: { idMonstruo: 40, idPlantilla: 0, nombre: 'Caballo', plantilla: '' }, nombrePropio: 'Trueno', nivelEleccion: 5,
            nivelPorDote: {}, motivo: null,
        } as const;
        const plan: PlanMascota = {
            tipo: 'mascota', hueco: { ...hueco, tiene: { ...hueco.tiene }, nivelPorDote: {} }, pone: { idMonstruo: 41, idPlantilla: 3, nombre: 'Poni', plantilla: 'Celestial' },
            nombrePropio: 'Brisa', criatura: montura(), aptitudesNuevas: [],
        };

        it('su hueco se llama como su aptitud y, sin la clase o sin el catálogo, dice por qué no se recicla', () => {
            const entrada = { montura: { ...GUARDADA } } as unknown as PersonajeCreateRequestDto;
            const motor = (fuentes: FuenteMascota[]) => ({
                PersonajeCreacion: { Monturas: [] }, getMascotaDelPersonaje: () => undefined,
                getEstadoCuposDeLaMascota: (tipo: string) => ({ fuentesMascota: tipo === 'montura' ? fuentes : [], nivelEfectivo: 5 }),
            }) as unknown as NuevoPersonajeService;
            const [sinCatalogo] = huecosDeMascota(motor([fuente({ nombreEspecial: 'Siervo infernal' })]), entrada, { companeros: null, familiares: null, monturas: null });
            expect([sinCatalogo.mascota, sinCatalogo.etiqueta, sinCatalogo.nombrePropio, sinCatalogo.clase]).toEqual(['montura', 'Siervo infernal', 'Trueno', 'Paladín']);
            expect(sinCatalogo.motivo).toContain('No se ha podido leer el catálogo');
            const [sinClase] = huecosDeMascota(motor([]), entrada, { companeros: null, familiares: null, monturas: [] });
            expect(sinClase.motivo).toBe('Ninguna de sus clases le da una montura.');
        });

        it('se cambia en el motor quitando la que tiene y llamando a la nueva', () => {
            const motor = jasmine.createSpyObj<NuevoPersonajeService>('motor', ['quitarMontura', 'registrarMonturaSeleccionada', 'quitarCompanero']);
            motor.registrarMonturaSeleccionada.and.returnValue({ registrado: true, razon: '' });
            expect(cambiarMascotaEnElMotor(motor, 'montura', montura(), 'Brisa')).toEqual({ registrado: true, razon: '' });
            expect(motor.quitarMontura).toHaveBeenCalled();
            expect(motor.registrarMonturaSeleccionada.calls.mostRecent().args[1]).toBe('Brisa');
            expect(motor.quitarCompanero).not.toHaveBeenCalled();
        });

        it('lo que cambia solo y el cuerpo del reciclaje, con su hueco de montura', () => {
            const [derivado] = derivadosDeLaMascota(plan);
            expect(derivado.antes).toBe('Los de Caballo');
            expect(derivado.ahora).toContain('Los de Poni a su nivel');
            expect(derivado.ahora).toContain('sus rangos, de nuevo');
            expect(reciclajeDeLaMascota(plan)).toEqual({
                tipo: 'rasgo', hueco: { idClase: 10, mascota: 'montura' },
                quita: { mascota: { idMonstruo: 40, idPlantilla: 0 } }, pone: { mascota: { idMonstruo: 41, idPlantilla: 3 } },
            });
        });

        it('la ficha lleva la montura nueva del motor y lo que gana el amo con ella; la subida, la montura entera como la deja el motor', () => {
            const nueva = { ...GUARDADA, nombre: 'Brisa', idMonstruo: 41, idPlantilla: 3 };
            const entrada = { personaje: {}, montura: { ...GUARDADA }, colecciones: { especiales: [{ idEspecial: 7, idExtra: 0 }] } } as unknown as PersonajeCreateRequestDto;
            const antes = { colecciones: { especiales: [] } } as unknown as PersonajeCreateRequestDto;
            const despues = { montura: nueva, colecciones: { especiales: [{ idEspecial: 50, idExtra: 0 }] } } as unknown as PersonajeCreateRequestDto;
            const ficha = fichaConLaMascota(entrada, plan, { antes, despues });
            expect(ficha.montura?.nombre).toBe('Brisa');
            expect(ficha.colecciones?.especiales?.map((e: any) => e.idEspecial)).toEqual([7, 50]);
            expect(entrada.montura?.nombre).withContext('la entrada no cambia').toBe('Trueno');
            const conRangos = conLosRangosDelCompaneroNuevo(ficha, plan, { montura: { ...nueva, habilidades: [{ idHabilidad: 1, idExtra: 0, rangos: 9 }] } } as any);
            expect(conRangos.montura?.habilidades).toEqual([{ idHabilidad: 1, idExtra: 0, rangos: 9 }]);
        });
    });

    describe('la montura que se añade al corregir la ficha', () => {
        const cambiosBase = {
            caracteristicas: {}, puntosGolpe: null, dotesQuitadas: [], dotesMantenidas: [], idiomasQuitados: [], conjurosQuitados: [],
        };
        const entrada = () => ({
            personaje: { puntosGolpe: 40 }, niveles: [],
            colecciones: { especiales: [{ idEspecial: 7, idExtra: 0 }], dotes: [], idiomas: [], conjurosConocidos: [] },
        }) as unknown as PersonajeCreateRequestDto;
        const motor = {
            antes: { personaje: {}, colecciones: { especiales: [{ idEspecial: 7, idExtra: 0 }] } },
            despues: { personaje: {}, colecciones: { especiales: [{ idEspecial: 7, idExtra: 0 }, { idEspecial: 50, idExtra: 0 }] } },
        } as any;

        it('va a la ficha con lo que gana el amo con ella (las aptitudes de su vínculo)', () => {
            const ficha = fichaDeLaCorreccion(entrada(), { ...cambiosBase, motor, montura: GUARDADA });
            expect(ficha.montura).toEqual(GUARDADA);
            expect(ficha.montura).not.toBe(GUARDADA);
            expect(ficha.colecciones?.especiales?.map((e: any) => e.idEspecial)).toEqual([7, 50]);
        });

        it('sin montura nueva, la ficha no cambia sus aptitudes; con una que ya tenía, no se cambia', () => {
            expect(fichaDeLaCorreccion(entrada(), { ...cambiosBase, motor }).colecciones?.especiales?.length).toBe(1);
            const conMontura = { ...entrada(), montura: { ...GUARDADA, nombre: 'Vieja' } } as PersonajeCreateRequestDto;
            expect(fichaDeLaCorreccion(conMontura, { ...cambiosBase, motor, montura: GUARDADA }).montura?.nombre).toBe('Vieja');
        });
    });
});

describe('Tanda 8l: las listas raciales en el conjuro elegido de las dotes (E6)', () => {
    const HECHICERO = 8, CLERIGO = 3, AIRE = 1, BENDECIR = 74, NIEBLA = 75, CASTIGO = 77;
    const conjuros = [
        { Id: BENDECIR, Nivel_clase: [{ Id_clase: CLERIGO, Nivel: 1 }], Nivel_dominio: [] },
        { Id: NIEBLA, Nivel_clase: [], Nivel_dominio: [{ Id_dominio: AIRE, Nivel: 1 }] },
        { Id: CASTIGO, Nivel_clase: [], Nivel_dominio: [{ Id_dominio: 9, Nivel: 4 }] },
    ];
    const couatl = [{
        Id: HECHICERO, arcana: true, divina: false,
        listas: [{ Tipo: 'clase' as const, Id: CLERIGO, Nombre: 'Clérigo' }, { Tipo: 'dominio' as const, Id: AIRE, Nombre: 'Aire' }],
    }];

    it('el couatl, hechicero por su raza, lanza como arcanos los de clérigo y los de sus dominios', () => {
        const niveles = nivelesDeLosConjuros(conjuros, couatl, []);
        expect(niveles.get(BENDECIR)).toEqual([{ tipo: 'arcano', nivel: 1 }]);
        expect(niveles.get(NIEBLA)).toEqual([{ tipo: 'arcano', nivel: 1 }]);
        expect(niveles.get(CASTIGO)).toEqual([]);
        const arcano = { Conjuro_elegido: { Tipo: 'arcano', Nivel_maximo: 1, Conjuros: [], Coste_material_maximo: null, Sin_coste_px: false, Conocido: false } } as any;
        const divino = { Conjuro_elegido: { Tipo: 'divino', Nivel_maximo: 1, Conjuros: [], Coste_material_maximo: null, Sin_coste_px: false, Conocido: false } } as any;
        expect(cumpleElConjuroElegido(arcano, BENDECIR, niveles.get(BENDECIR)!)).toBeTrue();
        expect(cumpleElConjuroElegido(divino, BENDECIR, niveles.get(BENDECIR)!)).toBeFalse();
    });

    it('la androesfinge, que lanza como clérigo por su raza, lanza sus dominios como clérigo (divinos), no como arcanos', () => {
        const dominios = ['Bien', 'Curación', 'Protección'].map((Nombre, i) => ({ Tipo: 'dominio' as const, Nombre, Id: i + 1 }));
        expect(textoListasRaciales(dominios, 'clérigo')).toBe('También lanza como clérigo los conjuros de los dominios de Bien, Curación y Protección.');
        const niveles = nivelesDeLosConjuros(
            [{ Id: CASTIGO, Nivel_clase: [], Nivel_dominio: [{ Id_dominio: 1, Nivel: 4 }] }],
            [{ Id: CLERIGO, arcana: false, divina: true, listas: dominios }], []);
        expect(niveles.get(CASTIGO)).toEqual([{ tipo: 'divino', nivel: 4 }]);
    });

    it('sin listas raciales, una lista ajena no cuenta', () => {
        const niveles = nivelesDeLosConjuros(conjuros, [{ Id: HECHICERO, arcana: true, divina: false }], []);
        expect(niveles.get(BENDECIR)).toEqual([]);
        expect(niveles.get(NIEBLA)).toEqual([]);
    });
});
