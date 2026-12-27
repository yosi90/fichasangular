import { ChangeDetectorRef, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';

import { MarcaManualPipe } from 'src/app/components/shared/listado-nombre/marca-manual.pipe';
import { ManualesDeLaCampana } from 'src/app/services/utils/manuales-campana';
import { CreacionVentanaComponent } from '../marco/creacion-ventana.component';
import { SelectorDotesModalComponent } from './selector-dotes-modal.component';

describe('SelectorDotesModalComponent', () => {
    let component: SelectorDotesModalComponent;
    let fixture: ComponentFixture<SelectorDotesModalComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            declarations: [SelectorDotesModalComponent, CreacionVentanaComponent],
            imports: [
                FormsModule,
                MarcaManualPipe,
                NoopAnimationsModule,
                MatButtonModule,
                MatChipsModule,
                MatFormFieldModule,
                MatIconModule,
                MatInputModule,
                MatSelectModule,
                MatTooltipModule,
            ],
            schemas: [NO_ERRORS_SCHEMA],
        }).compileComponents();

        fixture = TestBed.createComponent(SelectorDotesModalComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('recalcula el estado seleccionado y puede confirmar al elegir un candidato sin extra', () => {
        component.candidatos = [
            {
                dote: {
                    Id: 7,
                    Nombre: 'Ataque poderoso',
                    Manual: { Nombre: 'PHB', Pagina: 98 },
                    Tipos: [{ Nombre: 'General' }],
                } as any,
                restringidaPorTipo: false,
                repeticionValida: true,
                requiereExtra: false,
                extrasDisponibles: [],
                evaluacion: {
                    estado: 'eligible',
                    razones: [],
                    advertencias: [],
                },
            } as any,
        ];

        component.ngOnChanges({ candidatos: {} as any });
        component.seleccionarCandidato(component.candidatos[0] as any);

        expect(component.candidatoSeleccionado?.dote?.Id).toBe(7);
        expect(component.puedeConfirmar).toBeTrue();
    });

    it('una dote homebrew lo dice en la lista y junto a su manual; una oficial, no (lote 1 de los manuales)', () => {
        const dote = (Id: number, Nombre: string, Oficial: boolean) => ({
            dote: { Id, Nombre, Oficial, Manual: { Nombre: 'Compendio de dotes', Pagina: 12 }, Tipos: [{ Nombre: 'Crítico' }] } as any,
            restringidaPorTipo: false, repeticionValida: true, requiereExtra: false, extrasDisponibles: [],
            evaluacion: { estado: 'eligible', razones: [], advertencias: [] },
        } as any);
        component.candidatos = [dote(1, 'Crítico sangrante', false), dote(2, 'Alerta', true)];
        component.ngOnChanges({ candidatos: {} as any });
        component.seleccionarCandidato(component.candidatos[0] as any);
        fixture.detectChanges();
        const etiquetas = () => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.creacion-etiqueta--aviso'))
            .map((e) => e.textContent?.trim());
        expect(etiquetas()).toEqual(['Homebrew', 'Homebrew']);
        component.seleccionarCandidato(component.candidatos[1] as any);
        // OnPush: el clic de la persona lo marcaría; aquí, a mano.
        fixture.componentRef.injector.get(ChangeDetectorRef).markForCheck();
        fixture.detectChanges();
        expect(etiquetas()).toEqual(['Homebrew']);
        // De un manual que la campaña no admite: se le marca a su máster (a un jugador no le llega en la lista).
        component.manuales = new ManualesDeLaCampana([54], [{ Id: 9, Nombre: 'Compendio de dotes' }], true);
        fixture.componentRef.injector.get(ChangeDetectorRef).markForCheck();
        fixture.detectChanges();
        expect(etiquetas().filter((e) => e === 'Manual no admitido').length).toBeGreaterThanOrEqual(2);
    });

    it('F24: un arma y un arma natural con el mismo id son dos opciones; la natural confirma con extraArmaNatural', () => {
        component.candidatos = [{
            dote: { Id: 9, Nombre: 'Soltura con un arma', Manual: { Nombre: 'PHB', Pagina: 102 }, Tipos: [] } as any,
            restringidaPorTipo: false,
            repeticionValida: true,
            requiereExtra: true,
            extrasDisponibles: [{ Id: 1, Nombre: 'Daga' }, { Id: 1, Nombre: 'Mordisco', Arma_natural: true }],
            evaluacion: { estado: 'eligible', razones: [], advertencias: [] },
        } as any];
        component.ngOnChanges({ candidatos: {} as any });
        component.seleccionarCandidato(component.candidatos[0] as any);
        expect(component.extrasCandidatoSeleccionado.map((e) => e.Clave)).toEqual(['a:1', 'n:1']);
        expect(component.puedeConfirmar).toBeFalse();
        expect(component.falta).toEqual({ texto: `${component.etiquetaExtra}: sin elegir.`, destino: 'dote-extra' });

        const emitidas: any[] = [];
        component.confirmar.subscribe((s) => emitidas.push(s));
        component.claveExtraSeleccionada = 'n:1';
        component.onExtraSeleccionChange();
        expect(component.falta).toBeNull();
        component.onConfirmar();
        component.claveExtraSeleccionada = 'a:1';
        component.onExtraSeleccionChange();
        component.onConfirmar();
        expect(emitidas).toEqual([
            { idDote: 9, idExtra: 1, extra: 'Mordisco', extraArmaNatural: true },
            { idDote: 9, idExtra: 1, extra: 'Daga' },
        ]);
    });

    it('Capacidad de conjuros mejorada: una opción por clase y nivel del espacio; confirma con nivelEspacioConjuro (reglas épicas, tanda 4)', () => {
        component.candidatos = [{
            dote: { Id: 95, Nombre: 'Capacidad de conjuros mejorada', Manual: { Nombre: 'GDM', Pagina: 209 }, Tipos: [],
                Extras_soportados: { Extra_clase_lanzadora: 1 } } as any,
            restringidaPorTipo: false,
            repeticionValida: true,
            requiereExtra: true,
            extrasDisponibles: [9, 10].map((n) => ({ Id: 8, Nombre: 'Hechicero', Nivel_espacio_conjuro: n })),
            evaluacion: { estado: 'eligible', razones: [], advertencias: [] },
        } as any];
        component.ngOnChanges({ candidatos: {} as any });
        component.seleccionarCandidato(component.candidatos[0] as any);
        expect(component.etiquetaExtra).toBe('Clase');
        expect(component.extrasCandidatoSeleccionado.map((e) => [e.Clave, e.Etiqueta])).toEqual([
            ['a:8:9', 'Hechicero, espacio de nivel 9'], ['a:8:10', 'Hechicero, espacio de nivel 10']]);

        const emitidas: any[] = [];
        component.confirmar.subscribe((s) => emitidas.push(s));
        component.claveExtraSeleccionada = 'a:8:10';
        component.onExtraSeleccionChange();
        component.onConfirmar();
        expect(emitidas).toEqual([{ idDote: 95, idExtra: 8, extra: 'Hechicero', nivelEspacioConjuro: 10 }]);
    });
});

