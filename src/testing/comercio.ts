import { ConsultaEncargo, DatosDelMaster, DetalleMercancia, Encargo, FilaMercancia, PaginaMercancia, PoblacionDetalle, PoblacionesCampana } from 'src/app/interfaces/comercio';

/** Una población con herrería (corriente) y casa del mago (mágico), para las pruebas de las tiendas. */
export function crearPoblacion(cambios: Partial<PoblacionDetalle> = {}): PoblacionDetalle {
    return {
        id: 3, idCampana: 7, nombre: 'Puerto Alto', visible: true, grupo: true, revision: 5, dia: 7,
        datos: { tamano: 'Ciudad grande', habitantes: 10000, puerto: true, conjurosSeguros: 6, razas: ['humana'], dineroAOjo: 'de sobra' },
        tiendas: [
            { clave: 'mago', nombre: 'Casa del mago', establecimientos: 1, magicas: 2, corrientes: 0 },
            { clave: 'herreria', nombre: 'Herrería', establecimientos: 4, magicas: 0, corrientes: 30 },
        ],
        master: null, ...cambios,
    };
}

export function crearDatosDelMaster(cambios: Partial<DatosDelMaster> = {}): DatosDelMaster {
    return {
        limitePo: 40000, dinero: { total: 1000, disponible: 400 }, mezcla: 'integrada', razas: [{ raza: 'humana', cuantos: 9000 }], centrosDePoder: [],
        condestable: '', guardias: 0, milicia: 0, gente: [], lanzan: [], crean: [], semilla: 'abc', manuales: [1], sobra: ['armas'], falta: [], malditos: 5,
        tiradas: { huecos: 0, demasiadoCaras: 0 }, ultimoPaso: null, ...cambios,
    };
}

/** Lo que hace una pieza a la venta, sin nada que decir. */
export const DETALLE_VACIO: DetalleMercancia = {
    encantamientos: [], material: null, tamano: null, conjuro: null, arma: null, armadura: null, municion: null, fortificacion: null,
};

export function crearFila(cambios: Partial<FilaMercancia> = {}): FilaMercancia {
    return {
        ids: ['arma:12'], seCompraCon: 'piezas', pieza: { tipo: 'arma', id: 12 }, detalle: null, nombre: 'Espada larga', precio: 15, manuales: [], peso: null, tiendas: ['herreria'], magica: false, unidades: 10,
        nueva: false, precioOriginal: null, notas: [], maldita: null, seVaElDia: null, ...cambios,
    };
}

export function crearPagina(mercancia: FilaMercancia[], total = mercancia.length): PaginaMercancia {
    const { id, idCampana, nombre, visible, grupo, revision, dia, tiendas } = crearPoblacion();
    return { id, idCampana, nombre, visible, grupo, revision, dia, tiendas, total, mercancia };
}

export function crearPoblaciones(cambios: Partial<PoblacionesCampana> = {}): PoblacionesCampana {
    return {
        idCampana: 7, dia: 7, puedeCambiarlas: true, permitirTiendaGeneral: true, poblaciones: [
            { id: 3, nombre: 'Puerto Alto', tamano: 'Ciudad grande', habitantes: 13795, puerto: true, limitePo: 40000, visible: true, grupo: true, revision: 5 },
            { id: 4, nombre: 'Cruce Viejo', tamano: 'Aldea', habitantes: 420, puerto: false, limitePo: 200, visible: false, grupo: false, revision: 1 },
        ], ...cambios,
    };
}

export function crearEncargo(cambios: Partial<Encargo> = {}): Encargo {
    return {
        id: 9, quien: 'poblacion', que: 'mejora', nombre: 'Espada larga +1', idPersonajeEquipo: 33, idPoblacion: 3, lugar: 'Puerto Alto', po: 2000, px: 0, dias: 2,
        diaEntrega: 9, enCurso: true, faltan: 2, listo: false, personaje: null, ...cambios,
    };
}

/** Una mejora que en la población hacen por 2.000 po y que él podría hacer por 1.000 po y 80 PX. */
export function crearConsultaEncargo(cambios: Partial<ConsultaEncargo> = {}): ConsultaEncargo {
    return {
        que: 'mejora', nombre: 'Espada larga +1', dia: 7, precio: 2000, desglose: { queda: 2315, yaVale: 315 },
        poblacion: { puede: true, motivos: [], po: 2000, px: 0, dias: 2, diaEntrega: 9, loHace: null },
        personaje: {
            puede: true, motivos: [], po: 1000, px: 80, dias: 2, diaEntrega: 9, desglose: { materiales: 1000, piezaSinMagia: 0, ayuda: 0 }, aComprobar: null,
            requisitos: [
                { que: 'dote', nombre: 'Fabricar armas y armaduras mágicas', cumple: true, tiene: '', noBajaDe: null, conAyuda: false },
                { que: 'px', nombre: '80 PX sin bajar de nivel', cumple: true, tiene: '10080', noBajaDe: 10000, conAyuda: false },
            ],
        },
        reglasIgnoradas: [], ...cambios,
    };
}
