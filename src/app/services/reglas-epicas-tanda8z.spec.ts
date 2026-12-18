import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FICHA_DETALLE_COMPONENTES } from 'src/app/components/detalles/ficha';
import { CREACION_MARCO_COMPONENTES } from 'src/app/components/nuevo-personaje/marco';
import { FormacionIncarnumComponent } from 'src/app/components/nuevo-personaje/formacion-incarnum/formacion-incarnum.component';
import { Clase } from 'src/app/interfaces/clase';
import { FormacionIncarnumDto } from 'src/app/interfaces/incarnum';
import { chakraApi, fusionApi, moldeadoEncarnadoApi } from 'src/testing/incarnum';
import { limpio } from 'src/testing/ficha-detalle';
import { normalizeEspecial } from './especial.service';
import { elegirExtrasDeLosPendientes, extrasDeLaAptitudConSusReglas, topeDelMismoExtraAlNivel } from './utils/aptitudes-clase';
import { calcularIncarnumBorrador, componentesDelMoldeado, validarFormacionIncarnum } from './utils/incarnum';
import {
    normalizarCapacidadEsencia, normalizarChakraDetalle, normalizarClaseMoldeado, normalizarFusion, normalizarPersonajeIncarnum,
} from './utils/incarnum-mapper';
import { actitudesDelMoldeado, resistenciasDeLaEsenciaInvertida } from './utils/resistencias-energia';

// Las actitudes (`actitudes`): 1 Legal, 2 Neutral, 3 Caótico, 4 Bueno, 5 Maligno.
const LEGAL = 1, NEUTRAL = 2, CAOTICO = 3, BUENO = 4;

/** La casulla planar (*Magia del incarnum*, págs. 82-83): 10 + 5 por punto de esencia, de la energía del componente elegido. */
const casulla = normalizarFusion(fusionApi({
    Id: 329, Nombre: 'Casulla planar', Descriptores: [],
    Chakras: [{ Id: 34, Nombre: 'Corona', Ocupa: true, Vinculo: true }],
    Resistencias_energia: [
        { Id_tipo: 8, Tipo: 'Ácido', Valor_base: 10, Por_esencia: 5, Id_actitud: 5, Actitud: 'Maligno' },
        { Id_tipo: 9, Tipo: 'Electricidad', Valor_base: 10, Por_esencia: 5, Id_actitud: CAOTICO, Actitud: 'Caótico' },
        { Id_tipo: 10, Tipo: 'Frío', Valor_base: 10, Por_esencia: 5, Id_actitud: BUENO, Actitud: 'Bueno' },
        { Id_tipo: 11, Tipo: 'Fuego', Valor_base: 10, Por_esencia: 5, Id_actitud: LEGAL, Actitud: 'Legal' },
    ],
}));

function bloqueEncarnado() {
    return calcularIncarnumBorrador({
        clases: [{ clase: { Id: 405, Nombre: 'Encarnado', Moldeado: normalizarClaseMoldeado(moldeadoEncarnadoApi()) } as Clase, nombre: 'Encarnado', nivel: 5 }],
        dotes: [],
        raciales: [],
        especiales: [],
        puntuaciones: { constitucion: 14, sabiduria: 15 },
        nivelPersonaje: 5,
        capacidad: [normalizarCapacidadEsencia({ Nivel_minimo: 1, Nivel_maximo: 5, Capacidad: 1 })],
    });
}

