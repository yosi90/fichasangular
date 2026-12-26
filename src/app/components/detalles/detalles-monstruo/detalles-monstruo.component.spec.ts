import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FICHA_DETALLE_COMPONENTES } from 'src/app/components/detalles/ficha';
import { TextoManualComponent } from 'src/app/components/shared/texto-manual/texto-manual.component';
import { DoteContextual } from 'src/app/interfaces/dote-contextual';
import { MonstruoDetalle } from 'src/app/interfaces/monstruo';
import { RacialDetalle } from 'src/app/interfaces/racial';
import { ManualDetalleNavigationService } from 'src/app/services/manual-detalle-navigation.service';
import { UserService } from 'src/app/services/user.service';
import { NavegacionRolService } from 'src/app/services/navegacion-rol.service';
import { CampanaService } from 'src/app/services/campana.service';
import { of } from 'rxjs';
import { DetallesMonstruoComponent, puedeTomarClasesConSuRaza, textoAvance } from './detalles-monstruo.component';
import { leerArmasNaturales } from 'src/app/services/utils/armas-naturales';
import { lectorFicha, limpio } from 'src/testing/ficha-detalle';
import { By } from '@angular/platform-browser';
import { Raza } from 'src/app/interfaces/raza';
import { RazaService } from 'src/app/services/raza.service';
import { normalizeRazaApi } from 'src/app/services/utils/raza-mapper';
import { ID_RAZA_CON_AVANCE, razaAvanzadaDetalleApi, razaConAvanceApi, razaConAvanceDetalleApi } from 'src/testing/raza-con-avance';
import { AvanceMonstruoComponent } from './avance-monstruo/avance-monstruo.component';

function crearMonstruoMock(partial?: Partial<MonstruoDetalle>): MonstruoDetalle {
    return {
        Id: 1,
        Nombre: 'Lobo terrible',
        Descripcion: 'Descripcion',
        Manual: { Id: 1, Nombre: 'Manual base', Pagina: 12 },
        Tipo: { Id: 2, Nombre: 'Bestia', Descripcion: '', Oficial: true },
        Tamano: { Id: 3, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0 },
        Dados_golpe: { Cantidad: '2', Tipo_dado: { Id: 1, Nombre: 'd8' }, Suma: 2 },
        Movimientos: { Correr: 40, Nadar: 0, Volar: 0, Trepar: 0, Excavar: 0 },
        Maniobrabilidad: {
            Id: 0,
            Nombre: '',
            Velocidad_avance: '',
            Flotar: 0,
            Volar_atras: 0,
            Contramarcha: 0,
            Giro: '',
            Rotacion: '',
            Giro_max: '',
            Angulo_ascenso: '',
            Velocidad_ascenso: '',
            Angulo_descenso: '',
            Descenso_ascenso: 0,
        },
        Alineamiento: {
            Id: 1,
            Basico: { Id_basico: 1, Nombre: 'Neutral' },
            Ley: { Id_ley: 1, Nombre: 'Neutral' },
            Moral: { Id_moral: 1, Nombre: 'Neutral' },
            Prioridad: { Id_prioridad: 1, Nombre: 'Neutral' },
            Descripcion: 'Neutral',
        },
        Iniciativa: 2,
        Defensa: {
            Ca: 14,
            Toque: 12,
            Desprevenido: 12,
            Armadura_natural: 2,
            Reduccion_dano: '',
            Resistencia_conjuros: '',
            Resistencia_elemental: '',
        },
        Ataque: { Ataque_base: 2, Presa: 3, Ataques: 'Mordisco', Ataque_completo: 'Mordisco' },
        Espacio: 5,
        Alcance: 5,
        Salvaciones: { Fortaleza: 4, Reflejos: 5, Voluntad: 1 },
        Caracteristicas: {
            Fuerza: 15, Fuerza_modificador: 2,
            Destreza: 13, Destreza_modificador: 1,
            Constitucion: 14, Constitucion_modificador: 2,
            Inteligencia: 2, Inteligencia_modificador: -4,
            Sabiduria: 12, Sabiduria_modificador: 1,
            Carisma: 10, Carisma_modificador: 0,
        },
        Cd_sortilegas: '',
        Valor_desafio: '2',
        Tesoro: 'Ninguno',
        Familiar: false,
        Companero: true,
        Oficial: true,
        Idiomas: [],
        Alineamientos_requeridos: { Familiar: [], Companero: [] },
        Sortilegas: [],
        Habilidades: [],
        Dotes: [],
        Niveles_clase: [],
        Subtipos: [],
        Raciales: [],
        Ataques_especiales: [],
        Familiares: [],
        Companeros: [],
        Personajes_relacionados: { Por_familiar: [], Por_companero: [] },
        ...partial,
    };
}

