import { avanceDgGargolaApi, razaAvanzadaApi, razaConAvanceApi } from 'src/testing/raza-con-avance';
import {
    AVISO_AVANCE_ATAQUES_ESPECIALES, AVISO_AVANCE_VD_DOBLADO, avisosDelAvanceDg, gruposPorTamano, leerAvanceDgDisponible, motivosNoAdmitidas,
    opcionesAvanceDg, razaConAvanceDg, razaConDgs, textoDadosRaciales,
} from './avance-dg';
import { caracteristicasDelAvanceDg, filasDelAvanceDg, textoMejorasDelAvanceDg } from './avance-dg-comparacion';
import { aumentosCaracteristicaPorProgresion } from './nivel-personaje';
import { normalizeRazaApi } from './raza-mapper';

describe('El avance por DG de un PNJ (fase 5, tanda 5b)', () => {
    it('lee `Avance_dg`, `Pg_adicionales` y `Avance` de la raza; sin ellos, null y 0', () => {
        const raza = normalizeRazaApi(razaConAvanceApi({ Pg_adicionales: 30 }));
        expect(raza.Avance_dg?.Dgs_base).toBe(4);
        expect(raza.Avance_dg?.Tamano_base).toEqual({ Id: 5, Nombre: 'Mediano' });
        expect(raza.Avance_dg?.Opciones.map((o) => o.Dgs)).toEqual([5, 6, 7, 8, 9, 10, 11, 12]);
        expect(raza.Avance_dg?.Rangos_dg[1]).toEqual({ Desde: 7, Hasta: 12, Tamano: { Id: 6, Nombre: 'Grande' } });
        expect(raza.Pg_adicionales).toBe(30);
        expect(raza.Avance).toBeNull();

        const avanzada = normalizeRazaApi(razaAvanzadaApi(12));
        expect(avanzada.Avance).toEqual(jasmine.objectContaining({ Dgs_base: 4, Dgs: 12, Dgs_anadidos: 8, Pasos_tamano: 1, Vd_doblado: false, Mejoras: [8, 12] }));
        expect(avanzada.Dgs_adicionales.Cantidad).toBe(12);
        expect(avanzada.Avance?.Caracteristicas).toEqual({ Fuerza: 8, Destreza: -2, Constitucion: 4 });
        expect(avanzada.Avance?.Armadura_natural).toBe(2);

        const sinAvance = normalizeRazaApi(razaConAvanceApi({ Avance_dg: null, Pg_adicionales: undefined }));
        expect(sinAvance.Avance_dg).toBeNull();
        expect(sinAvance.Pg_adicionales).toBe(0);
    });

    it('las opciones del selector: sus DG sin avanzar y después cada una, «12 DG» con «Grande · VD 7»', () => {
        const opciones = opcionesAvanceDg(normalizeRazaApi(razaConAvanceApi()).Avance_dg);
        expect(opciones.length).toBe(9);
        expect(opciones[0]).toEqual({ dgs: 4, nombre: '4 DG', pie: 'Mediano · VD 4', etiqueta: '4 DG · Mediano · VD 4',
            tamano: 'Mediano', pieSinTamano: 'VD 4', admitida: true, motivo: null });
        expect(opciones[8]).toEqual({ dgs: 12, nombre: '12 DG', pie: 'Grande · VD 7', etiqueta: '12 DG · Grande · VD 7',
            tamano: 'Grande', pieSinTamano: 'VD 7', admitida: true, motivo: null });
        expect(opcionesAvanceDg(null)).toEqual([]);
        // En una sesión, solo las de encima de los de ahora.
        expect(opcionesAvanceDg(normalizeRazaApi(razaConAvanceApi()).Avance_dg, false).map((o) => o.dgs)).toEqual([5, 6, 7, 8, 9, 10, 11, 12]);
    });

    it('con una raza mutada (API 1.36.0): las que no admite, sin VD, «no se admite» y su motivo una vez', () => {
        const motivo = 'De 7 a 12 DG la gárgola es Grande: esta raza mutada pide una base Mediana como mucho.';
        const avanceDg = avanceDgGargolaApi();
        avanceDg.Opciones = avanceDg.Opciones.map((o: any) => ({ ...o, Admitida: o.Dgs <= 6, Motivo: o.Dgs <= 6 ? null : motivo }));
        const raza = normalizeRazaApi(razaConAvanceApi({ Avance_dg: avanceDg }));
        expect(raza.Avance_dg?.Opciones[0]).toEqual(jasmine.objectContaining({ Dgs: 5, Admitida: true, Motivo: null }));
        expect(raza.Avance_dg?.Opciones[2]).toEqual(jasmine.objectContaining({ Dgs: 7, Admitida: false, Motivo: motivo }));
        // Sin `Admitida` (fuera de una raza mutada), se admite.
        expect(normalizeRazaApi(razaConAvanceApi()).Avance_dg?.Opciones[0].Admitida).toBeTrue();

        const opciones = opcionesAvanceDg(raza.Avance_dg);
        expect(opciones[3]).toEqual({ dgs: 7, nombre: '7 DG', pie: 'Grande', etiqueta: '7 DG · Grande · no se admite', tamano: 'Grande',
            pieSinTamano: '', admitida: false, motivo });
        expect(motivosNoAdmitidas(opciones)).toEqual([motivo]);
        expect(motivosNoAdmitidas(opcionesAvanceDg(normalizeRazaApi(razaConAvanceApi()).Avance_dg))).toEqual([]);
    });

    it('en filas por tamaño, en su orden', () => {
        const grupos = gruposPorTamano(opcionesAvanceDg(normalizeRazaApi(razaConAvanceApi()).Avance_dg, false));
        expect(grupos.map((g) => [g.tamano, g.opciones.map((o) => o.dgs)])).toEqual([['Mediano', [5, 6]], ['Grande', [7, 8, 9, 10, 11, 12]]]);
        expect(gruposPorTamano([])).toEqual([]);
    });

    it('`avanceDgDisponible` de la ficha (API 1.36.0): sus opciones en orden; null sin él', () => {
        const disponible = leerAvanceDgDisponible({
            dgs: 4, dgsMaximos: 12, dado: 8,
            opciones: [
                { dgs: 8, tamano: { id: 6, nombre: 'Grande' }, vd: 6, dgsAnadidos: 4, dotes: 1, mejoras: [8], puntosHabilidad: 4, admitida: true, motivo: null },
                { dgs: 5, tamano: { id: 5, nombre: 'Mediano' }, vd: 4, dgsAnadidos: 1, dotes: 0, mejoras: [], puntosHabilidad: 1 },
            ],
        });
        expect(disponible).toEqual(jasmine.objectContaining({ dgs: 4, dgsMaximos: 12, dado: 8 }));
        expect(disponible?.opciones.map((o) => o.dgs)).toEqual([5, 8]);
        expect(disponible?.opciones[0]).toEqual(jasmine.objectContaining({ admitida: true, motivo: null, mejoras: [] }));
        expect(disponible?.opciones[1]).toEqual(jasmine.objectContaining({ tamano: { id: 6, nombre: 'Grande' }, vd: 6, dotes: 1, mejoras: [8] }));
        expect(leerAvanceDgDisponible({ dgs: 12, dgsMaximos: 12, dado: 8, opciones: [] })?.opciones).toEqual([]);
        expect(leerAvanceDgDisponible(null)).toBeNull();
        expect(leerAvanceDgDisponible(undefined)).toBeNull();
    });

    it('solo un PNJ, con `Avance_dg`, sin edades ni base de una mutada', () => {
        const raza = normalizeRazaApi(razaConAvanceApi());
        expect(razaConAvanceDg(raza, true)).toBeTrue();
        expect(razaConAvanceDg(raza, false)).toBeFalse();
        expect(razaConAvanceDg(normalizeRazaApi(razaConAvanceApi({ Avance_dg: null })), true)).toBeFalse();
    });

    it('los avisos de lo que no se calcula: con DG añadidos, el de los ataques especiales y, si dobla su VD, el del VD', () => {
        const avance = normalizeRazaApi(razaAvanzadaApi(12)).Avance!;
        expect(avisosDelAvanceDg(avance)).toEqual([AVISO_AVANCE_ATAQUES_ESPECIALES]);
        expect(avisosDelAvanceDg({ ...avance, Vd_doblado: true })).toEqual([AVISO_AVANCE_ATAQUES_ESPECIALES, AVISO_AVANCE_VD_DOBLADO]);
        expect(avisosDelAvanceDg({ ...avance, Dgs_anadidos: 0 })).toEqual([]);
        expect(AVISO_AVANCE_ATAQUES_ESPECIALES).toBe('Revisa los ataques especiales que dependen del tamaño o de los DG (MM, pág. 291).');
        expect(AVISO_AVANCE_VD_DOBLADO).toBe('Ha doblado su VD: revisa su ataque, sus salvaciones y sus CD (MM, pág. 294).');
    });

    it('«Gárgola (12 DG)» con DG añadidos; si no, su nombre', () => {
        expect(razaConDgs('Gárgola', normalizeRazaApi(razaAvanzadaApi(12)).Avance)).toBe('Gárgola (12 DG)');
        expect(razaConDgs('Gárgola', null)).toBe('Gárgola');
    });

    it('«4d8»: los DG raciales con su dado, en minúscula; nada sin DG', () => {
        expect(textoDadosRaciales({ Cantidad: 4, Dado: ' D8 ' })).toBe('4d8');
        expect(textoDadosRaciales({ Cantidad: '12', Dado: 'd10' })).toBe('12d10');
        expect(textoDadosRaciales({ Cantidad: 0, Dado: 'd8' })).toBe('');
        expect(textoDadosRaciales(null)).toBe('');
    });

    it('los aumentos de característica cuentan los ya alcanzados desde los DG de la raza sin avanzar (MM, pág. 291)', () => {
        const partes = { nivelesClase: 0, dgsRaza: 12, dgsPlantillas: 0, ajusteRaza: 5, ajustePlantillas: 0, ajusteSubtipos: 0 };
        // Sin avance, los 12 DG de la raza ya traen sus 3 incrementos.
        expect(aumentosCaracteristicaPorProgresion(partes)).toBe(0);
        // La gárgola de 4 DG avanzada a 12: los de los 8 y los 12 DG.
        expect(aumentosCaracteristicaPorProgresion({ ...partes, dgsRazaBase: 4 })).toBe(2);
        expect(aumentosCaracteristicaPorProgresion({ ...partes, dgsRaza: 7, dgsRazaBase: 4 })).toBe(0);
        expect(aumentosCaracteristicaPorProgresion({ ...partes, dgsRaza: 7, dgsRazaBase: 4, nivelesClase: 1 })).toBe(1);
    });

    describe('el bloque «Avance» del detalle del monstruo (lienzo «Rol: elegir los DG de un monstruo», A1)', () => {
        it('solo las filas que cambian; lo que falta, «—»; el tamaño con su detalle si no es Mediano', () => {
            const base = normalizeRazaApi(razaConAvanceApi({ ant: 4, esp: 5, alc: 5, Vd: null }));
            const seis = normalizeRazaApi(razaAvanzadaApi(6, { ant: 4, esp: 5, alc: 5,
                dg: { Cantidad: 6, Dado: 'D8', Ataque_base: 6, Dotes_extra: 3, Puntos_habilidad: 9 } }));
            expect(filasDelAvanceDg(base, seis).map((f) => [f.etiqueta, f.manual, f.avanzado])).toEqual([
                ['Dados de golpe', '4d8', '6d8'],
                ['Valor de desafío', '—', '5'],
                ['Ataque base', '+4', '+6'],
                ['Dotes', '2', '3'],
            ]);

            const grande = normalizeRazaApi(razaAvanzadaApi(12, { t: { Id: 6, Nombre: 'Grande', Modificador: -1, Modificador_presa: 4 } }));
            const tamano = filasDelAvanceDg(base, grande).find((f) => f.etiqueta === 'Tamaño')!;
            expect([tamano.detalleManual, tamano.detalleAvanzado]).toEqual([null, 'mod. −1, presa +4']);
        });

        it('las características por el tamaño, sin las que son 0, y las mejoras en una frase', () => {
            const avance = normalizeRazaApi(razaAvanzadaApi(12)).Avance!;
            expect(caracteristicasDelAvanceDg(avance)).toEqual([
                { nombre: 'Fuerza', valor: '+8' }, { nombre: 'Destreza', valor: '−2' }, { nombre: 'Constitución', valor: '+4' },
            ]);
            expect(caracteristicasDelAvanceDg({ ...avance, Caracteristicas: { Fuerza: 0, Destreza: 0, Constitucion: 2 } }))
                .toEqual([{ nombre: 'Constitución', valor: '+2' }]);
            expect(caracteristicasDelAvanceDg(null)).toEqual([]);
            expect(textoMejorasDelAvanceDg(avance)).toBe('Gana +1 a una característica a los 8 y a los 12 DG.');
            expect(textoMejorasDelAvanceDg({ ...avance, Mejoras: [8] })).toBe('Gana +1 a una característica a los 8 DG.');
            expect(textoMejorasDelAvanceDg({ ...avance, Mejoras: [] })).toBeNull();
        });
    });
});