describe('Reglas épicas, tanda 8z: el componente del alineamiento de la casulla planar', () => {
    it('cuenta el elegido si sigue en su alineamiento; si ya no lo está, ninguno; sin elegir, los de su alineamiento', () => {
        expect(actitudesDelMoldeado([CAOTICO, BUENO], BUENO)).toEqual([BUENO]);
        expect(actitudesDelMoldeado([CAOTICO, BUENO], null)).toEqual([CAOTICO, BUENO]);
        expect(actitudesDelMoldeado([CAOTICO, BUENO])).toEqual([CAOTICO, BUENO]);
        // C2 de la revisión del máster de la 8z: un componente que ya no está en su alineamiento no cuenta, ni los de ahora.
        expect(actitudesDelMoldeado([LEGAL, NEUTRAL], BUENO)).withContext('ya no es bueno').toEqual([]);
        expect(actitudesDelMoldeado([LEGAL, BUENO], CAOTICO)).withContext('ya no es caótico').toEqual([]);
        expect(actitudesDelMoldeado([], BUENO)).toEqual([]);
    });

    it('el caótico bueno que la moldea con el bueno: solo frío', () => {
        const res = resistenciasDeLaEsenciaInvertida(casulla.Nombre, casulla.Resistencias_energia, 1, actitudesDelMoldeado([CAOTICO, BUENO], BUENO));
        expect(res.map((r) => [r.energia, r.valor])).toEqual([['Frío', 15]]);
        const sinElegir = resistenciasDeLaEsenciaInvertida(casulla.Nombre, casulla.Resistencias_energia, 0, actitudesDelMoldeado([CAOTICO, BUENO], null));
        expect(sinElegir.map((r) => [r.energia, r.valor])).toEqual([['Electricidad', 10], ['Frío', 10]]);
    });

    it('los componentes que puede elegir: los de sus filas que tiene en su alineamiento', () => {
        expect(componentesDelMoldeado(casulla, [CAOTICO, BUENO])).toEqual([{ Id: CAOTICO, Nombre: 'Caótico' }, { Id: BUENO, Nombre: 'Bueno' }]);
        expect(componentesDelMoldeado(casulla, [LEGAL, NEUTRAL])).toEqual([{ Id: LEGAL, Nombre: 'Legal' }]);
        expect(componentesDelMoldeado(casulla, [NEUTRAL])).toEqual([]);
        expect(componentesDelMoldeado(normalizarFusion(fusionApi()), [CAOTICO, BUENO])).withContext('sin filas por actitud').toEqual([]);
    });

    it('la formación lo comprueba como la API (`dato_no_valido` en `idActitud`)', () => {
        const alineamiento = { actitudes: [CAOTICO, BUENO], descriptoresSinAlineamiento: [] };
        const con = (idActitud?: number): FormacionIncarnumDto => ({
            fusiones: [{ idFusion: 329, idClase: 405, idChakra: 34, idChakraVinculo: null, ...(idActitud ? { idActitud } : {}), esencia: 0 }],
            receptaculos: [],
        });
        const validar = (formacion: FormacionIncarnumDto, a = alineamiento) => validarFormacionIncarnum(formacion, bloqueEncarnado(), [casulla], a);
        expect(validar(con())).toEqual({
            code: 'dato_no_valido', field: 'incarnum.fusiones[0].idActitud',
            mensaje: 'Casulla planar: elige con qué componente de su alineamiento lo moldea.',
        });
        expect(validar(con(LEGAL))?.mensaje).toBe('Casulla planar: el componente elegido no es de su alineamiento.');
        expect(validar(con(NEUTRAL))?.mensaje).toBe('Casulla planar no se moldea con ese componente del alineamiento.');
        expect(validar(con(BUENO))).toBeNull();
        expect(validar(con(), { actitudes: [LEGAL, NEUTRAL], descriptoresSinAlineamiento: [] })).withContext('un solo componente').toBeNull();
    });

    it('la ficha trae el componente elegido; sin él, no lo dice', () => {
        const formada = (actitud: unknown) => normalizarPersonajeIncarnum({
            formacion: { esenciaInvertida: 0, fusiones: [{ fusion: { id: 329, nombre: 'Casulla planar' }, chakra: { id: 34, nombre: 'Corona' }, actitud }] },
        })?.formacion?.fusiones[0];
        expect(formada({ id: BUENO, nombre: 'Bueno' })?.actitud).toEqual({ id: BUENO, nombre: 'Bueno' });
        expect(formada(null)?.actitud).toBeUndefined();
    });
});

describe('Reglas épicas, tanda 8z: elegir el componente en la formación', () => {
    let component: FormacionIncarnumComponent;
    let fixture: ComponentFixture<FormacionIncarnumComponent>;
    const elemento = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const boton = (texto: string): HTMLButtonElement | undefined =>
        Array.from(elemento().querySelectorAll<HTMLButtonElement>('button')).find((b) => limpio(b) === texto || limpio(b) === `${texto} arrow_forward`);

    function abrir(actitudes: number[]): void {
        fixture = TestBed.createComponent(FormacionIncarnumComponent);
        component = fixture.componentInstance;
        component.bloque = bloqueEncarnado();
        component.fusiones = [casulla];
        component.chakras = [normalizarChakraDetalle(chakraApi())];
        component.alineamiento = { actitudes, descriptoresSinAlineamiento: [] };
        component.ngOnChanges();
        fixture.detectChanges();
    }

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            declarations: [FormacionIncarnumComponent, ...FICHA_DETALLE_COMPONENTES, ...CREACION_MARCO_COMPONENTES],
            schemas: [NO_ERRORS_SCHEMA],
        }).compileComponents();
    });

    it('el caótico bueno elige entre sus dos componentes antes de continuar', () => {
        abrir([CAOTICO, BUENO]);
        boton('Moldear')!.click();
        fixture.detectChanges();
        expect(component.fallo?.field).toBe('incarnum.fusiones[0].idActitud');
        expect(boton('Caótico: electricidad')).toBeDefined();
        boton('Bueno: frío')!.click();
        fixture.detectChanges();
        expect(component.fallo).toBeNull();
        expect(boton('Bueno: frío')!.getAttribute('aria-pressed')).toBe('true');
        const emitido = spyOn(component.confirmar, 'emit');
        component.continuar();
        expect(emitido).toHaveBeenCalledWith({
            fusiones: [{ idFusion: 329, idClase: 405, idChakra: 34, idChakraVinculo: null, esencia: 0, idActitud: BUENO }],
            receptaculos: [],
        });
    });

    it('con un solo componente, ese, sin preguntar', () => {
        abrir([LEGAL, NEUTRAL]);
        boton('Moldear')!.click();
        fixture.detectChanges();
        expect(component.fallo).toBeNull();
        expect(boton('Legal: fuego')).toBeUndefined();
        expect(component.formacion.fusiones[0].idActitud).toBe(LEGAL);
    });
});

