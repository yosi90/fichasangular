import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HabilidadElegidaDto, HabilidadesElegidasDto } from 'src/app/interfaces/personajes-api';
import { textoElegir10 } from 'src/app/services/utils/personaje-totales';
import { EleccionDeHabilidades, HabilidadesElegidasComponent } from './habilidades-elegidas.component';

const habilidad = (id: number, nombre: string, idExtra: number | null = null): HabilidadElegidaDto => ({ id, idExtra, custom: false, nombre });
const TREPAR = habilidad(42, 'Trepar');
const BUSCAR = habilidad(7, 'Buscar');
const SABER = habilidad(32, 'Saber (Arcano)', 57);

function regla(datos: Partial<HabilidadesElegidasDto> = {}): HabilidadesElegidasDto {
    return {
        idRegla: 1, origen: 'Maestría en habilidades', clases: ['Pícaro'], cupo: 2, faltan: 1, elegidas: [TREPAR], opciones: [SABER, BUSCAR],
        elegir10: true, bonificador: null, tipoBonificador: null, condicion: null, rangosMinimos: null, ...datos,
    };
}

describe('HabilidadesElegidasComponent', () => {
    let fixture: ComponentFixture<HabilidadesElegidasComponent>;
    let component: HabilidadesElegidasComponent;

    const pintar = (datos: Partial<HabilidadesElegidasDto> = {}, puede: { elegir?: boolean; cambiar?: boolean; } = { elegir: true }) => {
        component.reglas = [regla(datos)];
        component.puedeElegir = puede.elegir === true;
        component.puedeCambiar = puede.cambiar === true;
        fixture.changeDetectorRef.markForCheck();
        fixture.detectChanges();
        return `${fixture.nativeElement.textContent}`.replace(/\s+/g, ' ');
    };

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [HabilidadesElegidasComponent] });
        fixture = TestBed.createComponent(HabilidadesElegidasComponent);
        component = fixture.componentInstance;
    });

    it('dice lo elegido, lo que falta y lo que hace', () => {
        const texto = pintar();
        expect(texto).toContain('Maestría en habilidades elige 10 aunque lo amenacen o lo distraigan');
        expect(texto).toContain('Trepar');
        expect(texto).toContain('Falta 1 por elegir');
        expect(texto).toContain('Elegir');
    });

    it('sin permiso, o con las de siempre, no hay nada que elegir', () => {
        expect(pintar({}, {})).not.toContain('Elegir');
        expect(pintar({ cupo: null, faltan: 0, opciones: [] }, { elegir: true, cambiar: true })).not.toMatch(/Elegir|Cambiar|Falta/);
    });

    it('sin ninguna con los rangos que pide, lo dice', () => {
        expect(pintar({ elegidas: [], opciones: [], rangosMinimos: 13 })).toContain('hace falta una con 13 rangos');
        expect(pintar({ elegidas: [], opciones: [], rangosMinimos: null })).toContain('por elegir: no tiene ninguna que valga');
    });

    it('quien juega añade y no quita las que ya eligió', () => {
        pintar();
        const r = component.reglas[0];
        component.abrir(r);
        expect(component.abierta!.habilidades.map((h) => h.nombre)).toEqual(['Buscar', 'Saber (Arcano)', 'Trepar']);
        expect(component.bloqueada(r, TREPAR)).toBeTrue();
        expect(component.bloqueada(r, SABER)).toBeFalse();
        component.marcar(SABER, true);
        // Con el cupo lleno no caben más.
        expect(component.bloqueada(r, BUSCAR)).toBeTrue();
        let elegida: EleccionDeHabilidades | null = null;
        component.elegir.subscribe((e) => elegida = e);
        component.guardar(r);
        expect(elegida!).toEqual({ idRegla: 1, habilidades: [TREPAR, SABER] });
        expect(component.abierta).toBeNull();
    });

    it('el máster cambia las ya elegidas aunque no falte ninguna', () => {
        expect(pintar({ faltan: 0, cupo: 1 }, { elegir: true, cambiar: true })).toContain('Cambiar');
        component.abrir(component.reglas[0]);
        expect(component.bloqueada(component.reglas[0], TREPAR)).toBeFalse();
    });

    it('el bonificador con su tipo y su condición', () => {
        const competencia = { id: 4, nombre: 'Competencia' };
        expect(component.efecto(regla({ elegir10: false, bonificador: 4, tipoBonificador: competencia }))).toBe('+4 de competencia');
        expect(component.efecto(regla({ elegir10: false, bonificador: 2, tipoBonificador: { id: 19, nombre: 'Sin tipo' } }))).toBe('+2');
        expect(component.efecto(regla({ elegir10: false, bonificador: 2, tipoBonificador: competencia, condicion: 'mientras está concentrado' })))
            .toBe('+2 de competencia, mientras está concentrado');
    });

    it('la nota de la habilidad: siempre, o cuándo', () => {
        expect(textoElegir10({})).toBe('');
        expect(textoElegir10({ Elegir_10: [{ condicion: null }] })).toBe('elige 10 siempre');
        expect(textoElegir10({ Elegir_10: [{ condicion: 'al fintar' }] })).toBe('elige 10 al fintar');
    });
});
