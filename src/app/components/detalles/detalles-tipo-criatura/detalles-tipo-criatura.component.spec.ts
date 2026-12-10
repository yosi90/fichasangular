import { NO_ERRORS_SCHEMA } from '@angular/core';
import { UserService } from 'src/app/services/user.service';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FICHA_DETALLE_COMPONENTES } from 'src/app/components/detalles/ficha';
import { TextoManualComponent } from 'src/app/components/shared/texto-manual/texto-manual.component';
import { TipoCriatura } from 'src/app/interfaces/tipo_criatura';
import { ManualDetalleNavigationService } from 'src/app/services/manual-detalle-navigation.service';
import { DetallesTipoCriaturaComponent } from './detalles-tipo-criatura.component';
import { normalizarPgPorTamano } from 'src/app/services/tipo-criatura.service';
import { lectorFicha, limpio } from 'src/testing/ficha-detalle';

const progresion = (Id: number, Nombre: string, veinte: string) => ({ Id, Nombre, Valores: [...Array(19).fill('+0'), veinte] });

function crearTipo(partial: Partial<TipoCriatura> = {}): TipoCriatura {
    return {
        Id: 5,
        Nombre: 'Muerto viviente',
        Descripcion: 'Criaturas que no están vivas.',
        Manual: 'Manual de monstruos, página: 317',
        Id_tipo_dado: 4,
        Tipo_dado: 12,
        Id_ataque: 2,
        Id_fortaleza: 2,
        Id_reflejos: 2,
        Id_voluntad: 1,
        Progresion_ataque: progresion(2, 'Medio', '+15/+10/+5'),
        Progresion_fortaleza: progresion(2, 'Mala', '+6'),
        Progresion_reflejos: progresion(2, 'Mala', '+6'),
        Progresion_voluntad: progresion(1, 'Buena', '+12'),
        Id_puntos_habilidad: 2,
        Come: false,
        Respira: false,
        Duerme: false,
        Recibe_criticos: false,
        Puede_ser_flanqueado: true,
        Pierde_constitucion: true,
        Limite_inteligencia: -1,
        Tesoro: '',
        Id_alineamiento: 0,
        Rasgos: [],
        Oficial: true,
        ...partial,
    };
}

