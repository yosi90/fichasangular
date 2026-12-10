import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FICHA_DETALLE_COMPONENTES } from 'src/app/components/detalles/ficha';
import { CREACION_MARCO_COMPONENTES } from 'src/app/components/nuevo-personaje/marco';
import { Clase } from 'src/app/interfaces/clase';
import { Dote } from 'src/app/interfaces/dote';
import { calcularIncarnumBorrador } from 'src/app/services/utils/incarnum';
import {
    normalizarCapacidadEsencia, normalizarChakraDetalle, normalizarClaseMoldeado, normalizarDoteIncarnum, normalizarFusion, normalizarRacialMoldeado,
} from 'src/app/services/utils/incarnum-mapper';
import { chakraApi, fusionApi, moldeadoEncarnadoApi } from 'src/testing/incarnum';
import { limpio } from 'src/testing/ficha-detalle';
import { FormacionIncarnumComponent } from './formacion-incarnum.component';

describe('FormacionIncarnumComponent', () => {
    let component: FormacionIncarnumComponent;
    let fixture: ComponentFixture<FormacionIncarnumComponent>;
    const elemento = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const boton = (texto: string, dentro: ParentNode = elemento()): HTMLButtonElement =>
        Array.from(dentro.querySelectorAll<HTMLButtonElement>('button')).find((b) => limpio(b) === texto || limpio(b) === `${texto} arrow_forward`)!;
    const filaChakra = (nombre: string): HTMLTableRowElement =>
        Array.from(elemento().querySelectorAll<HTMLTableRowElement>('.formacion-chakras tbody tr')).find((tr) => limpio(tr.cells[0]) === nombre)!;

    const yelmo = normalizarFusion(fusionApi());
    const sandalias = normalizarFusion(fusionApi({ Id: 283, Nombre: 'Sandalias cerúleas', Descriptores: [], Chakras: [
        { Id: 35, Nombre: 'Pies', Ocupa: true, Vinculo: true },
    ] }));
    const maligna = normalizarFusion(fusionApi({
        Id: 290, Nombre: 'Guanteletes de la Guerra de la Sangre',
        Descriptores: [{ Id: 9, Nombre: 'Maligno', Actitud: { Id: 5, Nombre: 'Maligno' } }],
        Chakras: [{ Id: 36, Nombre: 'Manos', Ocupa: true, Vinculo: true }],
    }));
    const chakras = [
        normalizarChakraDetalle(chakraApi()),
        normalizarChakraDetalle(chakraApi({ Id: 35, Nombre: 'Pies', Orden: 2 })),
        normalizarChakraDetalle(chakraApi({ Id: 36, Nombre: 'Manos', Orden: 3 })),
    ];

    function bloque() {
        return calcularIncarnumBorrador({
            clases: [{ clase: { Id: 405, Nombre: 'Encarnado', Moldeado: normalizarClaseMoldeado(moldeadoEncarnadoApi()) } as Clase, nombre: 'Encarnado', nivel: 5 }],
            dotes: [{ dote: { Id: 1087, Nombre: 'Dureza azur', Incarnum: normalizarDoteIncarnum({ Esencia_reserva: 1, Receptaculo: true }) } as Dote, idExtra: 0 }],
            raciales: [],
            especiales: [],
            puntuaciones: { constitucion: 14, sabiduria: 15 },
            nivelPersonaje: 5,
            capacidad: [normalizarCapacidadEsencia({ Nivel_minimo: 1, Nivel_maximo: 5, Capacidad: 1 })],
        });
    }

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            declarations: [FormacionIncarnumComponent, ...FICHA_DETALLE_COMPONENTES, ...CREACION_MARCO_COMPONENTES],
            schemas: [NO_ERRORS_SCHEMA],
        }).compileComponents();
        fixture = TestBed.createComponent(FormacionIncarnumComponent);
        component = fixture.componentInstance;
        component.bloque = bloque();
        component.fusiones = [yelmo, sandalias, maligna];
        component.chakras = chakras;
        component.alineamiento = { actitudes: [2, 4], descriptoresSinAlineamiento: [] };
        component.ngOnChanges();
        fixture.detectChanges();
    });

    it('enseña la lista de su clase, sin las que su alineamiento no deja, y sus chakras con los receptáculos', () => {
        expect(limpio(elemento().querySelector('.formacion-lista .ficha-titulo'))).toBe('Lista de Encarnado (2)');
        expect(limpio(elemento().querySelector('.formacion-lista'))).not.toContain('Guanteletes de la Guerra de la Sangre');
        expect(Array.from(elemento().querySelectorAll('.formacion-chakras tbody tr')).map((tr) => limpio((tr as HTMLTableRowElement).cells[0])))
            .toEqual(['Corona', 'Pies', 'Dote']);
        expect(component.franja.map((d) => [d.etiqueta, d.valor, d.detalle])).toEqual([
            ['Crisoles moldeados', 0, 'de 4'],
            ['Vínculos', 0, 'de 1 · corona, pies o manos'],
            ['Esencia repartida', 0, 'de 6'],
            ['Capacidad', 1, '2 en crisoles de Encarnado · 1 en dotes'],
        ]);
    });

    it('moldea, vincula y reparte la esencia con los límites, y emite la formación al continuar', () => {
        boton('Moldear').click();
        fixture.detectChanges();
        expect(limpio(filaChakra('Corona').cells[1])).toBe('Yelmo de cristal');

        boton('Vincular', filaChakra('Corona')).click();
        fixture.detectChanges();
        expect(boton('Vinculada', filaChakra('Corona')).getAttribute('aria-pressed')).toBe('true');

        const mas = (nombre: string) => boton('+', filaChakra(nombre));
        mas('Corona').click();
        mas('Corona').click();
        fixture.detectChanges();
        expect(limpio(filaChakra('Corona').querySelector('.formacion-cifra'))).toBe('2');
        expect(mas('Corona').disabled).withContext('capacidad 2').toBeTrue();

        mas('Dote').click();
        fixture.detectChanges();
        const emitido = spyOn(component.confirmar, 'emit');
        boton('Continuar: Equipo').click();
        expect(emitido).toHaveBeenCalledWith({
            fusiones: [{ idFusion: 284, idClase: 405, idChakra: 34, idChakraVinculo: 34, esencia: 2 }],
            receptaculos: [{ tipo: 'dote', id: 1087, esencia: 1 }],
        });
    });

    it('con un solo vínculo, el segundo no se puede; quitar una fusión libera su chakra', () => {
        component.formacion = {
            fusiones: [
                { idFusion: 284, idClase: 405, idChakra: 34, idChakraVinculo: 34, esencia: 0 },
                { idFusion: 283, idClase: 405, idChakra: 35, idChakraVinculo: null, esencia: 0 },
            ],
            receptaculos: [],
        };
        component.ngOnChanges();
        fixture.detectChanges();
        expect(boton('Vincular', filaChakra('Pies')).disabled).toBeTrue();

        component.quitar(284);
        fixture.detectChanges();
        expect(limpio(filaChakra('Corona').cells[1])).toBe('Libre');
    });

    it('el totemista 11 vincula una fusión a la vez a su chakra y al tótem, y la quita de uno sin perder el otro', () => {
        const totem = normalizarChakraDetalle(chakraApi({ Id: 44, Nombre: 'Tótem', Orden: 11 }));
        const sandaliasTotem = normalizarFusion(fusionApi({ Id: 283, Nombre: 'Sandalias cerúleas', Descriptores: [], Clases: [{ Id: 407, Nombre: 'Totemista' }],
            Chakras: [{ Id: 35, Nombre: 'Pies', Ocupa: true, Vinculo: true }, { Id: 44, Nombre: 'Tótem', Ocupa: false, Vinculo: true }] }));
        const totemista = { Id: 407, Nombre: 'Totemista', Moldeado: normalizarClaseMoldeado({
            ...moldeadoEncarnadoApi(), Limitado_por_alineamiento: false,
            Niveles: [{ Nivel: 1, Fusiones: 4, Esencia: 5, Vinculos: 2 }],
            Chakras: [{ Id: 35, Nombre: 'Pies', Nivel: 1 }, { Id: 44, Nombre: 'Tótem', Nivel: 1 }],
            Doble_vinculo: [{ Nivel: 11, Chakra: { Id: 44, Nombre: 'Tótem' } }],
        }) } as Clase;
        component.bloque = calcularIncarnumBorrador({
            clases: [{ clase: totemista, nombre: 'Totemista', nivel: 11 }], dotes: [], raciales: [], especiales: [],
            puntuaciones: { constitucion: 14, sabiduria: 15 }, nivelPersonaje: 11,
            capacidad: [normalizarCapacidadEsencia({ Nivel_minimo: 1, Nivel_maximo: 20, Capacidad: 2 })],
        });
        component.fusiones = [sandaliasTotem];
        component.chakras = [chakras[1], totem];
        component.formacion = { fusiones: [{ idFusion: 283, idClase: 407, idChakra: 35, idChakraVinculo: 35, esencia: 0 }], receptaculos: [] };
        component.ngOnChanges();
        fixture.detectChanges();

        boton('Vincular a Tótem', filaChakra('Pies')).click();
        fixture.detectChanges();
        expect(component.formacion.fusiones[0]).toEqual(jasmine.objectContaining({ idChakraVinculo: 35, idChakraSegundoVinculo: 44 }));
        expect(boton('Vinculada a Tótem', filaChakra('Pies')).getAttribute('aria-pressed')).toBe('true');
        expect(component.franja.find((d) => d.etiqueta === 'Vínculos')?.valor).toBe(2);

        boton('Vinculada', filaChakra('Pies')).click();
        fixture.detectChanges();
        expect(component.formacion.fusiones[0]).toEqual(jasmine.objectContaining({ idChakraVinculo: 44, idChakraSegundoVinculo: null }));
        const emitido = spyOn(component.confirmar, 'emit');
        boton('Continuar: Equipo').click();
        expect(emitido).toHaveBeenCalledWith({
            fusiones: [{ idFusion: 283, idClase: 407, idChakra: 35, idChakraVinculo: 44, esencia: 0 }], receptaculos: [],
        });
    });

    it('con Chakra doble, el chakra admite otro crisol: una fila por crisol y otra libre', () => {
        const otras = normalizarFusion(fusionApi({ Id: 285, Nombre: 'Sandalias de las nubes', Descriptores: [], Chakras: [
            { Id: 35, Nombre: 'Pies', Ocupa: true, Vinculo: true },
        ] }));
        component.bloque = { ...component.bloque!, chakrasDobles: [{ chakra: { id: 35, nombre: 'Pies', nombreOriginal: null, traducido: false }, dote: { id: 1, nombre: 'Chakra doble' }, fusiones: 2 }] };
        component.fusiones = [yelmo, sandalias, otras];
        component.formacion = { fusiones: [{ idFusion: 283, idClase: 405, idChakra: 35, esencia: 0 }], receptaculos: [] };
        component.ngOnChanges();
        fixture.detectChanges();
        const pies = component.filasChakras.filter((f) => f.idChakra === 35);
        expect(pies.map((f) => f.fusion?.Nombre ?? 'Libre')).toEqual(['Sandalias cerúleas', 'Libre']);
        expect(component.filasLista.find((f) => f.fusion.Id === 285)?.opciones).toEqual([{ idChakra: 35, nombre: 'Pies' }]);
    });

    it('enseña el error de la API y lo señala en su fila; saltar el paso lo dice', () => {
        component.formacion = { fusiones: [{ idFusion: 284, idClase: 405, idChakra: 34, esencia: 0 }], receptaculos: [] };
        component.errorApi = { code: 'capacidad_superada', field: 'incarnum.fusiones[0].esencia', mensaje: 'Yelmo de cristal admite como mucho 2 de esencia.' };
        component.ngOnChanges();
        fixture.detectChanges();
        expect(limpio(elemento().querySelector('.bloque-error'))).toContain('Yelmo de cristal admite como mucho 2 de esencia.');
        expect(filaChakra('Corona').classList).toContain('formacion-fila--error');

        const saltar = spyOn(component.saltar, 'emit');
        boton('Saltar este paso').click();
        expect(saltar).toHaveBeenCalled();
    });

    it('un racial que moldea como una clase tiene su lista y su fusión va con idRacial; sin Constitución no ofrece sus chakras', () => {
        const moldeado = normalizarRacialMoldeado({
            Lista: { Id: 405, Nombre: 'Encarnado' }, Caracteristica_cd: { Id: 3, Nombre: 'Constitución' },
            Caracteristica_fusiones: { Id: 3, Nombre: 'Constitución' }, Limitado_por_alineamiento: false,
            Filas: [{ Categoria_edad: null, Fusiones: 1, Vinculos: 1, Esencia: 1, Nivel_moldeador: 4, Capacidad: 2,
                Chakras: [{ Id: 34, Nombre: 'Corona', Capacidad_bono: 0 }] }],
        });
        const entrada = {
            clases: [], dotes: [], especiales: [], puntuaciones: { constitucion: 14 }, nivelPersonaje: 4,
            raciales: [{ id: 36120, nombre: 'Crisoles del dragón', esencia: null, moldeado }],
            capacidad: [normalizarCapacidadEsencia({ Nivel_minimo: 1, Nivel_maximo: 5, Capacidad: 1 })],
        };
        component.bloque = calcularIncarnumBorrador(entrada);
        component.ngOnChanges();
        fixture.detectChanges();
        expect(component.listas.map((l) => [l.clave, l.titulo])).toEqual([['racial:36120', 'Lista de Encarnado (Crisoles del dragón)']]);
        boton('Moldear').click();
        fixture.detectChanges();
        const emitido = spyOn(component.confirmar, 'emit');
        component.continuar();
        expect(emitido).toHaveBeenCalledWith({
            fusiones: [{ idFusion: 284, idClase: null, idRacial: 36120, idChakra: 34, idChakraVinculo: null, esencia: 0 }],
            receptaculos: [],
        });
        // Sin Constitución, la Corona (si la pidiera) no se ofrece.
        component.bloque = calcularIncarnumBorrador({
            ...entrada, sinConstitucion: true, chakrasConConstitucion: [{ id: 34, nombre: 'Corona', nombreOriginal: null, traducido: false }],
        });
        component.formacion = { fusiones: [], receptaculos: [] };
        component.ngOnChanges();
        expect([component.filasLista[0].opciones, component.filasLista[0].motivo]).toEqual([[], 'Sin Constitución no tiene su chakra.']);
        expect(component.filasChakras.map((f) => f.nombre)).not.toContain('Corona');
    });
});
