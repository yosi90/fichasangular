import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FICHA_DETALLE_COMPONENTES } from 'src/app/components/detalles/ficha';
import { TextoManualComponent } from 'src/app/components/shared/texto-manual/texto-manual.component';
import { EspecialClaseDetalle } from 'src/app/interfaces/especial';
import { ManualDetalleNavigationService } from 'src/app/services/manual-detalle-navigation.service';
import { DetallesEspecialComponent } from './detalles-especial.component';
import { lectorFicha, limpio } from 'src/testing/ficha-detalle';

describe('DetallesEspecialComponent', () => {
    let component: DetallesEspecialComponent;
    let fixture: ComponentFixture<DetallesEspecialComponent>;
    const elemento = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const { texto, etiquetasDatos, valor, titulos, lateral, etiquetasCabecera } = lectorFicha(elemento);
    /** Las filas de los pares de una lateral, con sus celdas separadas por « · »: «Fuerza · +4». */
    const filas = (titulo: string): string[] => Array.from(lateral(titulo)?.querySelectorAll('tr') ?? [])
        .map((tr) => Array.from(tr.querySelectorAll('td')).map((td) => limpio(td)).join(' · '));

    function furia(cambios: Partial<EspecialClaseDetalle> = {}): EspecialClaseDetalle {
        return {
            Id: 3,
            Nombre: 'Furia',
            Descripcion: 'Entra en un estado de furia.',
            Oficial: true,
            Extra: true,
            Repetible: true,
            Repite_mismo_extra: false,
            Repite_combinacion: true,
            Activa_extra: false,
            Otorga_dote: false,
            Otorga_familiar: false,
            Otorga_companero: false,
            Otorga_enemigo_predilecto: false,
            Caracteristica: { Id: 3, Nombre: 'Constitución' },
            Bonificadores: { Caracteristica: 0, Fuerza: 4, Destreza: 0, Constitucion: 4, Inteligencia: 0, Sabiduria: 0, Carisma: 0, CA: -2, Armadura_natural: 1, Tamano_pasos: 0 },
            Flags_extra: { No_aplica: false, Da_CA: true, Da_armadura_natural: false, Da_RD: false, Da_velocidad: true },
            Subtipo: { Id: 12, Nombre: 'Fuego' },
            Extras: [{ Id_extra: 2, Extra: 'Frío', Orden: 2 }, { Id_extra: 1, Extra: 'Fuego', Orden: 1 }],
            Habilidades: [{ Id_habilidad: 5, Habilidad: 'Trepar', Id_extra: 0, Extra: '', Rangos: 1 }],
            Prerrequisitos: { actitud_requerido: [], actitud_prohibido: [] },
            ...cambios,
        };
    }

    let manualNav: { abrirDetalleManual: jasmine.Spy };

    beforeEach(async () => {
        manualNav = { abrirDetalleManual: jasmine.createSpy('abrirDetalleManual') };
        await TestBed.configureTestingModule({
            declarations: [DetallesEspecialComponent, TextoManualComponent, ...FICHA_DETALLE_COMPONENTES],
            providers: [{ provide: ManualDetalleNavigationService, useValue: manualNav }],
            schemas: [NO_ERRORS_SCHEMA],
        }).compileComponents();
        fixture = TestBed.createComponent(DetallesEspecialComponent);
        component = fixture.componentInstance;
        component.especial = furia();
        fixture.detectChanges();
    });

    it('la cabecera dice qué es y cómo se elige', () => {
        expect(elemento().querySelector('.ficha-cabecera__tipo')?.textContent?.trim()).toBe('Especial de clase');
        expect(elemento().querySelector('.ficha-cabecera__nombre')?.textContent?.trim()).toBe('Furia');
        expect(etiquetasCabecera()).toEqual(['Usa extra', 'Repetible', 'Repite combinación', 'Oficial']);
    });

    it('la cita: el manual con su página, que abre su detalle (tanda 8z)', () => {
        component.especial = furia({ Manual: { Id: 1, Nombre: 'Manual del jugador', Pagina: 25 } });
        fixture.detectChanges();
        const cita = elemento().querySelector('button.ficha-cabecera__manual') as HTMLButtonElement;
        expect(limpio(cita)).toContain('Manual del jugador · pág. 25');
        cita.click();
        expect(manualNav.abrirDetalleManual).toHaveBeenCalledWith({ id: 1, nombre: 'Manual del jugador' });
    });

    it('una aptitud homebrew dice «Homebrew», y sin manual no hay cita', () => {
        component.especial = furia({ Manual: null, Oficial: false });
        fixture.detectChanges();
        expect(elemento().querySelector('.ficha-cabecera__manual')).toBeNull();
        expect(etiquetasCabecera()).toContain('Homebrew');
        expect(etiquetasCabecera()).not.toContain('Oficial');
    });

    it('enseña la característica, el subtipo (que se abre) y la descripción', () => {
        const emitSpy = spyOn(component.subtipoDetalles, 'emit');
        expect(valor('Característica a la CA')).toBe('Constitución');
        expect(valor('Subtipo')).toBe('Fuego');
        expect(texto()).toContain('Entra en un estado de furia.');
        (elemento().querySelector('.ficha-dato button.ficha-enlace') as HTMLButtonElement).click();
        expect(emitSpy).toHaveBeenCalledWith({ Id: 12, Nombre: 'Fuego' });
    });

    it('bonificadores, lo que da el extra, extras y habilidades, siempre a la vista', () => {
        expect(titulos()).toEqual(jasmine.arrayContaining(['Bonificadores', 'Lo que da el extra', 'Extras', 'Habilidades']));
        expect(filas('Bonificadores')).toEqual(['Fuerza · +4', 'Constitución · +4', 'CA · -2', 'Armadura natural · +1']);
        expect(texto()).toContain('Da CA');
        expect(texto()).toContain('Da velocidad');
        expect(texto()).not.toContain('Da RD');
        expect(filas('Extras')).toEqual(['Fuego · orden 1', 'Frío · orden 2']);
        // «Elegir» solo con la marca de la API, no por el 0 ni porque el especial use extra (Trepar no tiene extras).
        expect(filas('Habilidades')).toEqual(['Trepar · 1 rango']);
        expect(elemento().querySelector('mat-expansion-panel')).toBeNull();
        expect(elemento().querySelector('mat-chip')).toBeNull();
    });

    it('el extra de una habilidad es «Elegir» con la marca de la API', () => {
        component.especial = furia({
            Habilidades: [{ Id_habilidad: 9, Habilidad: 'Saber 1', Id_extra: 0, Extra: 'Elegir', Extra_comodin: 'elegir', Rangos: 2 }],
        });
        fixture.detectChanges();
        expect(filas('Habilidades')).toEqual(['Saber 1 (Elegir) · 2 rangos']);
    });

    it('dice con qué se pierde lo que suma a la CA y a la velocidad (el bonificador a la CA del monje)', () => {
        expect(titulos()).not.toContain('Se pierde con');
        component.especial = furia({
            Se_pierde: { Armadura: { Id: 1, Nombre: 'Ligera' }, Escudo: true, Carga: { Id: 2, Nombre: 'Intermedia' } },
        });
        fixture.detectChanges();
        expect(Array.from(lateral('Se pierde con')!.querySelectorAll('li span')).map((li) => limpio(li)))
            .toEqual(['Armadura ligera o más', 'Escudo', 'Carga intermedia o más']);
    });

    it('dice lo que da en la creación del personaje, si da algo', () => {
        expect(titulos()).not.toContain('En la creación');
        component.especial = furia({ Otorga_dote: true, Otorga_companero: true, Otorga_enemigo_predilecto: true });
        fixture.detectChanges();
        expect(lateral('En la creación')?.textContent).toContain('Una dote adicional');
        expect(lateral('En la creación')?.textContent).toContain('Un compañero animal');
        expect(lateral('En la creación')?.textContent).toContain('Una elección de enemigo predilecto');
        expect(lateral('En la creación')?.textContent).not.toContain('Un familiar');
    });

    it('enseña el cambio de tamaño entre los bonificadores y los prerrequisitos de actitud con su frase', () => {
        component.especial = furia({
            Bonificadores: { Caracteristica: 0, Fuerza: 2, Destreza: -2, Constitucion: 0, Inteligencia: 0, Sabiduria: 0, Carisma: 0, CA: 0, Armadura_natural: 0, Tamano_pasos: 1 },
            Prerrequisitos: {
                actitud_requerido: [],
                actitud_prohibido: [
                    { Id_actitud: 4, Actitud: 'Bueno', Opcional: 0, Frase: 'Cualquier alineamiento no bueno' },
                    { Id_actitud: 5, Actitud: 'Maligno', Opcional: 0, Frase: 'Cualquier alineamiento no maligno' },
                ],
            },
        });
        fixture.detectChanges();

        expect(filas('Bonificadores')).toEqual(['Fuerza · +2', 'Destreza · -2', 'Categorías de tamaño · +1']);
        expect(lateral('Prerrequisitos')?.textContent).toContain('Cualquier alineamiento no bueno');
        expect(lateral('Prerrequisitos')?.textContent).toContain('Cualquier alineamiento no maligno');
    });

    it('el tipo de bonificador, la tabla de otra clase a la que suma niveles y lo que da a una característica (API 1.32.0)', () => {
        component.especial = furia({
            Bonificadores: { Caracteristica: 2, Fuerza: 0, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 0, Carisma: 0, CA: 0, Armadura_natural: 0, Tamano_pasos: 0 },
            Tipo_bonificador: { Id: 10, Nombre: 'Mejora' },
            Niveles_como_clase: [{ Especial: { Id: 51, Nombre: 'Movimiento rápido (Monje)' }, Clase: { Id: 10, Nombre: 'Monje' }, Aun_sin_niveles: true }],
        });
        fixture.detectChanges();
        expect(valor('Tipo de bonificador')).toBe('Mejora');
        expect(valor('Cuenta como niveles de')).toBe('Monje (Movimiento rápido (Monje))');
        expect(filas('Bonificadores')).toEqual(['Característica a elegir · +2']);
    });

    it('las armas naturales que da, con su frase y la nota del daño del extra (las garras del necrófago de rol_dev)', () => {
        expect(lateral('Armas naturales')).toBeNull();
        component.especial = furia({
            Armas_naturales: [{ Id_arma_natural: 2, Arma_natural: 'Garra', Cantidad: 2, Dano: null, Primaria: false, Texto: '2 garras (ataques secundarios)' }],
        });
        fixture.detectChanges();
        const armas = lateral('Armas naturales')!;
        expect(Array.from(armas.querySelectorAll('li')).map((li) => limpio(li))).toEqual(['2 garras (ataques secundarios)']);
        expect(limpio(armas.querySelector('.ficha-nota'))).toBe('Sin daño: el del extra de cada nivel. No se suman a las que ya tenga de ese tipo.');
    });

    it('no enseña lo que viene vacío', () => {
        component.especial = furia({
            Descripcion: '',
            Extra: false,
            Repetible: false,
            Repite_combinacion: false,
            Caracteristica: { Id: 0, Nombre: '' },
            Subtipo: { Id: 0, Nombre: '' },
            Bonificadores: { Caracteristica: 0, Fuerza: 0, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 0, Carisma: 0, CA: 0, Armadura_natural: 0, Tamano_pasos: 0 },
            Flags_extra: { No_aplica: true, Da_CA: false, Da_armadura_natural: false, Da_RD: false, Da_velocidad: false },
            Extras: [],
            Habilidades: [],
        });
        fixture.detectChanges();
        expect(etiquetasDatos()).toEqual([]);
        expect(titulos()).toEqual([]);
        expect(etiquetasCabecera()).toEqual(['Oficial']);
    });
});
