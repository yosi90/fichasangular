import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CuadernoComoEsta } from 'src/app/services/cuaderno-como-esta';
import { SesionesService } from 'src/app/services/sesiones.service';
import { leerComoEsta } from 'src/app/services/utils/como-esta';
import { crearComoEstaApi, MAGA_API, PALADIN_API, SesionesDeMentira } from 'src/testing/como-esta';
import { FranjaComoEstaComponent } from './franja-como-esta.component';
import { GastarConjurosComponent } from './gastar-conjuros.component';
import { GastarEquipoComponent } from './gastar-equipo.component';
import { GastarUsosComponent } from './gastar-usos.component';

describe('cómo está, en la ficha', () => {
    let sesiones: SesionesDeMentira;
    let cuaderno: CuadernoComoEsta;
    let fixture: ComponentFixture<unknown>;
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
        TestBed.configureTestingModule({ providers: [{ provide: SesionesService, useValue: sesiones }] });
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
            await escribir('.apuntar__cifra input', '8');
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
            await escribir('.apuntar__cifra input', '8');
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

    it('el equipo que se gasta: la que ya no tiene sale a 0', async () => {
        const equipo = [
            { id: 1, nombre: 'Varita', cantidad: 1, tipo: 'objeto', consumo: { como: 'cargas', cargas: 11, condicion: null }, encargo: null },
            { id: 2, nombre: 'Tomo', cantidad: 1, tipo: 'objeto', consumo: { como: 'efecto', cargas: null, condicion: null }, encargo: null },
            { id: 3, nombre: 'Espada', cantidad: 1, tipo: 'arma', consumo: null, encargo: null },
        ];
        crear(GastarEquipoComponent, crearComoEstaApi(), { equipo });
        expect(textos('.equipo__nombre')).toEqual(['Varita']);
        expect(textos('.equipo__queda')).toEqual(['11 cargas']);
        sesiones.respuesta = { noGastados: [{ idPersonajeEquipo: 1, nombre: 'Varita', cantidad: 1, motivo: 'ya_no_esta' }] };
        await pulsar('Gastar: Varita');
        expect(sesiones.apuntados[0]).toEqual(jasmine.objectContaining({ comoEsta: { objetos: [{ idPersonajeEquipo: 1, nombre: 'Varita', cantidad: 1 }] } }));
        fixture.componentRef.setInput('equipo', []);
        fixture.detectChanges();
        expect(textos('.equipo__nombre')).toEqual(['Varita Ya no le queda ninguna']);
        expect(boton('Usar: Varita').disabled).toBeTrue();
    });
});
