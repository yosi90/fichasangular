import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CuadernoComoEsta } from 'src/app/services/cuaderno-como-esta';
import { SesionesService } from 'src/app/services/sesiones.service';
import { AppToastService } from 'src/app/services/app-toast.service';
import { CatalogoTiendaService } from 'src/app/services/catalogo-tienda.service';
import { MotorDesdeFichaService } from 'src/app/services/motor-desde-ficha.service';
import { RazaService } from 'src/app/services/raza.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { leerComoEsta } from 'src/app/services/utils/como-esta';
import { ESPERA_AL_ESCRIBIR_MS } from 'src/app/services/utils/teclado';
import { crearComoEstaApi, MAGA_API, PALADIN_API, SesionesDeMentira } from 'src/testing/como-esta';
import { FranjaComoEstaComponent } from './franja-como-esta.component';
import { GastarConjurosComponent } from './gastar-conjuros.component';
import { GastarEquipoComponent } from './gastar-equipo.component';
import { GastarUsosComponent } from './gastar-usos.component';

const conjuro = (Nombre: string, Nivel: number, con: object = {}) => ({ Nombre, Nivel_clase: [{ Clase: 'Mago', Nivel }], ...con });
const SANTUARIO = { Nombre: 'Santuario', Nivel_clase: [], Nivel_dominio: [{ Dominio: 'Protección', Nivel: 1 }] };
const PJ = { Id: 1, Nombre: 'Ilvara', Dominios: [{ Nombre: 'Protección' }], Plantillas: [], Conjuros: [conjuro('Escudo', 1), conjuro('Dormir', 1), conjuro('Proyectil mágico', 1), conjuro('Bola de fuego', 3)] };

