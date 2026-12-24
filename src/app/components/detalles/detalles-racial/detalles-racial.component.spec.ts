import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FICHA_DETALLE_COMPONENTES } from 'src/app/components/detalles/ficha';
import { TextoManualComponent } from 'src/app/components/shared/texto-manual/texto-manual.component';
import { normalizeRacial } from 'src/app/services/utils/racial-mapper';
import { ManualDetalleNavigationService } from 'src/app/services/manual-detalle-navigation.service';
import { DetallesRacialComponent } from './detalles-racial.component';
import { lectorFicha } from 'src/testing/ficha-detalle';
import { lineaDeSangreApi } from 'src/testing/linea-de-sangre-api';
import { ENANO_API } from 'src/testing/razas-condicionales-api';

describe('DetallesRacialComponent', () => {
    const manuales = jasmine.createSpyObj<ManualDetalleNavigationService>('ManualDetalleNavigationService', ['abrirDetalleManual']);
    let component: DetallesRacialComponent;
    let fixture: ComponentFixture<DetallesRacialComponent>;
    const elemento = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const { texto, titulos, enlace, filasPares } = lectorFicha(elemento);

    /** Un racial completo, con la forma de `RacialDetalle` del contrato. */
    function sangreAntigua(extra: object = {}): any {
        return normalizeRacial({
            Id: 9,
            Nombre: 'Sangre antigua',
            Descripcion: 'Descripcion de prueba',
            Oficial: true,
            Dotes: [
                { Id_dote: 4, Dote: 'Alerta', Id_extra: -1, Extra: 'No aplica' },
                { Id_dote: 5, Dote: 'Soltura con un arma', Id_extra: 2, Extra: 'Espada larga' },
            ],
            Habilidades: {
                Base: [{ Id_habilidad: 3, Habilidad: 'Avistar', Id_extra: -1, Extra: null, Rangos: 2, Se_considera_clasea: true, Condicion: 'De noche' }],
                Custom: [{ Id_habilidad: 1, Habilidad: 'Custom test', Id_extra: -1, Extra: null, Rangos: 1, Se_considera_clasea: false }],
            },
            Caracteristicas: [{ Id_caracteristica: 5, Caracteristica: 'Sabiduria', Cantidad: 2 }],
            Salvaciones: [{ Id_salvacion: 3, Salvacion: 'Voluntad', Cantidad: 1, Condicion: 'Contra encantamientos' }],
            Sortilegas: [{ Conjuro: { Id: 12, Nombre: 'Luz' }, Nivel_lanzador: '1', Usos_diarios: '3/dia' }],
            Ataques: [{ Descripcion: 'Mordisco 1d6' }],
            Prerrequisitos_flags: { raza: true, caracteristica_minima: false },
            Prerrequisitos: {
                raza: [{ Id_raza: 2, Raza: 'Elfo', Frase: 'Elfo' }],
                caracteristica: [{ Id_caracteristica: 4, Caracteristica: 'Inteligencia', Cantidad: 13, Opcional: 0, Frase: 'Inteligencia 13' }],
            },
            ...extra,
        });
    }

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            declarations: [DetallesRacialComponent, TextoManualComponent, ...FICHA_DETALLE_COMPONENTES],
            providers: [{ provide: ManualDetalleNavigationService, useValue: manuales }],
            schemas: [NO_ERRORS_SCHEMA],
        }).compileComponents();

        fixture = TestBed.createComponent(DetallesRacialComponent);
        component = fixture.componentInstance;
        component.racial = sangreAntigua();
        fixture.detectChanges();
    });

    it('enseña la cabecera, la descripción y cada lista siempre a la vista', () => {
        expect(elemento().querySelector('.ficha-cabecera__tipo')?.textContent?.trim()).toBe('Racial');
        expect(elemento().querySelector('.ficha-cabecera__nombre')?.textContent?.trim()).toBe('Sangre antigua');
        expect(titulos()).toEqual(['Descripción', 'Prerrequisitos', 'Características', 'Salvaciones', 'Habilidades', 'Dotes', 'Aptitudes sortílegas', 'Ataques']);
        expect(texto()).toContain('Descripcion de prueba');
        expect(texto()).toContain('Mordisco 1d6');
        expect(elemento().querySelector('mat-chip')).toBeNull();
        expect(elemento().querySelector('mat-expansion-panel')).toBeNull();
    });

    it('enseña la resistencia a conjuros que da: en una frase o, sin el dato, su texto', () => {
        component.racial = sangreAntigua({ Resistencia_conjuros: '11 + nivel' });
        fixture.detectChanges();
        expect(titulos()).toContain('Resistencia a conjuros');
        expect(texto()).toContain('11 + nivel');
        component.racial = sangreAntigua({ Resistencia_conjuros: '11 + nivel', Rc_formulas: [{ Tipo: 'conjuros', Base: 11, Por: 'nivel_de_clase' }] });
        fixture.detectChanges();
        expect(texto()).toContain('11 + nivel de clase');
    });

    it('enseña los puntos de poder que da a la reserva', () => {
        component.racial = sangreAntigua({ Puntos_poder: 2, Puntos_poder_por_nivel: 1 });
        fixture.detectChanges();
        expect(titulos()).toContain('Puntos de poder');
        expect(texto()).toContain('+2 puntos de poder');
        expect(texto()).toContain('+1 punto de poder por nivel de personaje');
    });

    it('enseña los bonificadores con signo y sus condiciones, sin ids ni claves técnicas', () => {
        const filas = filasPares();
        expect(filas).toContain(['Sabiduria', '+2']);
        expect(filas).toContain(['Voluntad Contra encantamientos', '+1']);
        expect(filas).toContain(['Avistar De noche Se considera de clase', '+2']);
        expect(filas).toContain(['Custom test', '+1']);
        expect(texto()).not.toContain('Id_');
        expect(texto()).not.toContain('Id habilidad');
        expect(texto()).not.toContain('|');
    });

    it('enseña el extra de la dote solo si es visible y la sortílega con su nivel de lanzador y usos', () => {
        expect(texto()).toContain('Soltura con un arma (Espada larga)');
        expect(texto()).not.toContain('No aplica');
        expect(texto()).toContain('Luz · Nivel de lanzador 1 · Usos: 3/dia');
    });

    it('las dotes y las sortílegas son enlaces a su detalle', () => {
        const doteSpy = spyOn(component.doteDetallesId, 'emit');
        const conjuroSpy = spyOn(component.conjuroDetallesId, 'emit');

        enlace('Alerta').click();
        enlace('Luz').click();

        expect(doteSpy).toHaveBeenCalledWith(4);
        expect(conjuroSpy).toHaveBeenCalledWith(12);
    });

    it('enseña la frase de cada prerrequisito y la raza lleva a su detalle', () => {
        const razaSpy = spyOn(component.razaDetallesId, 'emit');
        const condiciones = component.prerrequisitosAgrupados.flatMap((grupo) => grupo.condiciones);
        const caracteristica = condiciones.find((condicion) => condicion.clave === 'caracteristica')!;

        enlace('Elfo').click();

        expect(texto()).toContain('Inteligencia 13');
        expect(component.esPrerrequisitoNavegable(caracteristica)).toBeFalse();
        expect(razaSpy).toHaveBeenCalledOnceWith(2);
    });

    it('la marca de prerrequisito solo se ve si su condición no viene en los grupos', () => {
        expect(texto()).not.toContain('Requiere raza');

        component.racial = sangreAntigua({ Prerrequisitos: { raza: [], caracteristica: [] } });
        fixture.detectChanges();

        expect(texto()).toContain('Requiere raza');
        expect(texto()).not.toContain('Requiere característica mínima');
    });

    it('lo que da o cambia con los DG, en su lista y con la frase de la API', () => {
        component.racial = normalizeRacial({
            Id: 4847, Nombre: 'Aspecto infernal (espíritu)', Descripcion: 'Aptitud sobrenatural.', Oficial: true,
            Progresion: [
                { Medida: 'dg', Desde: 6, Gana: { Id: 8, Nombre: "Visión en la oscuridad 60'" }, Sustituye: { Id: 4972, Nombre: "Visión en la oscuridad 30'" },
                    Tipo_dote: null, Velocidad: null, Valor: null,
                    Frase: "A los 6 DG: gana Visión en la oscuridad 60' en lugar de Visión en la oscuridad 30'." },
                { Medida: 'dg', Desde: 15, Gana: { Id: 4978, Nombre: "Telepatía 100'" }, Sustituye: null, Tipo_dote: null, Velocidad: null,
                    Valor: null, Frase: "A los 15 DG: gana Telepatía 100'." },
            ],
        });
        fixture.detectChanges();
        expect(titulos()).toEqual(['Descripción', 'Con los DG o el nivel']);
        expect(texto()).toContain("A los 6 DG: gana Visión en la oscuridad 60' en lugar de Visión en la oscuridad 30'.");
        expect(texto()).toContain("A los 15 DG: gana Telepatía 100'.");
    });

    it('lo que suma solo en un caso, en su lista con la frase de la API (el enano de rol_dev)', () => {
        component.racial = normalizeRacial(ENANO_API.rac.find((r: any) => r.Nombre === '+4 de esquiva a la ca contra gigantes'));
        fixture.detectChanges();
        expect(titulos()).toContain('Bonificadores condicionales');
        expect(texto()).toContain('CA +4 (esquiva) contra gigantes');
    });

    it('una habilidad de un rasgo que cuenta siempre no dice «Siempre»; la condicional, su caso', () => {
        component.racial = normalizeRacial(ENANO_API.rac.find((r: any) => r.Nombre === '+2 a tasación de objetos de piedra y/o metal'));
        fixture.detectChanges();
        expect(texto()).toContain('Objetos de piedra y/o metal');
        expect(texto()).not.toContain('Siempre');
    });

    it('como qué cuenta y cómo sale su CD (rama mutadas/creacion-resto, datos de rol_dev)', () => {
        component.racial = normalizeRacial({
            Id: 37, Nombre: 'Sangre élfica', Descripcion: 'Cuenta como elfo.', Oficial: true,
            Cuenta_como: [{ Catalogo: 'raza', Id: 24, Nombre: 'Elfo' }, { Catalogo: 'otro', Id: 1, Nombre: 'X' }],
        });
        fixture.detectChanges();
        expect(titulos()).toContain('Cuenta como');
        expect(texto()).toContain('Para todo lo que depende de la raza: Elfo (raza).');
        expect(titulos()).not.toContain('CD');

        component.racial = normalizeRacial({
            Id: 34, Nombre: 'Aspecto dracónico (corazón)', Descripcion: 'Aliento.', Oficial: true,
            Caracteristica_cd: { Id: 3, Nombre: 'Constitución' }, Cd_dg_totales: true,
        });
        fixture.detectChanges();
        expect(texto()).toContain('10 + ½ de todos sus DG + su modificador de Constitución');
        expect(titulos()).not.toContain('Cuenta como');
    });

    it('las resistencias a la energía del rasgo, y si se suman (tanda 8w)', () => {
        component.racial = sangreAntigua({ Resistencias_energia: [
            { Id_tipo: 6, Tipo: 'Fuego', Valor: 5, Se_suma: true },
            { Id_tipo: 7, Tipo: 'Frío', Valor: 10, Se_suma: false },
        ] });
        fixture.detectChanges();
        expect(titulos()).toContain('Resistencias a la energía');
        expect(texto()).toContain('Fuego 5, se suma');
        expect(texto()).toContain('Frío 10');
        expect(texto()).not.toContain('Frío 10, se suma');

        component.racial = sangreAntigua();
        fixture.detectChanges();
        expect(titulos()).not.toContain('Resistencias a la energía');
    });

    it('el moldeado de crisoles de un racial: sus datos y, con varias edades, su tabla por edad', () => {
        const fila = (edad: object | null, fusiones: number, chakras: object[]) => ({
            Categoria_edad: edad, Fusiones: fusiones, Vinculos: 1, Esencia: 2, Nivel_moldeador: edad ? 10 : null, Capacidad: edad ? 2 : null, Chakras: chakras,
        });
        const moldeado = (filas: object[]) => ({
            Lista: { Id: 406, Nombre: 'Nacido del alma' }, Caracteristica_cd: { Id: 3, Nombre: 'Constitución' },
            Caracteristica_fusiones: { Id: 3, Nombre: 'Constitución' }, Limitado_por_alineamiento: false, Filas: filas,
        });
        component.racial = sangreAntigua({ Moldeado: moldeado([
            fila({ Id: 5, Nombre: 'Joven adulto' }, 2, [{ Id: 34, Nombre: 'Coronilla' }]),
            fila({ Id: 6, Nombre: 'Adulto' }, 3, [{ Id: 34, Nombre: 'Coronilla' }, { Id: 38, Nombre: 'Frente' }]),
        ]) });
        fixture.detectChanges();
        expect(titulos()).toContain('Moldeado de crisoles de almas');
        expect(titulos()).toContain('Moldeado por edad');
        expect(texto()).toContain('Nacido del alma');
        expect(texto()).toContain('Su Constitución − 10');
        expect(texto()).not.toContain('Los de su edad');
        expect(Array.from(elemento().querySelectorAll('.ficha-tabla tbody tr')).map((tr) => (tr as HTMLTableRowElement).cells[0].textContent?.trim()))
            .toEqual(['Joven adulto', 'Adulto']);

        component.racial = sangreAntigua({ Moldeado: moldeado([fila(null, 2, [{ Id: 44, Nombre: 'Tótem', Capacidad_bono: 1 }])]) });
        fixture.detectChanges();
        expect(titulos()).not.toContain('Moldeado por edad');
        expect(texto()).toContain('Tótem (+1 de capacidad)');
        expect(texto()).toContain('Sus DG raciales');
        expect(texto()).toContain('La de su nivel');
        // El gigante totémico: su cifra y, aparte, el tope (T1b).
        expect(texto()).toContain('Su Constitución − 10');
    });

    it('no pinta las listas vacías ni la descripción nula', () => {
        component.racial = normalizeRacial({ Id: 3, Nombre: 'Vacío', Descripcion: null, Oficial: false });
        fixture.detectChanges();

        expect(titulos()).toEqual([]);
        expect(elemento().querySelector('.ficha-etiqueta--aviso')?.textContent?.trim()).toBe('Homebrew');
    });

    it('una línea de sangre: sus plazos y sus rasgos por nivel, cada uno con su detalle', () => {
        const rasgo = jasmine.createSpy('rasgo');
        component.racialDetallesId.subscribe(rasgo);
        component.racial = normalizeRacial(lineaDeSangreApi());
        fixture.detectChanges();
        expect(titulos()).toContain('Rasgos por nivel');
        expect(texto()).toContain('Arcanos desenterrados');
        expect(texto()).toContain('Si es un dragón');
        Array.from(elemento().querySelectorAll('button')).find((boton) => boton.textContent?.includes('Aleteo'))!.click();
        expect(rasgo).toHaveBeenCalledWith(906);
    });
});