// Sin TestBed: los motivos y avisos de cada candidato son métodos puros del componente.
describe('SelectorDotesModalComponent: motivos y avisos', () => {
    const aviso = 'La web no puede comprobar este requisito: Amplias zancadas';
    const candidato = (estado: string, razones: string[], advertencias: string[]) => ({
        dote: { Id: 9, Nombre: 'Zancada de dragón', Manual: { Nombre: 'MM', Pagina: 1 }, Tipos: [] },
        restringidaPorTipo: false,
        repeticionValida: true,
        requiereExtra: false,
        extrasDisponibles: [],
        evaluacion: { estado, razones, advertencias },
    } as any);

    it('una dote elegible con un aviso se puede elegir y enseña el aviso, sin motivos de bloqueo', () => {
        const component = new SelectorDotesModalComponent();
        const elegible = candidato('eligible', [], [aviso]);

        expect(component.esCandidatoElegible(elegible)).toBeTrue();
        expect(component.getMotivosBloqueo(elegible)).toEqual([]);
        expect(component.getAvisos(elegible)).toEqual([aviso]);
    });

    it('una dote bloqueada enseña sus motivos y también el aviso', () => {
        const component = new SelectorDotesModalComponent();
        const bloqueada = candidato('blocked_failed', ['No cumple: Ataque base +4'], [aviso]);

        expect(component.getMotivosBloqueo(bloqueada)).toEqual(['No cumple: Ataque base +4']);
        expect(component.getAvisos(bloqueada)).toEqual([aviso]);
    });
});