describe('DetallesMonstruoComponent', () => {
    let component: DetallesMonstruoComponent;
    let fixture: ComponentFixture<DetallesMonstruoComponent>;
    let manualNavSpy: jasmine.SpyObj<ManualDetalleNavigationService>;
    const elemento = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const { texto, titulos, datos, enlace, valor, franja, casillas } = lectorFicha(elemento);
    const combate = (): string[][] => {
        const dts = Array.from(elemento().querySelectorAll('.monstruo-pares dt')).map((d) => limpio(d));
        const dds = Array.from(elemento().querySelectorAll('.monstruo-pares dd')).map((d) => limpio(d));
        return dts.map((dt, i) => [dt, dds[i]]);
    };

    let usuario: { can: jasmine.Spy; IsLoggedIn?: boolean; };
    let navegacion: { abrir: jasmine.Spy };
    let campanas: { CampaignRole: string; }[];
    let razaSvc: { getRaza: jasmine.Spy; getRazaAvanzada: jasmine.Spy; };

    beforeEach(async () => {
        navegacion = { abrir: jasmine.createSpy('abrir') };
        campanas = [];
        manualNavSpy = jasmine.createSpyObj<ManualDetalleNavigationService>('ManualDetalleNavigationService', ['abrirDetalleManual']);
        usuario = { can: jasmine.createSpy('can').and.returnValue(false) };
        razaSvc = {
            getRaza: jasmine.createSpy('getRaza').and.callFake(async (id: number) => of({ Id: id, Nombre: 'Sin avance' } as Raza)),
            getRazaAvanzada: jasmine.createSpy('getRazaAvanzada'),
        };

        await TestBed.configureTestingModule({
            declarations: [DetallesMonstruoComponent, TextoManualComponent, ...FICHA_DETALLE_COMPONENTES],
            providers: [
                { provide: ManualDetalleNavigationService, useValue: manualNavSpy },
                { provide: UserService, useValue: usuario },
                { provide: RazaService, useValue: razaSvc },
                { provide: NavegacionRolService, useValue: navegacion },
                { provide: CampanaService, useValue: { getListCampanas: () => Promise.resolve(of(campanas)) } },
            ],
            schemas: [NO_ERRORS_SCHEMA],
        }).compileComponents();

        fixture = TestBed.createComponent(DetallesMonstruoComponent);
        component = fixture.componentInstance;
        component.monstruo = crearMonstruoMock();
    });

    it('enlaza su raza de PNJ y dice su avance (fase 5, tanda 3a)', () => {
        component.monstruo = {
            ...crearMonstruoMock(), Raza: { Id: 500, Nombre: 'Saga marina', Solo_pnj: true },
            Avance: { Segun_clase: true, Rangos_dg: [] },
        } as MonstruoDetalle;
        fixture.detectChanges();
        expect(valor('Avance')).toBe('Según clase de personaje');
        enlace('Saga marina (solo PNJ)').click();
        expect(navegacion.abrir).toHaveBeenCalledWith({
            clase: 'referencia-manual', referencia: { tipo: 'raza', id: 500, nombre: 'Saga marina', manualId: 0 },
        });
    });

    describe('«Crear PNJ con clases» (fase 5, tanda 3b)', () => {
        const conRaza = (inteligencia: number | null): MonstruoDetalle => ({
            ...crearMonstruoMock(), Nombre: 'Hombre lagarto', Raza: { Id: 77, Nombre: 'Hombre lagarto', Solo_pnj: false },
            Caracteristicas: { ...crearMonstruoMock().Caracteristicas, Inteligencia: inteligencia },
        } as MonstruoDetalle);
        const boton = (): HTMLButtonElement | undefined => Array.from(elemento().querySelectorAll('button'))
            .find((b) => limpio(b).includes('Crear PNJ con clases')) as HTMLButtonElement | undefined;

        async function abrir(monstruo: MonstruoDetalle, dirige: boolean): Promise<jasmine.Spy> {
            usuario.IsLoggedIn = true;
            usuario.can.and.callFake((recurso: string, accion: string) => recurso === 'personajes' && accion === 'create');
            campanas = [{ CampaignRole: dirige ? 'master' : 'jugador' }];
            const emitido = jasmine.createSpy('crearPnj');
            component.crearPnj.subscribe(emitido);
            component.monstruo = monstruo;
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();
            return emitido;
        }

        it('lo ve quien dirige alguna campaña y abre el PNJ del monstruo', async () => {
            const monstruo = conRaza(10);
            const emitido = await abrir(monstruo, true);
            boton()!.click();
            expect(emitido).toHaveBeenCalledWith({ monstruo, dgs: null });
        });

        it('no lo ve quien no dirige ninguna', async () => {
            await abrir(conRaza(10), false);
            expect(boton()).toBeUndefined();
        });

        it('solo con su raza enlazada y con Inteligencia 3 o más', () => {
            expect(puedeTomarClasesConSuRaza(conRaza(3))).toBeTrue();
            expect(puedeTomarClasesConSuRaza(conRaza(2))).toBeFalse();
            expect(puedeTomarClasesConSuRaza(conRaza(null))).toBeFalse();
            expect(puedeTomarClasesConSuRaza({ ...conRaza(10), Raza: null })).toBeFalse();
        });
    });

    it('el texto del avance: los rangos con su tamaño, según clase o ninguno', () => {
        expect(textoAvance({ Segun_clase: false, Rangos_dg: [
            { Desde: 7, Hasta: 12, Tamano: { Id: 6, Nombre: 'Grande' } }, { Desde: 13, Hasta: 21, Tamano: { Id: 7, Nombre: 'Enorme' } }] }))
            .toBe('7-12 DG (Grande); 13-21 DG (Enorme)');
        expect(textoAvance({ Segun_clase: true, Rangos_dg: [{ Desde: 3, Hasta: 5, Tamano: { Id: 4, Nombre: 'Mediano' } }] }))
            .toBe('3-5 DG (Mediano); según clase de personaje');
        expect(textoAvance({ Segun_clase: false, Rangos_dg: [] })).toBe('Ninguno');
        expect(textoAvance({ Segun_clase: null, Rangos_dg: [] })).toBeNull();
        expect(textoAvance(undefined)).toBeNull();
    });

    it('emite eventos de navegación principales', () => {
        const conjuroSpy = spyOn(component.conjuroDetallesId, 'emit');
        const doteSpy = spyOn(component.doteDetalles, 'emit');
        const racialSpy = spyOn(component.racialDetalles, 'emit');
        const claseSpy = spyOn(component.claseDetallesId, 'emit');
        const subtipoSpy = spyOn(component.subtipoDetalles, 'emit');
        const tipoSpy = spyOn(component.tipoCriaturaDetallesId, 'emit');
        const relacionadoSpy = spyOn(component.monstruoRelacionadoDetalles, 'emit');

        const doteCtx: DoteContextual = {
            Dote: {
                Id: 9,
                Nombre: 'Alerta',
                Descripcion: '',
                Beneficio: '',
                Normal: '',
                Especial: '',
                Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
                Tipos: [],
                Repetible: 0,
                Repetible_distinto_extra: 0,
                Repetible_comb: 0,
                Comp_arma: 0,
                Oficial: true,
                Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0 },
                Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] },
                Extras_de_todo_el_catalogo: { Armas: false, Armaduras: false, Escuelas: false, Habilidades: false },
                Modificadores: {},
                Prerrequisitos: {},
            },
            Contexto: {
                Entidad: 'personaje',
                Id_personaje: 0,
                Id_extra: -1,
                Extra: 'No aplica',
                Origen: 'Catalogo',
            },
        };
        const racial: RacialDetalle = {
            Id: 5,
            Nombre: 'Mordisco mejorado',
            Descripcion: '',
            Oficial: true,
            Dotes: [],
            Habilidades: { Base: [], Custom: [] },
            Caracteristicas: [],
            Salvaciones: [],
            Sortilegas: [],
            Ataques: [],
            Prerrequisitos_flags: { raza: false, caracteristica_minima: false },
            Prerrequisitos: { raza: [], caracteristica: [] },
        };
        const relacionado = crearMonstruoMock({ Id: 4, Nombre: 'Lobo alfa' });

        component.abrirDetallesConjuro(11);
        component.abrirDetallesDote(doteCtx);
        component.abrirDetallesRacial(racial);
        component.abrirDetallesClase(7);
        component.abrirDetallesSubtipo({ Id: 3, Nombre: 'Frio' });
        component.abrirDetallesTipoCriatura(2);
        component.abrirDetallesMonstruoRelacionado(relacionado);

        expect(conjuroSpy).toHaveBeenCalledWith(11);
        expect(doteSpy).toHaveBeenCalledWith(doteCtx);
        expect(racialSpy).toHaveBeenCalledWith(racial);
        expect(claseSpy).toHaveBeenCalledWith(7);
        expect(subtipoSpy).toHaveBeenCalledWith({ Id: 3, Nombre: 'Frio' });
        expect(tipoSpy).toHaveBeenCalledWith(2);
        expect(relacionadoSpy).toHaveBeenCalledWith(relacionado);
    });

    it('enseña cada característica en su casilla, con el modificador de la API y «—» sin valor', () => {
        component.monstruo = crearMonstruoMock({
            Caracteristicas: {
                ...crearMonstruoMock().Caracteristicas,
                Constitucion: null,
                Constitucion_modificador: null,
            },
        });
        fixture.detectChanges();

        expect(Array.from(elemento().querySelectorAll('.ficha-casilla')).map((c) => c.getAttribute('aria-label'))).toEqual([
            'Fuerza 15 (+2)', 'Destreza 13 (+1)', 'Constitución —', 'Inteligencia 2 (-4)', 'Sabiduría 12 (+1)', 'Carisma 10 (+0)',
        ]);
        expect(casillas()[0]).toEqual(['FUE', '15', '+2']);
        expect(casillas()[2]).toEqual(['CON', '—']);
        expect(casillas()[5]).toEqual(['CAR', '10', '+0']);
        expect(texto()).not.toContain('null');
    });

    it('las armas naturales de un compañero, con su crítico y lo que se las cambia (API 1.104.0)', () => {
        component.monstruo = crearMonstruoMock({ Armas_naturales: leerArmasNaturales([{ Id_arma_natural: 2, Arma_natural: 'Garra', Cantidad: 2, Dano: '1d3', Primaria: true,
            Texto: '2 garras 1d3 (mágica +1, hiriente)', Critico: { texto: '19-20/x2' }, Origenes: ['Armas naturales mejoradas', 'Crítico mejorado'] }]) });
        fixture.detectChanges();
        const armas = elemento().querySelector('app-ficha-armas-naturales')!;
        expect(limpio(armas)).toBe('2 garras 1d3 (mágica +1, hiriente) · Crítico 19-20/x2');
    });

    it('pinta la cabecera, la franja de datos principales, el combate y el resumen', () => {
        component.monstruo = crearMonstruoMock({
            Movimientos: { Correr: 40, Nadar: 20, Volar: 0, Trepar: 0, Excavar: 0 },
            Idiomas: [{ Id: 1, Nombre: 'Común' } as any],
            Defensa: { ...crearMonstruoMock().Defensa, Reduccion_dano: '5/plata' },
        });
        fixture.detectChanges();

        expect(limpio(elemento().querySelector('.ficha-cabecera__tipo'))).toBe('Monstruo · Bestia · Mediano');
        expect(limpio(elemento().querySelector('.ficha-cabecera__nombre'))).toBe('Lobo terrible');
        expect(limpio(elemento().querySelector('.ficha-cabecera__manual'))).toContain('Manual base · pág. 12');
        expect(Array.from(elemento().querySelectorAll('.ficha-etiqueta')).map((e) => limpio(e)))
            .toEqual(['Puede ser compañero animal', 'Oficial']);
        expect(franja()).toEqual([
            ['Valor de desafío', '2'],
            ['Dados de golpe', '2d8+2'],
            ['Clase de armadura', '14 toque 12, desprevenido 12'],
            ['Iniciativa', '+2'],
            ['Velocidad', "40' nadar 20'"],
        ]);
        expect(combate()).toEqual([
            ['Ataque base / presa', '+2 / +3'],
            ['Ataque', 'Mordisco'],
            ['Ataque completo', 'Mordisco'],
            ['Salvaciones', 'Fortaleza +4, Reflejos +5, Voluntad +1'],
            ['Armadura natural', '+2'],
            ['Espacio / alcance', "5' / 5'"],
            ['Reducción del daño', '5/plata'],
        ]);
        expect(datos()).toEqual([
            ['Tipo', 'Bestia'],
            ['Tamaño', 'Mediano'],
            ['Alineamiento', 'Neutral'],
            ['Tesoro', 'Ninguno'],
            ['Idiomas', 'Común'],
        ]);
        expect(titulos()).toEqual(['Combate', 'Descripción', 'En resumen']);
    });

    it('sin preferencia de ley ni de moral, el alineamiento dice «Sin preferencia», como en el lienzo', () => {
        component.monstruo = crearMonstruoMock({
            Alineamiento: {
                Id: 2,
                Basico: null,
                Ley: { Id_ley: 10, Nombre: 'Ninguna preferencia' },
                Moral: { Id_moral: 10, Nombre: 'Ninguna preferencia' },
                Prioridad: null,
                Descripcion: null,
            } as any,
        });
        fixture.detectChanges();

        expect(valor('Alineamiento')).toBe('Sin preferencia');
    });

    it('no enseña lo que la API da vacío o null, ni secciones sin contenido', () => {
        component.monstruo = crearMonstruoMock({
            Descripcion: null as any,
            Tesoro: null as any,
            Ataque: { Ataque_base: 0, Presa: -1, Ataques: null as any, Ataque_completo: '' },
            Alineamiento: null as any,
            Espacio: 0,
            Alcance: 0,
        });
        fixture.detectChanges();

        expect(combate()).toEqual([
            ['Ataque base / presa', '+0 / -1'],
            ['Salvaciones', 'Fortaleza +4, Reflejos +5, Voluntad +1'],
            ['Armadura natural', '+2'],
        ]);
        expect(datos().map(([dt]) => dt)).toEqual(['Tipo', 'Tamaño']);
        expect(titulos()).toEqual(['Combate', 'En resumen']);
        expect(texto()).not.toContain('null');
        expect(texto()).not.toContain('undefined');
    });

    it('sin presa enseña «—» y el bonificador de los DG negativo con su signo', () => {
        component.monstruo = crearMonstruoMock({
            Dados_golpe: { Cantidad: '1', Tipo_dado: { Id: 1, Nombre: 'd8' }, Suma: -1 },
            Ataque: { Ataque_base: 3, Presa: null, Ataques: 'Toque incorpóreo', Ataque_completo: '' },
        });
        fixture.detectChanges();

        expect(franja()).toContain(['Dados de golpe', '1d8-1']);
        expect(combate()).toContain(['Ataque base / presa', '+3 / —']);
    });

    it('enlaza el tipo, las dotes, las aptitudes, las sortílegas y los subtipos con su detalle', () => {
        const tipoSpy = spyOn(component.tipoCriaturaDetallesId, 'emit');
        const doteSpy = spyOn(component.doteDetalles, 'emit');
        const racialSpy = spyOn(component.racialDetalles, 'emit');
        const conjuroSpy = spyOn(component.conjuroDetallesId, 'emit');
        const subtipoSpy = spyOn(component.subtipoDetalles, 'emit');
        const dote = { Dote: { Id: 9, Nombre: 'Alerta' }, Contexto: { Extra: 'No aplica' } } as any;
        const racial = { Id: 5, Nombre: 'Olfato' } as any;
        component.monstruo = crearMonstruoMock({
            Dotes: [dote],
            Raciales: [racial],
            Ataques_especiales: [{ Id: 6, Nombre: 'Derribo' } as any],
            Sortilegas: [{ Conjuro: { Id: 11, Nombre: 'Luz' } as any, Nivel_lanzador: 3, Usos_diarios: '3/día' }],
            Habilidades: [
                { Habilidad: 'Avistar', Extra: '', Rangos: 4 } as any,
                { Habilidad: 'Saltar', Extra: '', Rangos: 0 } as any,
                { Habilidad: 'Esconderse', Extra: '', Rangos: -4 } as any,
            ],
            Subtipos: [{ Id: 3, Nombre: 'Frío', Descripcion: '' }],
        });
        fixture.detectChanges();

        expect(titulos()).toEqual([
            'Combate', 'Descripción', 'Habilidades', 'Dotes', 'Aptitudes raciales', 'Ataques especiales',
            'Aptitudes sortílegas', 'En resumen', 'Subtipos',
        ]);
        // El valor del manual (el total), con su signo (N5): no son rangos.
        expect(component.habilidades).toEqual([{ nombre: 'Avistar', valor: '+4', nota: '' }, { nombre: 'Esconderse', valor: '-4', nota: '' }]);
        expect(texto()).toContain('Avistar');
        expect(texto()).not.toContain('Saltar');
        expect(texto()).toContain('NL 3 · 3/día');

        enlace('Bestia').click();
        enlace('Alerta').click();
        enlace('Olfato').click();
        enlace('Luz').click();
        enlace('Frío').click();

        expect(tipoSpy).toHaveBeenCalledWith(2);
        expect(doteSpy).toHaveBeenCalledWith(dote);
        expect(racialSpy).toHaveBeenCalledWith(racial);
        expect(conjuroSpy).toHaveBeenCalledWith(11);
        expect(subtipoSpy).toHaveBeenCalledWith({ Id: 3, Nombre: 'Frío' });
    });

    it('enseña los requisitos de compañero animal siempre a la vista, con la clase enlazada', () => {
        const claseSpy = spyOn(component.claseDetallesId, 'emit');
        component.monstruo = crearMonstruoMock({
            Alineamientos_requeridos: { Familiar: [], Companero: [{ Id: 1, Nombre: 'Neutral' }] },
            Niveles_clase: [{
                Clase: { Id: 5, Nombre: 'Druida' },
                Nivel: 4,
                Plantilla: null,
                Preferencia_legal: null,
                Preferencia_moral: null,
                Dote: { Id: 53, Nombre: 'Compañero elevado' },
            }, {
                // La preferencia de ley sin preferencia no sale; la de moral, sí.
                Clase: { Id: 7, Nombre: 'Paladín' },
                Nivel: 5,
                Plantilla: null,
                Preferencia_legal: { Id: 10, Nombre: 'Ninguna preferencia' },
                Preferencia_moral: { Id: 4, Nombre: 'Siempre Bueno' },
                Dote: null,
            }] as any,
        });
        fixture.detectChanges();

        expect(titulos()).toContain('Requisitos como compañero animal');
        expect(titulos()).not.toContain('Requisitos como familiar');
        const lateral = Array.from(elemento().querySelectorAll('.ficha-lateral-tarjeta'))
            .find((l) => limpio(l.querySelector('.ficha-titulo')) === 'Requisitos como compañero animal')!;
        expect(Array.from(lateral.querySelectorAll('.ficha-subtitulo')).map((t) => limpio(t)))
            .toEqual(['Alineamiento requerido', 'Niveles de clase requeridos']);
        expect(Array.from(lateral.querySelectorAll('.ficha-lista__item')).map((i) => limpio(i)))
            .toEqual(['Neutral', 'Druida 4 · Compañero elevado', 'Paladín 5 · Siempre bueno']);
        lateral.querySelector<HTMLButtonElement>('button.ficha-enlace')!.click();
        expect(claseSpy).toHaveBeenCalledWith(5);
    });

    it('dice la aptitud que abre cada fila y su ajuste (R8, tanda 1b: los excavadores del explorador gnomo)', () => {
        component.monstruo = crearMonstruoMock({
            Niveles_clase: [
                { Clase: { Id: 5, Nombre: 'Druida' }, Nivel: 1, Ajuste: 0, Plantilla: null, Preferencia_legal: null, Preferencia_moral: null, Dote: null, Mascota: 'companero', Especial: null },
                {
                    Clase: { Id: 5, Nombre: 'Druida' }, Nivel: 1, Ajuste: 3, Plantilla: null, Preferencia_legal: null, Preferencia_moral: null, Dote: null,
                    Mascota: 'companero', Especial: { Id: 903, Nombre: 'Compañero animal excavador' },
                },
                { Clase: { Id: 5, Nombre: 'Druida' }, Nivel: 4, Ajuste: -3, Plantilla: null, Preferencia_legal: null, Preferencia_moral: null, Dote: null, Mascota: 'companero', Especial: null },
            ] as any,
        });
        fixture.detectChanges();

        const lateral = Array.from(elemento().querySelectorAll('.ficha-lateral-tarjeta'))
            .find((l) => limpio(l.querySelector('.ficha-titulo')) === 'Requisitos como compañero animal')!;
        expect(Array.from(lateral.querySelectorAll('.ficha-lista__item')).map((i) => limpio(i)))
            .toEqual(['Druida 1', 'Druida 1 · ajuste +3 · solo con «Compañero animal excavador»', 'Druida 4 · ajuste −3']);
    });

    it('en el detalle de un familiar enseña sus datos propios y no los requisitos ni «Puede ser…»', () => {
        component.monstruo = {
            ...crearMonstruoMock({ Familiar: true }),
            Id_familiar: 7,
            Vida: 12,
            Monstruo_origen: { Id: 1, Nombre: 'Lobo' },
            Plantilla: null,
            Alineamientos_requeridos: { Familiar: [{ Id: 1, Nombre: 'Neutral' }], Companero: [] },
        } as any;
        fixture.detectChanges();

        expect(limpio(elemento().querySelector('.ficha-cabecera__tipo'))).toBe('Familiar · Bestia · Mediano');
        expect(Array.from(elemento().querySelectorAll('.ficha-etiqueta')).map((e) => limpio(e))).toEqual(['Oficial']);
        expect(titulos()).toContain('Datos del familiar o compañero');
        expect(titulos()).not.toContain('Requisitos como familiar');
        expect(datos()).toContain(['Familiar', '#7']);
        expect(datos()).toContain(['Vida', '12']);
        expect(datos()).toContain(['Origen', 'Lobo']);
        expect(datos().map(([dt]) => dt)).not.toContain('Plantilla');
        expect(texto()).not.toContain('null');
    });

    it('enseña el lápiz «Modificar» solo con permiso de monstruos, si alguien lo escucha y en el monstruo (no en su familiar)', () => {
        const botonModificar = () => Array.from(elemento().querySelectorAll('button')).find((boton) => boton.textContent?.includes('Modificar'));
        fixture.detectChanges();
        expect(botonModificar()).toBeUndefined();

        const abiertos: MonstruoDetalle[] = [];
        component.modificar.subscribe((monstruo) => abiertos.push(monstruo));
        fixture.detectChanges();
        expect(botonModificar()).toBeUndefined();
        expect(usuario.can).toHaveBeenCalledWith('monstruos', 'create');

        usuario.can.and.returnValue(true);
        fixture.detectChanges();
        botonModificar()!.click();
        expect(abiertos.map((monstruo) => monstruo.Id)).toEqual([1]);

        component.monstruo = { ...crearMonstruoMock(), Id_familiar: 7 } as MonstruoDetalle;
        fixture.detectChanges();
        expect(botonModificar()).toBeUndefined();
    });

    it('abre detalle de manual con referencia normalizada', () => {
        component.abrirDetalleManual();

        expect(manualNavSpy.abrirDetalleManual).toHaveBeenCalledWith({
            id: 1,
            nombre: 'Manual base',
        });
    });

    it('separa niveles de requisitos entre familiar y compañero', () => {
        component.monstruo = crearMonstruoMock({
            Familiar: true,
            Companero: true,
            Niveles_clase: [
                {
                    Clase: { Id: 5, Nombre: 'Druida' },
                    Nivel: 4,
                    // Sin plantilla, la API la da a null (antes, «No aplica»).
                    Plantilla: null,
                    Preferencia_legal: { Id: 10, Nombre: 'Ninguna preferencia' },
                    Preferencia_moral: { Id: 10, Nombre: 'Ninguna preferencia' },
                    Dote: { Id: 53, Nombre: 'Compañero elevado' },
                    Mascota: 'companero',
                },
                {
                    Clase: { Id: 9, Nombre: 'Mago' },
                    Nivel: 5,
                    Plantilla: { Id: 5, Nombre: 'Mejorado' },
                    Preferencia_legal: { Id: 10, Nombre: 'Ninguna preferencia' },
                    Preferencia_moral: { Id: 10, Nombre: 'Ninguna preferencia' },
                    Dote: { Id: 48, Nombre: 'Familiar mejorado' },
                    Mascota: 'familiar',
                },
            ] as any,
        });

        const nivelesCompanero = component.getNivelesClaseRequeridosCompanero();
        const nivelesFamiliar = component.getNivelesClaseRequeridosFamiliar();

        expect(nivelesCompanero.length).toBe(1);
        expect(nivelesCompanero[0].nombreClase).toBe('Druida');
        expect(nivelesCompanero[0].dote).toBe('Compañero elevado');

        expect(nivelesFamiliar.length).toBe(1);
        expect(nivelesFamiliar[0].nombreClase).toBe('Mago');
        expect(nivelesFamiliar[0].dote).toBe('Familiar mejorado');
    });

    it('separa los niveles por la mascota de cada fila, no por los ids ni los nombres de las clases y las dotes (homebrew)', () => {
        const nivel = (clase: string, idClase: number, plantilla: { Id: number; Nombre: string } | null, mascota: string | null, dote = '') => ({
            Clase: { Id: idClase, Nombre: clase },
            Nivel: 1,
            Plantilla: plantilla,
            Preferencia_legal: { Id: 10, Nombre: 'Ninguna preferencia' },
            Preferencia_moral: { Id: 10, Nombre: 'Ninguna preferencia' },
            Dote: { Id: 0, Nombre: dote || null },
            Mascota: mascota,
        });
        const celestial = { Id: 3, Nombre: 'Celestial' };
        // El búho (fallo de la tanda 1): la fila «Celestial» con Compañero elevado del druida es de compañero, aunque lleve
        // la misma plantilla que la de Familiar celestial del hechicero.
        component.monstruo = crearMonstruoMock({
            Familiar: true,
            Companero: true,
            Niveles_clase: [
                nivel('Druida', 5, celestial, 'companero', 'Compañero elevado'),
                nivel('Hechicero', 8, celestial, 'familiar', 'Familiar celestial'),
                nivel('Invocador de sombras', 901, { Id: 30, Nombre: 'Sombrío' }, 'familiar'),
            ] as any,
        });
        expect(component.getNivelesClaseRequeridosCompanero().map((n) => [n.nombreClase, n.dote])).toEqual([['Druida', 'Compañero elevado']]);
        expect(component.getNivelesClaseRequeridosFamiliar().map((n) => n.nombreClase)).toEqual(['Hechicero', 'Invocador de sombras']);

        // Sin `Mascota` (su clase no da ninguna), por lo que puede ser el monstruo: no se pierde la fila.
        component.monstruo = crearMonstruoMock({
            Familiar: true,
            Companero: false,
            Niveles_clase: [nivel('Invocador de sombras', 901, null, null)] as any,
        });
        expect(component.getNivelesClaseRequeridosFamiliar().length).toBe(1);
        expect(component.getNivelesClaseRequeridosCompanero().length).toBe(0);
    });

    it('las filas de montura van en «Requisitos como montura», con el tamaño del amo (tanda 8k)', () => {
        component.monstruo = crearMonstruoMock({
            Familiar: false,
            Companero: true,
            Niveles_clase: [{ Clase: { Id: 7, Nombre: 'Paladín' }, Nivel: 5, Mascota: 'montura', Tamano_amo: { Id: 5, Nombre: 'Mediano' } }] as any,
        });
        expect(component.requisitosMontura?.niveles.map((n) => [n.nombreClase, n.nivel, n.tamanoAmo])).toEqual([['Paladín', 5, 'Mediano']]);
        expect(component.requisitosCompanero).toBeNull();
    });

    it('muestra ayuda de maniobrabilidad cuando el monstruo vuela', () => {
        component.monstruo = crearMonstruoMock({
            Movimientos: { Correr: 40, Nadar: 0, Volar: 60, Trepar: 0, Excavar: 0 },
            Maniobrabilidad: {
                Id: 3,
                Nombre: 'Buena',
                Velocidad_avance: 'Normal',
                Flotar: 0,
                Volar_atras: 0,
                Contramarcha: 0,
                Giro: '90 grados',
                Rotacion: '180 grados',
                Giro_max: '180 grados',
                Angulo_ascenso: '60 grados',
                Velocidad_ascenso: 'Mitad',
                Angulo_descenso: 'Cualquiera',
                Descenso_ascenso: 1,
            },
        });
        fixture.detectChanges();

        expect(component.mostrarManiobrabilidad()).toBeTrue();
        const velocidad = elemento().querySelectorAll('.ficha-franja__dato')[4];
        expect(limpio(velocidad.querySelector('dt'))).toBe('Velocidad');
        expect(limpio(velocidad.querySelector('.ficha-franja__detalle'))).toBe("volar 60' (buena)");
        elemento().querySelector<HTMLButtonElement>('.ficha-ayuda')!.click();

        const texto = JSON.stringify(component.getManiobrabilidadInfoSecciones());
        expect(component.mostrarInfoManiobrabilidad).toBeTrue();
        expect(texto).toContain('Buena');
        expect(texto).toContain('Giro: 90 grados.');
    });

    describe('El bloque «Avance» (fase 5, tanda 5b; lienzo «Rol: elegir los DG de un monstruo», A1), cargado aparte', () => {
        const conGargola = (inteligencia = 6): MonstruoDetalle => ({
            ...crearMonstruoMock(), Id: 4152, Nombre: 'Gárgola',
            Raza: { Id: ID_RAZA_CON_AVANCE, Nombre: 'Gárgola', Solo_pnj: true },
            Caracteristicas: { ...crearMonstruoMock().Caracteristicas, Inteligencia: inteligencia },
        } as MonstruoDetalle);
        const anfitrion = (): HTMLElement | null => elemento().querySelector('app-avance-monstruo');
        const bloque = (): HTMLElement | null => elemento().querySelector('.monstruo-avance');
        const radio = (dgs: number): HTMLInputElement => elemento().querySelector(`.monstruo-avance input[type="radio"][value="${dgs}"]`)!;
        const botonCrear = (): HTMLButtonElement | undefined => Array.from(elemento().querySelectorAll('button'))
            .find((b) => limpio(b).includes('Crear PNJ con clases')) as HTMLButtonElement | undefined;

        /** Pinta el monstruo y espera la carga del bloque (el `import()`) y la de su raza. */
        async function pintar(monstruo: MonstruoDetalle): Promise<void> {
            component.monstruo = monstruo;
            fixture.detectChanges();
            await component.cargaAvance;
            fixture.detectChanges();
            const avance = fixture.debugElement.query(By.directive(AvanceMonstruoComponent))?.componentInstance as AvanceMonstruoComponent | undefined;
            await avance?.carga;
            fixture.detectChanges();
        }

        async function abrir(monstruo: MonstruoDetalle = conGargola(), crea = false): Promise<jasmine.Spy> {
            razaSvc.getRaza.and.callFake(async () => of(normalizeRazaApi(razaConAvanceDetalleApi())));
            const emitido = jasmine.createSpy('crearPnj');
            if (crea) {
                usuario.IsLoggedIn = true;
                usuario.can.and.callFake((recurso: string, accion: string) => recurso === 'personajes' && accion === 'create');
                campanas = [{ CampaignRole: 'master' }];
                component.crearPnj.subscribe(emitido);
            }
            await pintar(monstruo);
            await fixture.whenStable();
            fixture.detectChanges();
            return emitido;
        }

        async function elegir(dgs: number): Promise<void> {
            radio(dgs).click();
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();
        }

        it('sale entre las casillas y el cuerpo, con su raza de la caché', async () => {
            await abrir();
            expect(razaSvc.getRaza).toHaveBeenCalledWith(ID_RAZA_CON_AVANCE);
            expect(anfitrion()!.previousElementSibling?.tagName.toLowerCase()).toBe('app-ficha-casillas');
            expect(anfitrion()!.nextElementSibling?.tagName.toLowerCase()).toBe('app-ficha-cuerpo');
            expect(limpio(bloque()!.querySelector('legend'))).toBe('Avance');
            expect(radio(4).checked).toBeTrue();
        });

        it('«Crear PNJ con clases (12 DG)» lleva los DG; de vuelta a los del manual o con otro monstruo, como siempre', async () => {
            razaSvc.getRazaAvanzada.and.resolveTo(normalizeRazaApi(razaAvanzadaDetalleApi(12)));
            const monstruo = conGargola();
            const emitido = await abrir(monstruo, true);
            expect(limpio(botonCrear())).toBe('person_add Crear PNJ con clases');

            await elegir(12);
            expect(limpio(botonCrear())).toBe('person_add Crear PNJ con clases (12 DG)');
            botonCrear()!.click();
            expect(emitido).toHaveBeenCalledWith({ monstruo, dgs: 12 });

            await elegir(4);
            expect(limpio(botonCrear())).toBe('person_add Crear PNJ con clases');
            botonCrear()!.click();
            expect(emitido).toHaveBeenCalledWith({ monstruo, dgs: null });

            await elegir(12);
            await pintar({ ...monstruo } as MonstruoDetalle);
            expect(limpio(botonCrear())).toBe('person_add Crear PNJ con clases');
            expect(radio(4).checked).toBeTrue();
        });

        it('en solo lectura (no dirige ninguna campaña, o no puede tomar clases), el bloque igual y sin botón', async () => {
            await abrir(conGargola(2));
            expect(bloque()).not.toBeNull();
            expect(botonCrear()).toBeUndefined();
        });

        it('no sale si su raza no avanza, si no tiene raza o en el detalle de un familiar o un compañero', async () => {
            razaSvc.getRaza.and.callFake(async () => of(normalizeRazaApi(razaConAvanceApi({ Avance_dg: null }))));
            await pintar(conGargola());
            expect(bloque()).toBeNull();

            razaSvc.getRaza.calls.reset();
            await pintar(crearMonstruoMock());
            expect(anfitrion()).toBeNull();
            expect(razaSvc.getRaza).not.toHaveBeenCalled();

            await pintar({ ...conGargola(), Id_familiar: 3 } as any);
            expect(anfitrion()).toBeNull();
            expect(razaSvc.getRaza).not.toHaveBeenCalled();
        });
    });
});