describe('Reglas épicas, tanda 8z: la familiaridad con el terreno mejorada', () => {
    const terreno = (Id_extra: number, Extra: string, Orden: number) => ({ Id_extra, Extra, Orden, Repetible: true });
    const mejorada = normalizeEspecial({
        Id: 15795, Nombre: 'Familiaridad con el terreno mejorada', Extra: true, Repetible: true, Repite_mismo_extra: true,
        Repite_mismo_extra_cada_niveles: 10,
        Extras_de: [{ Id: 2380, Nombre: 'Familiaridad con el terreno' }, { Id: 2381, Nombre: 'Familiaridad con el terreno planario' }],
        Extras: [terreno(601, 'Desierto', 1), terreno(602, 'Bosque', 2), terreno(701, 'Plano llameante', 9)],
    });
    const yaTiene = (id: number) => id === 2380 ? [601] : id === 2381 ? [701] : [];

    it('el catálogo trae de qué aptitudes sale su extra y cada cuántos niveles se repite', () => {
        expect(mejorada.Extras_de).toEqual([{ Id: 2380, Nombre: 'Familiaridad con el terreno' }, { Id: 2381, Nombre: 'Familiaridad con el terreno planario' }]);
        expect(mejorada.Repite_mismo_extra_cada_niveles).toBe(10);
        const otra = normalizeEspecial({ Id: 1, Nombre: 'Evasión' });
        expect(otra.Extras_de).toEqual([]);
        expect(otra.Repite_mismo_extra_cada_niveles).toBeNull();
    });

    it('el tope del mismo extra: uno entre el 11.º y el 20.º, dos entre el 21.º y el 30.º', () => {
        expect([10, 11, 20, 21, 30, 31].map((n) => topeDelMismoExtraAlNivel(n, 10))).toEqual([0, 1, 1, 2, 2, 3]);
    });

    it('solo los terrenos ya elegidos con la familiaridad o la planaria, hasta su tope a ese nivel', () => {
        const nombres = (tomados: number[], nivel: number | null) =>
            extrasDeLaAptitudConSusReglas(mejorada, { idsYaTomados: yaTiene }, tomados, nivel).map((e) => e.nombre);
        expect(nombres([], 11)).toEqual(['Desierto', 'Plano llameante']);
        expect(nombres([601], 15)).withContext('el desierto ya está a +2').toEqual(['Plano llameante']);
        expect(nombres([601], 21)).toEqual(['Desierto', 'Plano llameante']);
        expect(nombres([601, 601], 25)).toEqual(['Plano llameante']);
        expect(nombres([601], null)).withContext('sin el nivel, sin tope (la API lo comprueba)').toEqual(['Desierto', 'Plano llameante']);
    });

    it('un terreno elegido con la familiaridad en el mismo nivel ya vale para la mejorada', async () => {
        const familiaridad = normalizeEspecial({ Id: 2380, Nombre: 'Familiaridad con el terreno', Extras: [
            { ...terreno(601, 'Desierto', 1), Repetible: false }, { ...terreno(602, 'Bosque', 2), Repetible: false },
        ] });
        const ofrecidos: string[][] = [];
        const selecciones = await elegirExtrasDeLosPendientes([
            { clave: 'especial:0', idEspecial: 2380, nombre: 'Familiaridad con el terreno', idClase: 386, nivel: 12 },
            { clave: 'especial:1', idEspecial: 15795, nombre: 'Familiaridad con el terreno mejorada', idClase: 386, nivel: 12 },
        ], {
            idsYaTomados: (id) => id === 2380 ? [601] : [],
            cargarEspecial: async (id) => id === 2380 ? familiaridad : mejorada,
            sinExtras: async () => undefined,
            elegir: async (_p, _t, extras) => {
                ofrecidos.push(extras.map((e) => e.nombre));
                return extras[extras.length - 1];
            },
        });
        expect(ofrecidos).toEqual([['Bosque'], ['Desierto', 'Bosque']]);
        expect(selecciones?.['especial:1']).toEqual({ idExtra: 602, extra: 'Bosque' });
    });
});