describe('DetallesTipoCriaturaComponent', () => {
    let component: DetallesTipoCriaturaComponent;
    let fixture: ComponentFixture<DetallesTipoCriaturaComponent>;
    let manualNav: { abrirDetalleManual: jasmine.Spy };
    const elemento = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const { texto, titulos, datos, valor } = lectorFicha(elemento);

    beforeEach(async () => {
        manualNav = { abrirDetalleManual: jasmine.createSpy('abrirDetalleManual') };
        await TestBed.configureTestingModule({
            declarations: [DetallesTipoCriaturaComponent, TextoManualComponent, ...FICHA_DETALLE_COMPONENTES],
            providers: [{ provide: ManualDetalleNavigationService, useValue: manualNav }, { provide: UserService, useValue: { can: (recurso: string) => recurso === 'tipos_criatura' } }],
            schemas: [NO_ERRORS_SCHEMA],
        }).compileComponents();

        fixture = TestBed.createComponent(DetallesTipoCriaturaComponent);
        component = fixture.componentInstance;
    });

    it('los puntos de habilidad por DG salen del tipo de la API (Puntos_habilidad)', () => {
        component.tipo = { ...crearTipo(), Id_puntos_habilidad: 4, Puntos_habilidad: 8 };
        fixture.detectChanges();
        expect(datos(elemento().querySelector('.ficha-datos-contenedor--tarjeta'))).toContain(['Puntos de habilidad por DG', '8 + mod. de Int']);
    });

    it('el nombre de cada progresión es el de la API, no el de su id', () => {
        component.tipo = crearTipo({ Id_ataque: 1, Progresion_ataque: progresion(1, 'Propia', '+7') });
        fixture.detectChanges();
        expect(datos(elemento().querySelector('.ficha-datos-contenedor--tarjeta'))).toContain(['Ataque base', 'Propia (+7)']);
    });

    it('pinta la cabecera, las progresiones en los datos clave y la naturaleza en la lateral', () => {
        component.tipo = crearTipo();
        fixture.detectChanges();

        expect(limpio(elemento().querySelector('.ficha-cabecera__tipo'))).toBe('Tipo de criatura');
        expect(limpio(elemento().querySelector('.ficha-cabecera__nombre'))).toBe('Muerto viviente');
        expect(limpio(elemento().querySelector('.ficha-cabecera__manual'))).toContain('Manual de monstruos · pág. 317');
        expect(Array.from(elemento().querySelectorAll('.ficha-etiqueta')).map((e) => limpio(e))).toEqual(['Oficial']);
        expect(datos(elemento().querySelector('.ficha-datos-contenedor--tarjeta'))).toEqual([
            ['Dados de golpe', 'd12'],
            ['Ataque base', 'Medio (+15)'],
            ['Fortaleza', 'Mala (+6)'],
            ['Reflejos', 'Mala (+6)'],
            ['Voluntad', 'Buena (+12)'],
            ['Puntos de habilidad por DG', '4 + mod. de Int'],
        ]);
        expect(titulos()).toEqual(['Descripción', 'Naturaleza']);
        const lateral = elemento().querySelector('.ficha-lateral-tarjeta');
        expect(datos(lateral)).toEqual([
            ['Necesita comer', 'No'],
            ['Necesita respirar', 'No'],
            ['Necesita dormir', 'No'],
            ['Recibe críticos', 'No'],
            ['Puede ser flanqueado', 'Sí'],
            ['Pierde la Constitución', 'Sí'],
        ]);
    });

    it('enseña los DG por cada +1 al VD (tabla 4-4) y los PG adicionales por tamaño del constructo', () => {
        component.tipo = crearTipo({
            Nombre: 'Constructo',
            Dg_por_vd_avance: 4,
            Pg_por_tamano: [{ Id_tamano: 4, Tamano: 'Pequeño', Pg: 10 }, { Id_tamano: 6, Tamano: 'Grande', Pg: 30 }],
        });
        fixture.detectChanges();

        expect(valor('DG añadidos por cada +1 al VD')).toBe('4 al avanzarlo por DG');
        expect(valor('PG adicionales por tamaño')).toBe('Pequeño 10 · Grande 30');
    });

    it('sin PG por tamaño ni DG por VD no salen esas filas', () => {
        component.tipo = crearTipo({ Dg_por_vd_avance: null, Pg_por_tamano: [] });
        fixture.detectChanges();

        expect(valor('DG añadidos por cada +1 al VD')).toBeNull();
        expect(valor('PG adicionales por tamaño')).toBeNull();
    });

    it('enseña el tesoro y la Inteligencia máxima (también la 0) y no el «sin límite» (-1)', () => {
        component.tipo = crearTipo({ Tesoro: 'ninguno', Limite_inteligencia: 2 });
        fixture.detectChanges();

        expect(valor('Tesoro')).toBe('Ninguno');
        expect(valor('Inteligencia máxima')).toBe('2');

        component.tipo = crearTipo({ Limite_inteligencia: 0 });
        fixture.detectChanges();
        expect(valor('Inteligencia máxima')).toBe('0');
        expect(valor('Tesoro')).toBeNull();

        component.tipo = crearTipo();
        fixture.detectChanges();
        expect(valor('Inteligencia máxima')).toBeNull();
    });

    it('enseña la característica que el tipo cambia a una habilidad (el muerto viviente, Carisma en Concentración)', () => {
        component.tipo = crearTipo({
            Habilidades_caracteristica: [{ Id_habilidad: 8, Habilidad: 'Concentración', Id_caracteristica: 6, Caracteristica: 'Carisma' }],
        });
        fixture.detectChanges();
        expect(valor('Característica de Concentración')).toBe('Carisma');

        component.tipo = crearTipo();
        fixture.detectChanges();
        expect(valor('Característica de Concentración')).toBeNull();
    });

    it('no enseña lo que la API da vacío o null', () => {
        component.tipo = crearTipo({ Descripcion: null as any, Tipo_dado: null as any, Pierde_constitucion: false, Oficial: false });
        fixture.detectChanges();

        expect(titulos()).toEqual(['Naturaleza']);
        const datosClave = datos(elemento().querySelector('.ficha-datos-contenedor--tarjeta')).map(([dt]) => dt);
        expect(datosClave).not.toContain('Dados de golpe');
        expect(datos(elemento().querySelector('.ficha-lateral-tarjeta')).map(([dt]) => dt)).not.toContain('Pierde la Constitución');
        expect(Array.from(elemento().querySelectorAll('.ficha-etiqueta')).map((e) => limpio(e))).toEqual(['Homebrew']);
        expect(texto()).not.toContain('null');
    });

    it('enlaza los rasgos y el manual con su detalle', () => {
        const rasgoSpy = spyOn(component.rasgoDetalles, 'emit');
        const rasgo = { Id: 2, Nombre: 'Inmunidad a la mente' } as any;
        component.tipo = crearTipo({ Rasgos: [rasgo] });
        fixture.detectChanges();

        expect(titulos()).toEqual(['Descripción', 'Naturaleza', 'Rasgos']);
        (elemento().querySelector('.ficha-lista button.ficha-enlace') as HTMLButtonElement).click();
        (elemento().querySelector('button.ficha-cabecera__manual') as HTMLButtonElement).click();

        expect(rasgoSpy).toHaveBeenCalledWith(rasgo);
        expect(manualNav.abrirDetalleManual).toHaveBeenCalledWith('Manual de monstruos, página: 317');
    });

    it('enseña el lápiz «Modificar» solo con el permiso de tipos_criatura y si alguien lo escucha', () => {
        component.tipo = crearTipo();
        const abiertas: unknown[] = [];
        component.modificar.subscribe((entrada) => abiertas.push(entrada));
        fixture.detectChanges();
        const lapiz = Array.from(elemento().querySelectorAll('button')).find((b) => b.textContent?.includes('Modificar')) as HTMLButtonElement;
        lapiz.click();
        expect(abiertas).toEqual([component.tipo]);
    });

    it('sin quien escuche el lápiz, no sale', () => {
        component.tipo = crearTipo();
        fixture.detectChanges();
        expect(Array.from(elemento().querySelectorAll('button')).some((b) => b.textContent?.includes('Modificar'))).toBeFalse();
    });
});

describe('normalizarPgPorTamano', () => {
    it('lee la lista de la caché, también como objeto por índice de la RTDB, y descarta las filas sin PG', () => {
        const filas = [{ Id_tamano: 6, Tamano: 'Grande', Pg: 30 }, { Id_tamano: 5, Tamano: 'Mediano', Pg: 0 }];
        expect(normalizarPgPorTamano(filas)).toEqual([{ Id_tamano: 6, Tamano: 'Grande', Pg: 30 }]);
        expect(normalizarPgPorTamano({ 0: filas[0] })).toEqual([{ Id_tamano: 6, Tamano: 'Grande', Pg: 30 }]);
        expect(normalizarPgPorTamano(null)).toEqual([]);
    });
});
