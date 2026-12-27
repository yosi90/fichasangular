import { PersonajeCreateCompaneroDto, PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import { ENTRADA_ENANO_CLERIGO_1 } from 'src/testing/subida-nivel-api';
import { aplicarHabilidadesDelMotor, claveBorradorSubida, companeroConLoDelMotor, familiarConLoDelMotor, fichaDeLaSubida, modConstitucionDeEntrada, puntosGolpeTrasSubida, tocaIntercambioConjuros } from './subida-nivel';
import { fichaDeLaPlantilla } from './adquirir-plantilla';
import { campoDelErrorASubida, PasoSubida } from './subida-nivel-vista';

const copia = <T>(x: T): T => JSON.parse(JSON.stringify(x));

describe('subida-nivel (la subida de nivel: PG, intercambio y la ficha que se manda)', () => {
    it('el borrador va por cuenta y personaje, sin pisar el de la creación', () => {
        expect(claveBorradorSubida('uid-a', 7)).toBe('fichas35.subidaNivel.draft.v1.uid-a.7');
        expect(claveBorradorSubida('uid-b', 7)).not.toBe(claveBorradorSubida('uid-a', 7));
        expect(claveBorradorSubida('uid-a', 7).startsWith('fichas35.nuevoPersonaje.')).toBeFalse();
    });

    it('el intercambio, desde el dato de la clase: el bardo en 5, 8, 11…; el hechicero en 4 y cada par', () => {
        const bardo = { Desde: 5, Cada: 3, Margen: 2 };
        const hechicero = { Desde: 4, Cada: 2, Margen: 2 };
        expect([4, 5, 6, 7, 8, 11, 14].filter((n) => tocaIntercambioConjuros(bardo, n))).toEqual([5, 8, 11, 14]);
        expect([3, 4, 5, 6, 7, 8, 20].filter((n) => tocaIntercambioConjuros(hechicero, n))).toEqual([4, 6, 8, 20]);
        expect(tocaIntercambioConjuros(null, 4)).toBeFalse();
    });

    it('PG del DG nuevo: tirada + Con, al menos 1, sin máximo (MJ p. 23)', () => {
        expect(puntosGolpeTrasSubida({ pgAntes: 28, modConAntes: 2, modConDespues: 2, tiradasAnteriores: [10, 6, 8], dgsSinTirada: 0, tirada: 7 }))
            .toEqual({ total: 37, delNivel: 9, retroactivo: 0, exacto: true });
        expect(puntosGolpeTrasSubida({ pgAntes: 10, modConAntes: -2, modConDespues: -2, tiradasAnteriores: [6], dgsSinTirada: 0, tirada: 1 }).delNivel).toBe(1);
        // Un nivel sin DG (una clase de monstruo) no suma.
        expect(puntosGolpeTrasSubida({ pgAntes: 10, modConAntes: 0, modConDespues: 0, tiradasAnteriores: [], dgsSinTirada: 0, tirada: null }).total).toBe(10);
    });

    it('una subida de Con suma a los niveles de antes con sus tiradas guardadas, sin bajar de 1 por DG (MJ p. 58)', () => {
        // Guerrero 3 con Con 13 (+1) que en el 4 sube a 14 (+2): 10 (máximo) + 1 + 6, cada uno con +1 más.
        const pg = puntosGolpeTrasSubida({ pgAntes: 10 + 1 + 2 + 7, modConAntes: 1, modConDespues: 2, tiradasAnteriores: [10, 1, 6], dgsSinTirada: 0, tirada: 5 });
        expect(pg).toEqual({ total: 20 + 3 + 7, delNivel: 7, retroactivo: 3, exacto: true });
        // Con −1 → 0: el dado de 1 ya contaba 1 (el mínimo), así que no gana nada; los demás, +1.
        const minimo = puntosGolpeTrasSubida({ pgAntes: 10, modConAntes: -1, modConDespues: 0, tiradasAnteriores: [8, 1], dgsSinTirada: 0, tirada: 4 });
        expect(minimo.retroactivo).toBe(1);
        // Sin las tiradas de antes (una ficha de antes del historial), la diferencia entera, y se avisa.
        const sinTiradas = puntosGolpeTrasSubida({ pgAntes: 30, modConAntes: 1, modConDespues: 2, tiradasAnteriores: [], dgsSinTirada: 3, tirada: 5 });
        expect(sinTiradas).toEqual({ total: 30 + 3 + 7, delNivel: 7, retroactivo: 3, exacto: false });
    });

    it('la ficha de la subida, sobre la entrada real de rol_dev: lo guardado se queda y solo cambia lo del nivel', () => {
        const entrada = copia(ENTRADA_ENANO_CLERIGO_1);
        expect(modConstitucionDeEntrada(entrada)).toBe(4);
        // Lo que arma el motor antes y después del nivel: Fuerza +1, una dote, un rango, la salvación de clase.
        const antes: PersonajeCreateRequestDto = copia(entrada);
        const despues: PersonajeCreateRequestDto = copia(entrada);
        despues.caracteristicas.fuerza.valor += 1;
        despues.personaje.ataqueBase = '+1';
        despues.colecciones!.dotes = [...(despues.colecciones!.dotes ?? []), { idDote: 999, idExtra: 0, origen: 'Dote por nivel: Clérigo nivel 2' }];
        despues.colecciones!.habilidades!.base![0].rangos = (despues.colecciones!.habilidades!.base![0].rangos ?? 0) + 2;
        despues.modificadores!.salvaciones!.fortaleza!.claseos = [{ valor: 3, origen: 'Clérigo nivel 2' }];
        // El motor no sabe leer lo de la mascota ni los orígenes: lo de antes, aunque no lo traiga, se queda.
        delete (antes as any).decisionesHomebrew;
        delete (despues as any).decisionesHomebrew;

        const ficha = fichaDeLaSubida({
            entrada, antes, despues, idClase: 4,
            nivel: { idClase: 4, nivelClase: 2, elecciones: [{ tipo: 'dote', idElemento: 999, idExtra: 0 }] },
            puntosGolpe: 20,
        });
        expect(ficha.colecciones?.clases).toEqual([{ idClase: 4, nivel: 2 }]);
        expect(ficha.caracteristicas.fuerza).toEqual({ ...entrada.caracteristicas.fuerza, valor: entrada.caracteristicas.fuerza.valor + 1 });
        expect(ficha.caracteristicas.constitucion).toEqual(entrada.caracteristicas.constitucion);
        expect(ficha.personaje.puntosGolpe).toBe(20);
        expect(ficha.personaje.ataqueBase).toBe('+1');
        expect(ficha.personaje.nombre).toBe(entrada.personaje.nombre);
        expect(ficha.colecciones?.dotes?.length).toBe((entrada.colecciones?.dotes?.length ?? 0) + 1);
        expect(ficha.colecciones?.habilidades?.base?.[0].rangos).toBe((entrada.colecciones?.habilidades?.base?.[0].rangos ?? 0) + 2);
        expect(ficha.modificadores?.salvaciones?.fortaleza?.claseos).toEqual([{ valor: 3, origen: 'Clérigo nivel 2' }]);
        expect(ficha.modificadores?.salvaciones?.fortaleza?.varios).toEqual(entrada.modificadores?.salvaciones?.fortaleza?.varios);
        expect(ficha.colecciones?.idiomas).toEqual(entrada.colecciones?.idiomas);
        expect(ficha.colecciones?.conjurosConocidos).toEqual(entrada.colecciones?.conjurosConocidos);
        expect((ficha as any).decisionesHomebrew).toEqual((entrada as any).decisionesHomebrew);
        // Los niveles guardados tal cual (con su orden por conocer) y el nuevo al final.
        expect(ficha.niveles?.length).toBe((entrada.niveles?.length ?? 0) + 1);
        expect(ficha.niveles?.[0]).toEqual(entrada.niveles![0]);
        expect(ficha.niveles?.[1]).toEqual({ idClase: 4, nivelClase: 2, elecciones: [{ tipo: 'dote', idElemento: 999, idExtra: 0 }] });
        // La entrada no cambia.
        expect(entrada).toEqual(ENTRADA_ENANO_CLERIGO_1);
    });

    it('el intercambio quita el conocido que se olvida y deja los copiados al libro', () => {
        const entrada = copia(ENTRADA_ENANO_CLERIGO_1);
        entrada.colecciones!.conjurosConocidos = [
            { idConjuro: 1, idClase: 8, copiado: false }, { idConjuro: 2, idClase: 8, copiado: false }, { idConjuro: 1, idClase: 9, copiado: true },
        ];
        const antes = copia(entrada);
        const despues = copia(entrada);
        const [, segundo, copiadoAlLibro] = antes.colecciones!.conjurosConocidos!;
        despues.colecciones!.conjurosConocidos = [segundo, copiadoAlLibro, { idConjuro: 3, idClase: 8, origen: 'Hechicero nivel 4 (intercambio)' }];
        const ficha = fichaDeLaSubida({
            entrada, antes, despues, idClase: 8, nivel: { idClase: 8, nivelClase: 1 }, puntosGolpe: 10,
            olvidados: [{ idConjuro: 1, idClase: 8 }],
        });
        expect(ficha.colecciones?.conjurosConocidos).toEqual([
            { idConjuro: 2, idClase: 8, copiado: false }, { idConjuro: 1, idClase: 9, copiado: true },
            { idConjuro: 3, idClase: 8, origen: 'Hechicero nivel 4 (intercambio)' },
        ]);
    });

    it('los conjuros adicionales del nivel se añaden a los guardados, aunque sean iguales', () => {
        const fila = (nivelClaseAplicado: number) => ({ idClaseAplicada: 90, nivelClaseAplicado, idClaseObjetivo: 8, nivelConjuro: 1 });
        const con = (...selecciones: ReturnType<typeof fila>[]) => ({ ...ENTRADA_ENANO_CLERIGO_1, conjurosAdicionales: { selecciones } }) as PersonajeCreateRequestDto;
        const ficha = fichaDeLaSubida({
            entrada: con(fila(1)), antes: con(fila(1)), despues: con(fila(1), fila(2), fila(2)), puntosGolpe: 20, idClase: 4, nivel: { idClase: 4, nivelClase: 2, elecciones: [] },
        });
        expect(ficha.conjurosAdicionales?.selecciones).toEqual([fila(1), fila(2), fila(2)]);
    });

    it('cada error de la API, en su paso (y lo demás, en el resumen)', () => {
        const pasos: PasoSubida[] = ['clase', 'incremento', 'pg', 'habilidades', 'conjuros', 'intercambio', 'resumen'];
        expect(campoDelErrorASubida('tirada_no_valida', 'pg.tiradas', pasos)).toBe('pg');
        expect(campoDelErrorASubida('multiclase_restringida', 'idClase', pasos)).toBe('clase');
        expect(campoDelErrorASubida('conjuro_adicional_no_valido', 'conjurosAdicionales.selecciones[1].nivelConjuro', pasos)).toBe('clase');
        expect(campoDelErrorASubida('intercambio_conjuro_no_valido', 'ficha.niveles[4].elecciones[0]', pasos)).toBe('intercambio');
        expect(campoDelErrorASubida('subida_cambio_no_permitido', 'ficha.colecciones.conjurosConocidos', pasos)).toBe('conjuros');
        expect(campoDelErrorASubida('subida_cambio_no_permitido', 'ficha.personaje.nombre', pasos)).toBe('resumen');
        expect(campoDelErrorASubida('tirada_no_valida', 'pg.tirada', ['clase', 'resumen'])).toBe('resumen');
        expect(campoDelErrorASubida('habilidad_repetida', 'ficha.colecciones.habilidades.base[3].idHabilidad', pasos)).toBe('habilidades');
        expect(campoDelErrorASubida('habilidad_repetida', 'ficha.companero.habilidades[3].idHabilidad', pasos)).toBe('resumen');
    });

    it('los errores del reciclaje, en «Reciclar» (y sin ese paso, en el resumen)', () => {
        const pasos: PasoSubida[] = ['reciclar', 'clase', 'pg', 'resumen'];
        expect(campoDelErrorASubida('reciclaje_no_permitido', 'reciclaje', pasos)).toBe('reciclar');
        expect(campoDelErrorASubida('reciclaje_no_valido', 'reciclaje.pone.idDote', pasos)).toBe('reciclar');
        expect(campoDelErrorASubida('reciclaje_no_valido', 'reciclaje.cambios[1].aprende', pasos)).toBe('reciclar');
        expect(campoDelErrorASubida('reciclaje_no_permitido', 'reciclaje', ['clase', 'resumen'])).toBe('resumen');
    });

    it('un personaje sin Constitución que sube: la característica perdida no suma lo que cambia el motor', () => {
        const entrada = copia(ENTRADA_ENANO_CLERIGO_1);
        entrada.caracteristicas.constitucion = { valor: 0, minimo: 0, perdido: true };
        const antes = copia(entrada);
        const despues = copia(entrada);
        // El motor cuenta la Constitución perdida con otro valor (un incremento o una dote que la toca).
        antes.caracteristicas.constitucion = { valor: 10, minimo: 0, perdido: false };
        despues.caracteristicas.constitucion = { valor: 11, minimo: 0, perdido: false };
        despues.caracteristicas.fuerza.valor += 1;
        const ficha = fichaDeLaSubida({ entrada, antes, despues, idClase: 4, nivel: { idClase: 4, nivelClase: 2 }, puntosGolpe: 20 });
        expect(ficha.caracteristicas.constitucion).toEqual({ valor: 0, minimo: 0, perdido: true });
        expect(ficha.caracteristicas.fuerza.valor).toBe(entrada.caracteristicas.fuerza.valor + 1);
        // La adquisición de una plantilla, igual.
        const conPlantilla = fichaDeLaPlantilla({ entrada, antes, despues, idPlantilla: 3, puntosGolpe: 20, idAlineamiento: null });
        expect(conPlantilla.caracteristicas.constitucion).toEqual({ valor: 0, minimo: 0, perdido: true });
    });
});

describe('subida-nivel: el compañero animal que pone al día el motor', () => {
    const guardado: PersonajeCreateCompaneroDto = {
        nombre: 'Colmillo', idMonstruo: 48, idPlantilla: 0, vida: 13, dgAdi: 0, armaduraNatural: 2, fuerza: 13, destreza: 15,
        inteligencia: 2, trucosAdi: 1, habilidades: [{ idHabilidad: 6, idExtra: -1, rangos: 3 }],
        especiales: [{ idEspecial: 157, idExtra: -1 }, { idEspecial: 158, idExtra: -1 }], dotes: [],
    };
    const antes: PersonajeCreateCompaneroDto = { ...guardado, vida: 15, especiales: [{ idEspecial: 157, idExtra: 0 }, { idEspecial: 158, idExtra: 0 }], habilidades: [] };

    it('sus cifras y las aptitudes que gana, sin tocar lo demás ni lo que guardaba con otra forma', () => {
        const despues: PersonajeCreateCompaneroDto = {
            ...antes, vida: 27, dgAdi: 2, armaduraNatural: 4, fuerza: 14, destreza: 16, trucosAdi: 2,
            especiales: [...antes.especiales, { idEspecial: 43, idExtra: 0 }],
        };
        const resultado = companeroConLoDelMotor(guardado, antes, despues);
        expect([resultado.vida, resultado.dgAdi, resultado.armaduraNatural, resultado.fuerza, resultado.destreza, resultado.trucosAdi])
            .toEqual([27, 2, 4, 14, 16, 2]);
        expect(resultado.especiales).toEqual([{ idEspecial: 157, idExtra: -1 }, { idEspecial: 158, idExtra: -1 }, { idEspecial: 43, idExtra: 0 }]);
        expect(resultado.habilidades).toEqual(guardado.habilidades);
        expect([resultado.nombre, resultado.idMonstruo, resultado.idPlantilla]).toEqual(['Colmillo', 48, 0]);
    });

    it('lo que deja de tener se va (por id); la dote nueva entra', () => {
        const conDevocion = { ...guardado, especiales: [...guardado.especiales, { idEspecial: 159, idExtra: -1 }] };
        const antesConDevocion = { ...antes, especiales: [...antes.especiales, { idEspecial: 159, idExtra: 0 }] };
        const despues = { ...antes, dotes: [{ idDote: 49, idExtra: 0 }] };
        const resultado = companeroConLoDelMotor(conDevocion, antesConDevocion, despues);
        expect(resultado.especiales.map((e) => e.idEspecial)).toEqual([157, 158]);
        expect(resultado.dotes).toEqual([{ idDote: 49, idExtra: 0 }]);
    });

    it('la dote que elige con sus DG entra por dote, extra y DG; sus mejoras y los rangos de sus DG nuevos, como los deja el motor', () => {
        const conGuardada = { ...guardado, dotes: [{ idDote: 50, idExtra: 72, dg: 1 }] };
        const antesConLaSuya = { ...antes, dotes: [{ idDote: 50, idExtra: 72, dg: 1 }] };
        const despues: PersonajeCreateCompaneroDto = {
            ...antesConLaSuya, dgAdi: 2, dotes: [{ idDote: 50, idExtra: 72, dg: 1 }, { idDote: 50, idExtra: 73, dg: 3 }],
            mejoras: [{ dg: 4, idCaracteristica: 1 }], habilidades: [{ idHabilidad: 6, idExtra: -1, rangos: 5 }],
        };
        const resultado = companeroConLoDelMotor(conGuardada, antesConLaSuya, despues);
        expect(resultado.dotes).toEqual([{ idDote: 50, idExtra: 72, dg: 1 }, { idDote: 50, idExtra: 73, dg: 3 }]);
        expect(resultado.mejoras).toEqual([{ dg: 4, idCaracteristica: 1 }]);
        expect(resultado.habilidades).toEqual([{ idHabilidad: 6, idExtra: -1, rangos: 5 }]);
    });

    it('la ficha de la subida lleva el compañero puesto al día; sin cambios del motor, el de la entrada tal cual', () => {
        const entrada = { ...JSON.parse(JSON.stringify(ENTRADA_ENANO_CLERIGO_1)), companero: guardado } as PersonajeCreateRequestDto;
        const base = { ...JSON.parse(JSON.stringify(ENTRADA_ENANO_CLERIGO_1)) } as PersonajeCreateRequestDto;
        const datos = { entrada, idClase: 4, nivel: { idClase: 4, nivelClase: 2, elecciones: [] }, puntosGolpe: 20 };
        const igual = fichaDeLaSubida({ ...datos, antes: { ...base, companero: antes }, despues: { ...base, companero: antes } });
        expect(igual.companero).toEqual(guardado);
        const subido = fichaDeLaSubida({ ...datos, antes: { ...base, companero: antes }, despues: { ...base, companero: { ...antes, dgAdi: 2 } } });
        expect(subido.companero!.dgAdi).toBe(2);
        expect(subido.companero!.especiales).toEqual(guardado.especiales);
    });
});

describe('las mascotas del motor en los cambios de la ficha (tanda (f))', () => {
    const habilidades = (rangos: number) => [{ idHabilidad: 1, idExtra: -1, rangos }];

    it('el familiar: sus rangos siguen a los de su amo cuando cambian (al subir o perder un nivel)', () => {
        const familiar = (rangos: number) => ({ nombre: 'Pico', idMonstruo: 2, vida: 6, ataqueBase: 1, armaduraNatural: 1, inteligencia: 6, fortaleza: 2, reflejos: 2, voluntad: 2, habilidades: habilidades(rangos) } as any);
        expect(familiarConLoDelMotor(familiar(4), familiar(4), familiar(5), 12).habilidades).toEqual(habilidades(5));
        expect(familiarConLoDelMotor(familiar(5), familiar(5), familiar(4), 12).habilidades).toEqual(habilidades(4));
        // Si el motor no los cambia, se quedan los guardados.
        expect(familiarConLoDelMotor(familiar(7), familiar(4), familiar(4), 12).habilidades).toEqual(habilidades(7));
    });

    it('el compañero: con conSusRangos, sus rangos aunque no cambien sus DG; sin él, solo si cambian', () => {
        const companero = (rangos: number) => ({ nombre: 'Gruk', idMonstruo: 3, dgAdi: 2, habilidades: habilidades(rangos) } as PersonajeCreateCompaneroDto);
        expect(companeroConLoDelMotor(companero(4), companero(4), companero(5)).habilidades).toEqual(habilidades(4));
        expect(companeroConLoDelMotor(companero(4), companero(4), companero(5), { conSusRangos: true }).habilidades).toEqual(habilidades(5));
    });
});

describe('Las habilidades de la ficha con lo que cambia el motor', () => {
    const ficha = (...base: any[]) => ({ colecciones: { habilidades: { base } } } as unknown as PersonajeCreateRequestDto);
    const fila = (idExtra: number, rangos: number, rangosVarios = 0, modVarios = '') => ({ idHabilidad: 33, idExtra, clasea: false, rangos, rangosVarios, modVarios });
    const conLoDelMotor = (guardada: any, antes: any, despues: any) => {
        const suya = ficha(guardada);
        aplicarHabilidadesDelMotor(suya, ficha(antes), ficha(despues));
        return suya.colecciones!.habilidades!.base![0] as any;
    };

    it('los rangos en el hueco al que el motor puso la especialidad al leer la ficha la llevan', () => {
        const suma = 'Dote: Autónomo +2';
        expect(conLoDelMotor(fila(0, 0), fila(61, 0, 2, suma), fila(61, 1, 2, suma))).toEqual(jasmine.objectContaining({ idExtra: 61, rangos: 1 }));
        // Sin cambios del motor, la fila de la ficha no se toca.
        expect(conLoDelMotor(fila(0, 0), fila(61, 0, 2, suma), fila(61, 0, 2, suma))).toEqual(fila(0, 0));
    });

    it('al quitar lo que daba el bonificador, el hueco deja de sumarlo', () => {
        expect(conLoDelMotor(fila(61, 0, 2, 'Dote: Autónomo +2'), fila(61, 0, 2, 'Dote: Autónomo +2'), fila(0, 0)))
            .toEqual(jasmine.objectContaining({ rangos: 0, rangosVarios: 0, modVarios: '' }));
    });

    it('un bonificador sin hueco queda apuntado aunque no sume', () => {
        const apunte = 'Dote: Autónomo +2 a Saber (psiónica)';
        expect(conLoDelMotor(fila(51, 4), fila(51, 4), fila(51, 4, 0, apunte))).toEqual(fila(51, 4, 0, apunte));
        // Una ficha de antes, con el bonificador sumado en otra especialidad: su cifra no se queda sin su origen.
        expect(conLoDelMotor(fila(51, 4, 2, 'Dote: Autónomo +2'), fila(51, 4, 0, apunte), fila(51, 4))).toEqual(fila(51, 4, 2, 'Dote: Autónomo +2'));
    });
});
