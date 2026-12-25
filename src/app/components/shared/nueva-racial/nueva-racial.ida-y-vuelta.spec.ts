import { FormBuilder } from '@angular/forms';
import { EMPTY, Subject, of } from 'rxjs';
import Swal from 'sweetalert2';
import { normalizeRacial } from 'src/app/services/utils/racial-mapper';
import { IDA_Y_VUELTA_RACIALES } from 'src/testing/ida-y-vuelta-raciales';
import { NuevaRacialComponent } from './nueva-racial.component';

/**
 * «Modificar racial» con la progresión, los bonificadores condicionales, la CD con todos los DG y el «cuenta como» (roadmap
 * `FINALIZADO_razas-mutadas`, 2026-11-12): cargado con el GET real de `rol_dev`, guardar sin tocar nada manda el cuerpo con el
 * que la API devolvió ese mismo GET (`src/testing/ida-y-vuelta-raciales.ts`); y lo que la API rechazaría no se manda.
 */
/** El cuerpo de la muestra con lo que se manda siempre desde la API 1.81.0 y la 1.82.0 (ninguno de la muestra lo lleva). */
const conLoNuevo = (cuerpo: any) => ({ ...cuerpo, rc_formulas: [],
    ...(cuerpo.dotes ? { dotes: cuerpo.dotes.map((d: any) => ({ ...d, otra_si_la_tiene: false })) } : {}),
    racial: { ...cuerpo.racial, puntos_poder: 0, puntos_poder_por_nivel: 0 } });

