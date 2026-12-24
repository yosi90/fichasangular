import { of, throwError } from 'rxjs';
import { normalizarCatalogoDeLineas } from 'src/app/services/utils/linea-de-sangre-mapper';
import { lineaDeSangreApi } from 'src/testing/linea-de-sangre-api';
import { ListadoLineasDeSangreComponent } from './listado-lineas-de-sangre.component';

describe('ListadoLineasDeSangreComponent', () => {
    const fila = (id: number, origen: string, fuerza: string, plazos: number[], oficial = true) => {
        const { Linea_de_sangre: datos } = lineaDeSangreApi(id, 956, plazos, fuerza);
        return { ...datos, Origen: origen, Id: id, Nombre: `Línea de ${origen} (${fuerza})`, Oficial: oficial, Rasgos: [] };
    };
    const LINEAS = normalizarCatalogoDeLineas([
        fila(1, 'Titán', 'mayor', [3, 6, 12]), fila(2, 'Titán', 'menor', [12]), fila(3, 'Hada', 'intermedia', [6, 12]),
        fila(4, 'Casera', 'menor', [12], false),
    ]);
    const crear = (lineas: any) => new ListadoLineasDeSangreComponent({ detectChanges: () => undefined } as any, { getLineas: () => lineas } as any);
    const ids = (listado: ListadoLineasDeSangreComponent) => listado.lineasDS.data.map((f) => f.linea.Id);

    it('filtra por origen, fuerza, manual y nombre, y las homebrew solo si se piden', () => {
        const listado = crear(of(LINEAS));
        listado.cargar();
        expect(listado.fuerzas).toEqual(['Cualquiera', 'Menor', 'Intermedia', 'Mayor']);
        expect(ids(listado)).toEqual([1, 2, 3]);
        listado.defaultOrigen = 'Titán';
        listado.filtrar();
        expect(ids(listado)).toEqual([1, 2]);
        listado.defaultFuerza = 'Mayor';
        listado.filtrar();
        expect(ids(listado)).toEqual([1]);
        listado.limpiarFiltros();
        listado.buscar('hada');
        expect(ids(listado)).toEqual([3]);
        listado.limpiarFiltros();
        listado.alternarHomebrew();
        expect(ids(listado)).toEqual([1, 2, 3, 4]);
    });

    it('si la lectura falla enseña el error', () => {
        const listado = crear(throwError(() => new Error('caída')));
        listado.cargar();
        expect(listado.errorCarga).toBeTrue();
    });
});