describe('cómo está, en la ficha', () => {
    let sesiones: SesionesDeMentira;
    let cuaderno: CuadernoComoEsta;
    let fixture: ComponentFixture<unknown>;
    /** La lista de las clases que preparan de toda ella. */
    let listas: Map<string, { Nombre: string; Nivel: number; }[]> | Error;
    beforeEach(() => listas = new Map());
    const elemento = (): HTMLElement => fixture.nativeElement;
    const textos = (selector: string): string[] => Array.from(elemento().querySelectorAll(selector)).map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim());
    const boton = (nombre: string): HTMLButtonElement => Array.from(elemento().querySelectorAll<HTMLButtonElement>('button'))
        .find((b) => (b.getAttribute('aria-label') ?? b.textContent ?? '').replace(/\s+/g, ' ').trim() === nombre)!;
    const asentar = async (): Promise<void> => {
        // Dos vueltas: la primera pinta lo que se abre, y la segunda, lo que eso carga.
        for (let vuelta = 0; vuelta < 2; vuelta++) {
            await new Promise((r) => setTimeout(r, 5));
            await fixture.whenStable();
            fixture.detectChanges();
        }
    };
    const pulsar = async (nombre: string): Promise<void> => {
        boton(nombre).click();
        await asentar();
    };
    const escribir = async (selector: string, valor: string): Promise<void> => {
        const campo = elemento().querySelector<HTMLInputElement>(selector)!;
        campo.value = valor;
        campo.dispatchEvent(new Event('input'));
        await asentar();
    };
    const crear = (pieza: Type<unknown>, api: Record<string, unknown>, con: Record<string, unknown> = {}): void => {
        sesiones = new SesionesDeMentira(api);
        cuaderno = new CuadernoComoEsta(sesiones, 1, leerComoEsta(api)!, { numero: 3 });
        TestBed.configureTestingModule({
            providers: [
                { provide: SesionesService, useValue: sesiones }, { provide: RazaService, useValue: {} }, { provide: AppToastService, useValue: { showSuccess: () => undefined } },
                { provide: SubidaNivelPuertaService, useValue: { subidaHecha: () => undefined } }, { provide: CatalogoTiendaService, useValue: { conjuros: async () => [SANTUARIO] } },
                { provide: MotorDesdeFichaService, useValue: { conjurosDeSuLista: async () => { if (listas instanceof Error) throw listas; return listas; } } },
            ],
        });
        fixture = TestBed.createComponent(pieza);
        elemento().style.width = '1100px';
        fixture.componentRef.setInput('cuaderno', cuaderno);
        fixture.componentRef.setInput('puede', true);
        Object.entries(con).forEach(([clave, valor]) => fixture.componentRef.setInput(clave, valor));
        fixture.detectChanges();
    };

    describe('la franja', () => {
        it('apunta el daño con su cuenta, y lo último se deshace', async () => {
            crear(FranjaComoEstaComponent, crearComoEstaApi({ pg: 12, noLetal: 3 }));
            expect(elemento().textContent).toContain('No letal 3');
            await pulsar('Daño');
            await escribir('.como-cifra input', '8');
            expect(textos('.apuntar__queda')[0]).toContain('12 → 4');
            await pulsar('Apuntar');
            expect(elemento().querySelector('app-apuntar-puntos')).toBeNull();
            expect(textos('.como-puntos__cifra')[0]).toContain('4/ 61');
            await pulsar('Deshacer');
            expect(textos('.como-puntos__cifra')[0]).toContain('12/ 61');
        });

        it('si alguien ha cambiado sus puntos, se queda lo escrito y la cuenta se rehace', async () => {
            crear(FranjaComoEstaComponent, crearComoEstaApi({ pg: 12 }));
            await cuaderno.apuntar(() => ({ otros: [] }));
            await pulsar('Daño');
            await escribir('.como-cifra input', '8');
            sesiones.otro({ pg: 15 });
            await pulsar('Apuntar');
            expect(elemento().querySelector('[role="alert"]')!.textContent).toContain('ahora tiene 15');
            expect(textos('.apuntar__queda')[0]).toContain('15 → 7');
        });

        it('añade un estado del catálogo con lo que dura, sin perder los que tiene', async () => {
            crear(FranjaComoEstaComponent, crearComoEstaApi({ estados: [{ estado: 'fatigado', nombre: 'Fatigado', quedanSegundos: null }] }));
            await pulsar('Añadir un estado');
            expect(boton('Grogui')).toBeUndefined();
            expect(boton('Ver los 15')).toBeDefined();
            await pulsar('Estremecido');
            await pulsar('Apuntar');
            expect(cuaderno.como.estados.map((e) => e.estado)).toEqual(['fatigado', 'estremecido']);
        });

        it('un estado se quita al pulsarlo', async () => {
            crear(FranjaComoEstaComponent, crearComoEstaApi({ caracteristicasDanadas: { fuerza: 2 }, otros: [{ nombre: 'Le debe un favor', quedanSegundos: null }] }));
            await pulsar('Quitar o cambiar: Fuerza −2');
            await pulsar('Quitar');
            expect(cuaderno.como.caracteristicasDanadas).toEqual({});
            await pulsar('Quitar o cambiar: Le debe un favor');
            await pulsar('Quitar');
            expect(cuaderno.como.otros).toEqual([]);
        });

        it('quien se desangra se estabiliza; muerto, ni daño ni estados', async () => {
            crear(FranjaComoEstaComponent, crearComoEstaApi({ pg: -4, situacion: 'moribundo' }));
            expect(textos('.como-puntos__cifra')[0]).toContain('−4/ 61Moribundo');
            await pulsar('Estabilizar');
            expect(sesiones.apuntados[0]).toEqual(jasmine.objectContaining({ comoEsta: { estable: true } }));
            TestBed.resetTestingModule();
            crear(FranjaComoEstaComponent, crearComoEstaApi({ pg: -10, situacion: 'muerto' }));
            expect(boton('Daño')).toBeUndefined();
            expect(boton('Añadir un estado')).toBeUndefined();
        });

        it('sin poder apuntar, se ve y no se toca; con una API anterior, sin daño ni cura', () => {
            crear(FranjaComoEstaComponent, MAGA_API, { puede: false });
            expect(boton('Daño')).toBeUndefined();
            expect(textos('.como-chip')[0]).toBe('Piel pétrea 1 h 20 min');
            TestBed.resetTestingModule();
            crear(FranjaComoEstaComponent, crearComoEstaApi({ usos: undefined, conjurosAlDia: undefined }));
            expect(boton('Daño')).toBeUndefined();
            expect(boton('Añadir un estado')).toBeDefined();
        });

        it('lo gastado lleva a donde se ve', async () => {
            const alIr = jasmine.createSpy('alIr');
            crear(FranjaComoEstaComponent, MAGA_API, { alIr });
            await pulsar('4 conjuros');
            expect(alIr).toHaveBeenCalledWith('magia');
        });

        it('en lo estrecho, se apunta en una ventana', async () => {
            crear(FranjaComoEstaComponent, crearComoEstaApi());
            elemento().style.width = '360px';
            await pulsar('Daño');
            expect(elemento().querySelector('dialog app-apuntar-puntos')).not.toBeNull();
            await pulsar('Cancelar');
            expect(elemento().querySelector('dialog')).toBeNull();
        });
    });

    describe('descansar', () => {
        const lineas = () => textos('app-descansar .como-linea');

        it('dice antes lo que recupera, lo que se acaba y lo que no se cura, y lo apunta', async () => {
            crear(FranjaComoEstaComponent, MAGA_API, { pj: PJ });
            sesiones.recupera = { pg: 13, conjuros: MAGA_API['conjurosGastados'], caracteristicas: { constitucion: 1 }, seAcaba: ['Piel pétrea'], estados: [{ estado: 'exhausto', nombre: 'Exhausto', queda: 'fatigado' }] };
            sesiones.luego = {
                caracteristicasDanadas: { constitucion: 1 }, encima: [{ id: 'e2', conjuro: 'Armadura de mago', quedanSegundos: 3600 }],
                estados: [{ estado: 'fatigado', nombre: 'Fatigado', quedanSegundos: null }],
            };
            await pulsar('Descansar');
            expect(lineas()).toEqual([
                'Puntos de golpe33 → 46', 'Conjuros4', 'Constitución dañada2 → 1', 'ExhaustoQueda fatigado', 'Piel pétreaSe acaba', 'Armadura de magoLe queda 1 h', 'Nivel negativo1',
            ]);
            elemento().querySelector<HTMLButtonElement>('app-descansar .como-boton--principal')!.click();
            await asentar();
            expect(sesiones.apuntados[0]).toEqual(jasmine.objectContaining({ tipo: 'descanso', noches: 1, diaEntero: false, cuidados: false }));
            expect(elemento().querySelector('app-descansar')).toBeNull();
        });

        it('al cambiarlo, lo vuelve a preguntar; si no puede, lo dice y no deja', async () => {
            crear(FranjaComoEstaComponent, MAGA_API, { pj: PJ });
            await pulsar('Descansar');
            sesiones.noDescansa = new ProfileApiError('Se está desangrando.', 'no_puede_descansar', 409);
            await pulsar('Horas');
            await new Promise((r) => setTimeout(r, ESPERA_AL_ESCRIBIR_MS + 50));
            await asentar();
            expect(sesiones.consultas.at(-1)).toEqual({ horas: 8 });
            expect(elemento().querySelector('app-descansar [role=alert]')?.textContent).toContain('Se está desangrando.');
            expect(elemento().querySelector<HTMLButtonElement>('app-descansar .como-boton--principal')!.disabled).toBeTrue();
        });

        it('con una API que no lo dice antes, descansa sin la vista previa', async () => {
            crear(FranjaComoEstaComponent, { ...MAGA_API, usos: undefined, conjurosAlDia: undefined }, { pj: PJ });
            await pulsar('Descansar');
            expect(sesiones.consultas.length).toBe(0);
            expect(elemento().querySelector<HTMLButtonElement>('app-descansar .como-boton--principal')!.disabled).toBeFalse();
        });

        it('se levanta con otros conjuros', async () => {
            crear(FranjaComoEstaComponent, MAGA_API, { pj: PJ });
            await pulsar('Descansar');
            await pulsar('Cambiarlos');
            await pulsar('Menos: Proyectil mágico');
            await pulsar('Más: Dormir');
            await pulsar('Hecho');
            elemento().querySelector<HTMLButtonElement>('app-descansar .como-boton--principal')!.click();
            await asentar();
            const conjuros = (sesiones.apuntados[0] as any).conjuros;
            expect(conjuros['1']).toEqual(['Proyectil mágico', 'Proyectil mágico', 'Escudo', 'Dormir']);
            expect(conjuros['3']).toEqual(MAGA_API['conjuros'][3]);
        });
    });

    it('volver a la vida: con los puntos del conjuro o con otros, en su sesión', async () => {
        crear(FranjaComoEstaComponent, crearComoEstaApi({ pg: -10, situacion: 'muerto' }), { pj: PJ });
        await pulsar('Volver a la vida');
        const elige = elemento().querySelector<HTMLSelectElement>('select[name=conjuro]')!;
        elige.selectedIndex = 1;
        elige.dispatchEvent(new Event('change'));
        await asentar();
        expect(textos('.vuelta__pg')[0]).toContain('1 por dado de golpe');
        elemento().querySelectorAll<HTMLInputElement>('.vuelta__pg input[type=radio]')[1].click();
        await asentar();
        const enviar = () => elemento().querySelector<HTMLButtonElement>('.vuelta button[type=submit]')!;
        expect(enviar().disabled).toBeTrue();
        await escribir('.vuelta__cifra', '20');
        await escribir('.vuelta__como input', 'El templo de Pelor');
        enviar().click();
        await asentar();
        expect(sesiones.vueltas).toEqual([{ conjuro: 'Revivir a los muertos', version: 'v1', concepto: 'El templo de Pelor', comoEsta: { pg: 20 } }]);
        expect(elemento().querySelector('app-volver-a-la-vida')).toBeNull();
    });

    it('elige los de hoy sin pasar de los que le caben, con el de dominio', async () => {
        crear(GastarConjurosComponent, { ...MAGA_API, conjuros: null, conjurosGastados: [], conjurosAlDia: [{ clase: 'Mago', prepara: true, arcanos: true, niveles: [{ nivel: 1, alDia: 2, gastados: 0, dominio: { alDia: 1, gastados: 0 } }] }] }, { pj: PJ });
        await pulsar('Elegir los de hoy');
        await pulsar('Más: Dormir');
        await pulsar('Más: Dormir');
        expect(textos('.preparar__cabecera output')).toEqual(['2 de 2']);
        expect(boton('Más: Escudo').disabled).toBeTrue();
        const dominio = elemento().querySelector<HTMLSelectElement>('select[name=dominio]')!;
        dominio.value = 'Santuario';
        dominio.dispatchEvent(new Event('change'));
        await pulsar('Hecho');
        expect((sesiones.apuntados[0] as any).comoEsta).toEqual({ conjuros: { 1: ['Dormir', 'Dormir'], dominio: { 1: 'Santuario' } } });
        expect(elemento().querySelector('app-preparar-conjuros')).toBeNull();
    });

    it('quien prepara de toda su lista elige de ella, aunque su ficha no la lleve', async () => {
        const CLERIGO = { ...MAGA_API, conjuros: null, conjurosGastados: [], conjurosAlDia: [{ clase: 'Clérigo', prepara: true, arcanos: false, niveles: [{ nivel: 1, alDia: 2, gastados: 0 }, { nivel: 2, alDia: 1, gastados: 0 }] }] };
        listas = new Map([['Clérigo', [{ Nombre: 'Bendecir', Nivel: 1 }, { Nombre: 'Ayuda', Nivel: 2 }]]]);
        crear(GastarConjurosComponent, CLERIGO, { pj: { ...PJ, Conjuros: [] } });
        await pulsar('Elegir los de hoy');
        expect(textos('.preparar__conjuro > span')).toEqual(['Bendecir']);
        await pulsar('Más: Bendecir');
        await pulsar('Nivel 2');
        expect(textos('.preparar__conjuro > span')).toEqual(['Ayuda']);
        TestBed.resetTestingModule();
        listas = new Error('No se han podido cargar los conjuros.');
        crear(GastarConjurosComponent, CLERIGO, { pj: { ...PJ, Conjuros: [] } });
        await pulsar('Elegir los de hoy');
        expect(textos('[role="alert"]')).toEqual(['No se han podido cargar los conjuros.']);
    });

    it('a un muerto no se le gasta nada', () => {
        const muerto = { pg: -10, situacion: 'muerto' };
        const casos: [Type<unknown>, Record<string, unknown>, Record<string, unknown>][] = [
            [GastarUsosComponent, { ...PALADIN_API, ...muerto }, {}],
            [GastarConjurosComponent, { ...MAGA_API, ...muerto }, { pj: PJ }],
            [GastarEquipoComponent, crearComoEstaApi(muerto), { equipo: [{ id: 1, nombre: 'Varita', cantidad: 1, tipo: 'objeto', consumo: { como: 'cargas', cargas: 11 }, encargo: null }] }],
        ];
        for (const [pieza, api, con] of casos) {
            TestBed.resetTestingModule();
            crear(pieza, api, con);
            expect(elemento().textContent).not.toMatch(/Gastar|Cambiar los preparados/);
            expect(elemento().querySelectorAll('.conjuro:not(:disabled)').length).toBe(0);
        }
    });

    it('un conjuro preparado se gasta al pulsarlo, y otra vez lo recupera', async () => {
        crear(GastarConjurosComponent, MAGA_API);
        const deNivel1 = (): boolean[] => Array.from(elemento().querySelectorAll('[aria-label="Nivel 1"] .conjuro')).map((b) => b.getAttribute('aria-pressed') === 'true');
        expect(deNivel1()).toEqual([true, true, false, false]);
        await pulsar('Escudo');
        expect(deNivel1()).toEqual([true, true, false, true]);
        await pulsar('Escudo');
        expect(deNivel1()).toEqual([true, true, false, false]);
    });

    it('sin saber lo que lleva preparado, lo dice', () => {
        crear(GastarConjurosComponent, { ...MAGA_API, conjuros: null, conjurosGastados: [] });
        expect(elemento().textContent).toContain('No se sabe qué lleva preparado.');
    });

    it('los espacios y los puntos de poder', async () => {
        crear(GastarConjurosComponent, crearComoEstaApi({
            conjurosAlDia: [{ clase: 'Hechicero', prepara: false, arcanos: true, niveles: [{ nivel: 1, alDia: 7, gastados: 7 }, { nivel: 2, alDia: 5, gastados: 0 }] }],
            usos: [{ nombre: 'Puntos de poder', de: null, alDia: 20, porSemana: false, gastados: 7, quedan: 13 }],
            usosGastados: [{ nombre: 'Puntos de poder', de: null, gastados: 7, alDia: 20 }],
        }));
        expect(boton('Gastar: Nivel 1').disabled).toBeTrue();
        await pulsar('Gastar: Nivel 2');
        expect(cuaderno.como.conjurosGastados).toEqual([{ clase: 'Hechicero', prepara: false, niveles: { 2: 1 } }]);
        await escribir('.uso__cuantos input', '14');
        expect(boton('Gastar: Puntos de poder').disabled).toBeTrue();
        await escribir('.uso__cuantos input', '3');
        await pulsar('Gastar: Puntos de poder');
        expect(cuaderno.como.usosGastados[0].gastados).toBe(10);
    });

    it('lo que gasta cada día, con los topes', async () => {
        crear(GastarUsosComponent, PALADIN_API);
        expect(elemento().textContent).toContain('Cada semana');
        expect(boton('Recuperar uno: Quitar enfermedad').disabled).toBeTrue();
        await pulsar('Recuperar uno: Castigar al mal');
        expect(cuaderno.como.usosGastados.map((u) => u.nombre)).toEqual(['Imponer las manos']);
    });

    it('lo que falla se dice donde se ha tocado', async () => {
        crear(GastarUsosComponent, PALADIN_API);
        sesiones.fallos = [new Error('sin red'), new Error('sin red')];
        await cuaderno.apuntar(() => ({ estable: true }));
        await asentar();
        expect(cuaderno.error).not.toBe('');
        expect(elemento().querySelector('[role="alert"]')).toBeNull();
        await pulsar('Gastar: Castigar al mal');
        expect(elemento().querySelector('[role="alert"]')).not.toBeNull();
        await pulsar('Reintentar');
        expect(elemento().querySelector('[role="alert"]')).toBeNull();
    });

    it('el equipo que se gasta: con su conjuro; la que ya no tiene sale a 0', async () => {
        const equipo = [
            { id: 1, nombre: 'Varita', cantidad: 1, tipo: 'objeto', conjuro: { id: 60, nombre: 'Proyectil mágico' }, consumo: { como: 'cargas', cargas: 11, condicion: null }, encargo: null },
            { id: 2, nombre: 'Tomo', cantidad: 1, tipo: 'objeto', consumo: { como: 'efecto', cargas: null, condicion: null }, encargo: null },
            { id: 3, nombre: 'Espada', cantidad: 1, tipo: 'arma', consumo: null, encargo: null },
        ];
        crear(GastarEquipoComponent, crearComoEstaApi(), { equipo });
        expect(textos('.equipo__nombre')).toEqual(['Varita (Proyectil mágico)']);
        expect(textos('.equipo__queda')).toEqual(['11 cargas']);
        sesiones.respuesta = { noGastados: [{ idPersonajeEquipo: 1, nombre: 'Varita', cantidad: 1, motivo: 'ya_no_esta' }] };
        await pulsar('Gastar: Varita (Proyectil mágico)');
        expect(sesiones.apuntados[0]).toEqual(jasmine.objectContaining({ comoEsta: { objetos: [{ idPersonajeEquipo: 1, nombre: 'Varita (Proyectil mágico)', cantidad: 1 }] } }));
        fixture.componentRef.setInput('equipo', []);
        fixture.detectChanges();
        expect(textos('.equipo__nombre')).toEqual(['Varita Ya no le queda ninguna']);
        expect(boton('Usar: Varita').disabled).toBeTrue();
    });
});