describe('NuevaRacialComponent (progresión, bonificadores e ida y vuelta)', () => {
    let component: NuevaRacialComponent;
    let racialSvc: jasmine.SpyObj<any>;
    const OBJETIVOS = [
        { Id: 1, Nombre: 'CA', Lista_del_rasgo: null },
        { Id: 2, Nombre: 'Ataque', Lista_del_rasgo: null },
        { Id: 5, Nombre: 'Fortaleza', Lista_del_rasgo: 'salvaciones' },
        { Id: 9, Nombre: 'Habilidad', Lista_del_rasgo: 'habilidades' },
        { Id: 15, Nombre: 'Nivel de lanzador', Lista_del_rasgo: null },
        { Id: 18, Nombre: 'Pruebas de característica y habilidades', Lista_del_rasgo: null, De_siempre_en_el_rasgo: true,
            Caracteristica_en_el_rasgo: true },
    ];
    const TIPOS = [{ Id: 8, Nombre: 'Esquiva', Apila: true }, { Id: 14, Nombre: 'Racial', Apila: false }, { Id: 19, Nombre: 'Sin tipo', Apila: true }];

    const editar = (get: any) => {
        racialSvc.getRacial.and.returnValue(of(normalizeRacial(get)));
        component.modo = 'editar';
        component.idRacial = get.Id;
        component.ngOnChanges({
            modo: { currentValue: 'editar', previousValue: 'crear', firstChange: false, isFirstChange: () => false },
            idRacial: { currentValue: get.Id, previousValue: null, firstChange: false, isFirstChange: () => false },
        });
    };

    beforeEach(() => {
        racialSvc = jasmine.createSpyObj('RacialService', ['crearRacial', 'actualizarRacial', 'getRacial', 'getRaciales']);
        racialSvc.getRaciales.and.returnValue(of([{ Id: 12, Nombre: 'Visión en la oscuridad 60\'' }, { Id: 13, Nombre: 'Vuelo' }]));
        racialSvc.actualizarRacial.and.resolveTo({ message: 'Actualizado', idRacial: 41, racial: normalizeRacial({ Id: 41 }) });
        component = new NuevaRacialComponent(
            new FormBuilder(),
            {
                acl$: new Subject<void>().asObservable(),
                isLoggedIn$: new Subject<boolean>().asObservable(),
                can: () => true,
                getPermissionDeniedMessage: () => 'Sin permisos suficientes.',
            } as any,
            racialSvc as any,
            { getDotes: () => of([{ Id: 5, Nombre: 'Alerta', Tipos: [{ Id: 30, Nombre: 'Tocado por diablos', Usado: 1 }] }]) } as any,
            { getHabilidades: () => of([]), getHabilidadesCustom: () => of([]), habilidadesCustomMutadas$: EMPTY } as any,
            { getConjuros: () => of([]) } as any,
            { getRazas: () => of([{ Id: 2, Nombre: 'Elfo' }, { Id: 24, Nombre: 'Elfo (MJ)' }]) } as any,
            { cargar: () => Promise.resolve() } as any,
            { getCatalogos: () => of({ Objetivos_modificador: OBJETIVOS, Tipos_bonificador: TIPOS }) } as any,
            { getManiobrabilidades: () => of([{ Id: 0, Nombre: 'No vuela' }, { Id: 3, Nombre: 'Regular' }]) } as any,
            { getTiposCriatura: () => of([{ Id: 10, Nombre: 'Gigante' }]) } as any,
            { getSubtipos: () => of([{ Id: 68, Nombre: 'Orco' }]) } as any,
        );
        spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ isConfirmed: true } as any));
        component.ngOnInit();
    });

    afterEach(() => component.ngOnDestroy());

    IDA_Y_VUELTA_RACIALES.forEach(({ nombre, get, cuerpo }) => {
        it(`guardar sin tocar nada manda el cuerpo de la ida y vuelta: ${nombre}`, () => {
            editar(get);
            expect((component as any).construirPayload()).toEqual(conLoNuevo(cuerpo));
            expect(component.isDirty).toBeFalse();
        });
    });

    it('la muestra tiene progresión, bonificadores, la CD, el «cuenta como» y una habilidad con «Elegir» y su condición', () => {
        const cuerpos = IDA_Y_VUELTA_RACIALES.map((caso) => caso.cuerpo);
        expect(cuerpos.some((c) => (c.progresion ?? []).some((p) => p.velocidad?.id_maniobrabilidad))).toBeTrue();
        expect(cuerpos.some((c) => (c.progresion ?? []).some((p) => p.id_tipo_dote))).toBeTrue();
        expect(cuerpos.some((c) => (c.progresion ?? []).some((p) => p.valor))).toBeTrue();
        expect(cuerpos.some((c) => (c.bonificadores_condicionales ?? []).some((b) => b.contra.length > 0))).toBeTrue();
        expect(cuerpos.some((c) => c.racial.id_caracteristica_cd)).toBeTrue();
        expect(cuerpos.some((c) => (c.habilidades?.base ?? []).some((h) => h.id_extra === 0 && h.condicion))).toBeTrue();
        expect(cuerpos.some((c) => (c.progresion ?? []).some((p) => p.elige_opcional))).toBeTrue();
        expect(cuerpos.some((c) => c.racial.cd_dg_totales === true)).toBeTrue();
        expect(cuerpos.some((c) => (c.cuenta_como ?? []).some((f) => 'id_raza' in f))).toBeTrue();
        expect(cuerpos.some((c) => (c.cuenta_como ?? []).some((f) => 'id_tipo' in f))).toBeTrue();
        expect(cuerpos.some((c) => (c.bonificadores_condicionales ?? []).some((b) => b.condicion === '' && b.contra.length === 0))).toBeTrue();
        // Los sigilos de poder: a las pruebas de una característica y con la cantidad que sigue la cifra del rasgo.
        expect(cuerpos.some((c) => (c.bonificadores_condicionales ?? []).some((b) => b.id_caracteristica && b.cantidad_del_valor))).toBeTrue();
        expect(cuerpos.some((c) => (c.bonificadores_condicionales ?? []).some((b) => !b.id_caracteristica && b.cantidad_del_valor))).toBeTrue();
        // Krau: sin condición y sin pasar de sus DG (la última tanda, 2026-11-12).
        expect(cuerpos.some((c) => (c.bonificadores_condicionales ?? []).some((b) => b.tope_dg && b.condicion === ''))).toBeTrue();
    });

    it('un bonificador a las pruebas de característica pide la característica; al cambiar de objetivo se vacía', () => {
        const hoon = IDA_Y_VUELTA_RACIALES.find((caso) => caso.nombre === 'Sigilo de poder: hoon (vida)')!;
        editar(hoon.get);
        const [sabiduria] = component.bonificadoresRows;
        expect(component.pideCaracteristica(sabiduria)).toBeTrue();
        expect(component.resumenBonificador(sabiduria, 0)).toBe('1 · Pruebas de característica y habilidades de Sabiduría +1 (sin tipo)');
        component.alternarCantidadDelValor(sabiduria);
        sabiduria.id_objetivo = 1;
        component.cambiarObjetivoBonificador(sabiduria);

        const [enviado] = (component as any).construirPayload().bonificadores_condicionales;
        expect(enviado).toEqual(jasmine.objectContaining({ id_objetivo: 1, id_caracteristica: null, cantidad_del_valor: false }));
        expect(component.isDirty).toBeTrue();
    });

    it('la elección de un grupo opcional, la CD con todos los DG y el «cuenta como» se cambian y se mandan', () => {
        const sigilos = IDA_Y_VUELTA_RACIALES.find((caso) => (caso.cuerpo.progresion ?? []).some((p) => p.elige_opcional))!;
        editar(sigilos.get);
        component.progresionRows[0].elige_opcional = 2;
        component.form.patchValue({ id_caracteristica_cd: 6 });
        component.toggleCdDgTotales();
        component.anadirCuentaComo('tipo_criatura', 10);
        component.anadirCuentaComo('raza', 24);
        component.anadirCuentaComo('raza', 24);

        const payload = (component as any).construirPayload();

        expect(component.isDirty).toBeTrue();
        expect(payload.progresion[0].elige_opcional).toBe(2);
        expect(payload.racial).toEqual(jasmine.objectContaining({ id_caracteristica_cd: 6, cd_dg_totales: true }));
        expect(payload.cuenta_como).toEqual([{ id_tipo: 10 }, { id_raza: 24 }]);
        expect(component.filasCuentaComo('raza').map((f) => f.nombre)).toEqual(['Elfo (MJ)']);
        expect(component.textoCd).toBe('La CD: 10 + ½ de todos sus DG + su modificador de Carisma.');

        component.quitarCuentaComo(component.filasCuentaComo('tipo_criatura')[0]);
        component.form.patchValue({ id_caracteristica_cd: 0 });
        component.alCambiarCaracteristicaCd();

        expect((component as any).construirPayload().cuenta_como).toEqual([{ id_raza: 24 }]);
        expect(component.form.controls.cd_dg_totales.value).toBeFalse();
        expect(component.muestraCdDgTotales).toBeFalse();
    });

    it('carga el bonificador de la CD del racial, lo enseña en la frase y lo manda al guardar', () => {
        const corazon = IDA_Y_VUELTA_RACIALES.find((caso) => caso.get.Cd_dg_totales === true)!;
        editar({ ...corazon.get, Cd_bonificador: 2 });

        expect(component.form.controls.cd_bonificador.value).toBe(2);
        expect(component.muestraCdBonificador).toBeTrue();
        expect(component.isDirty).toBeFalse();
        expect(component.textoCd).toBe('La CD: 10 + ½ de todos sus DG + su modificador de Constitución + 2.');
        expect((component as any).construirPayload().racial.cd_bonificador).toBe(2);

        component.form.controls.cd_bonificador.setValue(1);
        expect(component.isDirty).toBeTrue();
    });

    it('los puntos de poder del racial van y vuelven, y se quitan con un 0', () => {
        editar({ ...IDA_Y_VUELTA_RACIALES[0].get, Puntos_poder: 2, Puntos_poder_por_nivel: 1 });
        expect(component.isDirty).toBeFalse();
        expect((component as any).construirPayload().racial).toEqual(jasmine.objectContaining({ puntos_poder: 2, puntos_poder_por_nivel: 1 }));

        component.form.patchValue({ puntos_poder: 0 });
        expect(component.isDirty).toBeTrue();
        expect((component as any).construirPayload().racial).toEqual(jasmine.objectContaining({ puntos_poder: 0, puntos_poder_por_nivel: 1 }));
        component.form.controls.puntos_poder.setValue(-1);
        expect(component.form.controls.puntos_poder.invalid).toBeTrue();
    });

    it('la resistencia a conjuros como dato va y vuelve, y lo que rechazaría la API no se manda', () => {
        editar({ ...IDA_Y_VUELTA_RACIALES.find((caso) => !(caso.cuerpo.bonificadores_condicionales ?? []).length)!.get, Rc_formulas: [{ Tipo: 'conjuros', Base: 11, Por: 'nivel_de_clase', Veces: 1, Cada: 1, Por_encima_de: 0 }] });
        expect(component.isDirty).toBeFalse();
        expect((component as any).construirPayload().rc_formulas).toEqual([jasmine.objectContaining({ base: 11, por: 'nivel_de_clase' })]);
        component.cambiarRcFormulas([{ ...component.rcFormulas[0], minimo: 9, maximo: 5 }]);
        expect(component.isDirty).toBeTrue();
        expect((component as any).comprobarListas()).toBeTrue();
        expect(component.errorRcFormulas).toContain('mínimo');
        component.cambiarRcFormulas([]);
        expect((component as any).construirPayload().rc_formulas).toEqual([]);
    });

    it('al quitar el «cuenta como» que tenía, manda la lista vacía (la API lo quita)', () => {
        const sangre = IDA_Y_VUELTA_RACIALES.find((caso) => (caso.cuerpo.cuenta_como ?? []).length > 0)!;
        editar(sangre.get);
        component.cuentaComoRows.forEach((fila) => component.quitarCuentaComo(fila));

        expect((component as any).construirPayload().cuenta_como).toEqual([]);
        expect(component.isDirty).toBeTrue();
    });

    it('los rangos gratuitos por DG de una habilidad (el dragón zafiro) van y vuelven; sin ellos, no se mandan', () => {
        const caso = IDA_Y_VUELTA_RACIALES.find((c) => (c.get?.Habilidades?.Base ?? []).length > 0)!;
        const get = JSON.parse(JSON.stringify(caso.get));
        get.Habilidades.Base[0].Rangos_por_dg = 1;
        editar(get);
        const cuerpo = JSON.parse(JSON.stringify(caso.cuerpo));
        cuerpo.habilidades.base[0].rangos_por_dg = 1;
        expect((component as any).construirPayload()).toEqual(conLoNuevo(cuerpo));
        expect(component.habilidadesBaseRows[0].rangos_por_dg).toBe(1);
        expect((caso.cuerpo.habilidades?.base ?? []).some((h: any) => 'rangos_por_dg' in h)).toBeFalse();
    });

    it('lo de las líneas de sangre va y vuelve intacto: el nivel de la línea, la elección con su condición, lo que se suma y la armadura natural', () => {
        const get = {
            ...IDA_Y_VUELTA_RACIALES[0].get, Armadura_natural: 1,
            Dotes: [{ Id_dote: 5, Dote: 'Alerta', Id_extra: -1, Extra: '', Otra_si_la_tiene: true }],
            Habilidades: { Base: [{ Id_habilidad: 3, Habilidad: 'Nadar', Rangos: 2, Id_extra: -1, Se_suma: true, Cada_niveles_de_clase: 2 }], Custom: [] },
            Progresion: [
                { Medida: 'linea', Desde: 7, Gana: { Id: 12, Nombre: 'a' }, Alternativa: 1, Condicion: 'si es bueno' },
                { Medida: 'linea', Desde: 7, Gana: { Id: 13, Nombre: 'b' }, Alternativa: 1, Condicion: 'si es maligno' },
                { Medida: 'nivel', Desde: 2, Velocidad: { Tipo: 'Correr', Pies: 5, Se_suma: true } },
                { Medida: 'nivel', Desde: 9, Velocidad: { Tipo: 'Volar', Pies: 0, Como_terrestre: true, Maniobrabilidad: { Id: 3, Nombre: 'Regular' } } },
            ],
        };
        editar(get);
        expect(component.isDirty).toBeFalse();
        const cuerpo = (component as any).construirPayload();
        expect(cuerpo.racial.armadura_natural).toBe(1);
        expect(cuerpo.dotes).toEqual([{ id_dote: 5, id_extra: -1, otra_si_la_tiene: true }]);
        expect([cuerpo.habilidades.base[0].se_suma, cuerpo.habilidades.base[0].cada_niveles_de_clase]).toEqual([true, 2]);
        expect(cuerpo.progresion).toEqual([
            { medida: 'linea', desde: 7, id_racial_gana: 12, alternativa: 1, condicion: 'si es bueno' },
            { medida: 'linea', desde: 7, id_racial_gana: 13, alternativa: 1, condicion: 'si es maligno' },
            { medida: 'nivel', desde: 2, velocidad: { tipo: 'correr', pies: 5, se_suma: true } },
            { medida: 'nivel', desde: 9, velocidad: { tipo: 'volar', como_terrestre: true, id_maniobrabilidad: 3 } },
        ]);
        component.form.patchValue({ armadura_natural: 0 });
        expect((component as any).construirPayload().racial.armadura_natural).toBe(0);
        component.progresionRows[0].id_racial_gana = null;
        expect((component as any).comprobarListas()).toBeTrue();
        expect(component.errorProgresion).toContain('necesita el rasgo que gana');
    });

    it('las filas nuevas van al cuerpo con lo que tienen', () => {
        component.form.patchValue({ nombre: 'Alas de prueba' });
        component.agregarProgresion();
        const fila = component.progresionRows[0];
        fila.desde = 6;
        fila.velocidad = 'volar';
        fila.pies = 30;
        fila.id_maniobrabilidad = 3;
        component.elegirRasgoProgresion(fila, 'id_racial_gana', 13);
        component.agregarBonificador();
        const bonificador = component.bonificadoresRows[0];
        Object.assign(bonificador, { id_objetivo: 2, id_tipo_bonificador: 14, cantidad: 1, condicion: 'contra orcos' });
        bonificador.catalogoContra = 'subtipo';
        component.anadirContra(bonificador, 68);

        const payload = (component as any).construirPayload();

        expect(payload.progresion).toEqual([
            { medida: 'dg', desde: 6, id_racial_gana: 13, velocidad: { tipo: 'volar', pies: 30, id_maniobrabilidad: 3 } },
        ]);
        expect(payload.bonificadores_condicionales).toEqual([
            { id_objetivo: 2, id_tipo_bonificador: 14, cantidad: 1, condicion: 'contra orcos', contra: [{ id_subtipo: 68 }],
                id_caracteristica: null, cantidad_del_valor: false, tope_dg: false },
        ]);
        expect(component.bonificadoresRows[0].contra[0].nombre).toBe('Orco');
    });

    it('al quitar el movimiento o dejar de volar se van los pies y la maniobrabilidad', () => {
        component.agregarProgresion();
        const fila = component.progresionRows[0];
        Object.assign(fila, { desde: 6, velocidad: 'volar', pies: 30, id_maniobrabilidad: 3 });
        fila.velocidad = 'nadar';
        component.cambiarVelocidadProgresion(fila);
        expect(fila.id_maniobrabilidad).toBeNull();
        expect(fila.pies).toBe(30);
        fila.velocidad = null;
        component.cambiarVelocidadProgresion(fila);
        expect(fila.pies).toBeNull();
    });

    it('no ofrece como bonificador condicional lo que va en su lista ni el propio rasgo en la progresión', () => {
        component.agregarBonificador();
        expect(component.objetivosDeBonificador(component.bonificadoresRows[0]).map((o) => o.Id)).toEqual([1, 2, 15, 18]);
        expect(component.tiposDoteOpciones).toEqual([{ id: 30, nombre: 'Tocado por diablos' }]);
        expect(component.maniobrabilidades).toEqual([{ id: 3, nombre: 'Regular' }]);
        editar({ ...IDA_Y_VUELTA_RACIALES[0].get, Id: 12 });
        expect(component.racialesParaProgresion.map((r) => r.id)).toEqual([13]);
    });

    it('lo que la API rechazaría no se manda: lo dice en su tarjeta y salta a su paso', async () => {
        component.form.patchValue({ nombre: 'Rasgo de prueba' });
        component.agregarProgresion();
        component.progresionRows[0].desde = 4;

        await component.guardarRacial();

        expect(racialSvc.crearRacial).not.toHaveBeenCalled();
        expect(component.errorProgresion).toContain('tiene que dar o cambiar algo');
        expect(component.pasoActual).toBe(2);

        component.progresionRows = [];
        component.agregarBonificador();
        Object.assign(component.bonificadoresRows[0], { id_objetivo: 5, id_tipo_bonificador: 14, cantidad: 2, condicion: 'contra veneno' });

        await component.guardarRacial();

        expect(racialSvc.crearRacial).not.toHaveBeenCalled();
        expect(component.errorProgresion).toBeNull();
        expect(component.errorBonificadores).toContain('las salvaciones van en «Salvaciones»');
        expect(component.pasoActual).toBe(3);

        component.bonificadoresRows = [];
        component.agregarProgresion();
        Object.assign(component.progresionRows[0], { medida: 'nivel', desde: 2, elige_opcional: 100 });

        await component.guardarRacial();

        expect(racialSvc.crearRacial).not.toHaveBeenCalled();
        expect(component.errorProgresion).toContain('«Otro rasgo del grupo opcional» va de 1 a 99');
        expect(component.pasoActual).toBe(2);

        component.progresionRows[0].elige_opcional = 1;
        component.anadirCuentaComo('raza', 24);
        component.cuentaComoRows = [...component.cuentaComoRows, { ...component.cuentaComoRows[0], uid: 'otra' }];

        await component.guardarRacial();

        expect(racialSvc.crearRacial).not.toHaveBeenCalled();
        expect(component.errorCuentaComo).toContain('está repetido');
        expect(component.pasoActual).toBe(0);
    });
});
