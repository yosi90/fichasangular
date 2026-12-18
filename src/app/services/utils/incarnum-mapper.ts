import {
    CapacidadEsencia,
    Chakra,
    ChakraDetalle,
    ClaseCapacidadExtra,
    ClaseHabilidadPorAlineamiento,
    ClaseMoldeado,
    ClaseMoldeadoCapacidad,
    ClaseMoldeadoChakra,
    DoteIncarnum,
    EsenciaRasgo,
    Fusion,
    MoldeadoCabecera,
    NombreTraducible,
    PersonajeIncarnum,
    PersonajeIncarnumCd,
    PersonajeIncarnumModificadorCapacidad,
    PersonajeIncarnumRef,
    RacialMoldeado,
    SustitucionMoldeado,
} from 'src/app/interfaces/incarnum';
import { PersonajeProgresionMoldeadorDto } from 'src/app/interfaces/personajes-api';
import { normalizeManualApi } from './manual-mapper';
import { idNombre, idNombreFicha, idNombres, toArray, toBoolean, toInt, toNullableText, toNumberOrNull, toText } from './normalizacion';

/*
 * Los mappers de Magic of Incarnum (`docs/publica/INCARNUM.md`). Las cachés nuevas (`Fusiones`, `Chakras`) y los
 * bloques del incarnum de las demás guardan lo que da la API con la forma de su respuesta HTTP
 * (`docs/publica/CACHES_DETALLE_FRONT.md`): no hay productores antiguos, así que un solo mapper sirve para las dos. En la
 * RTDB una clave a `null` no está: «no está» se lee como `null` o lista vacía.
 */

/** Una referencia que siempre tiene valor: la de la API o, si no trae ni id ni nombre, la vacía. */
function idNombreOVacio(raw: unknown): { Id: number; Nombre: string; } {
    return idNombre(raw, { filtro: 'conIdONombre' }) ?? { Id: 0, Nombre: '' };
}

export function normalizarNombreTraducible(raw: any): NombreTraducible {
    return {
        Id: toInt(raw?.Id),
        Nombre: toText(raw?.Nombre).trim(),
        Nombre_original: toNullableText(raw?.Nombre_original),
        Traducido: toBoolean(raw?.Traducido),
    };
}

export function nombreTraducibleONulo(raw: any): NombreTraducible | null {
    return raw && typeof raw === 'object' && toInt(raw?.Id) > 0 ? normalizarNombreTraducible(raw) : null;
}

export function normalizarChakra(raw: any): Chakra {
    const categoria = nombreTraducibleONulo(raw?.Categoria);
    return {
        ...normalizarNombreTraducible(raw),
        Categoria: categoria ? { ...categoria, Orden: toInt(raw?.Categoria?.Orden) } : null,
        Ranura: idNombre(raw?.Ranura),
        Orden: toInt(raw?.Orden),
        Descripcion: toNullableText(raw?.Descripcion),
        // Sin el campo (la caché de antes de la versión 2), del libro: los once lo son.
        Oficial: toBoolean(raw?.Oficial, true),
        // Sin el campo (la caché de antes de la versión 3), no.
        Requiere_constitucion: toBoolean(raw?.Requiere_constitucion),
    };
}

export function normalizarChakraDetalle(raw: any): ChakraDetalle {
    return {
        ...normalizarChakra(raw),
        Fusiones: toArray(raw?.Fusiones).map((fusion: any) => ({
            ...normalizarNombreTraducible(fusion),
            Ocupa: toBoolean(fusion?.Ocupa),
            Vinculo: toBoolean(fusion?.Vinculo),
        })).filter((fusion) => fusion.Id > 0),
        Clases: toArray(raw?.Clases).map((clase: any) => ({ ...idNombreOVacio(clase), Nivel: toInt(clase?.Nivel) }))
            .filter((clase) => clase.Id > 0),
    };
}

export function normalizarFusion(raw: any): Fusion {
    const salvacion = raw?.Salvacion && typeof raw.Salvacion === 'object'
        ? { Tipo: toNullableText(raw.Salvacion.Tipo), Efecto: toNullableText(raw.Salvacion.Efecto) }
        : null;
    return {
        ...normalizarNombreTraducible(raw),
        Descripcion: toNullableText(raw?.Descripcion),
        Efecto_basico: toNullableText(raw?.Efecto_basico),
        Efecto_esencia: toNullableText(raw?.Efecto_esencia),
        Origen_descripcion: toNullableText(raw?.Origen_descripcion),
        Salvacion: salvacion && (salvacion.Tipo || salvacion.Efecto) ? salvacion : null,
        Alineado_portador: toBoolean(raw?.Alineado_portador),
        Manual: normalizeManualApi(raw?.Manual),
        Oficial: toBoolean(raw?.Oficial, true),
        Clases: idNombres(raw?.Clases),
        Descriptores: toArray(raw?.Descriptores).map((descriptor: any) => ({
            ...idNombreOVacio(descriptor),
            Actitud: idNombre(descriptor?.Actitud),
        })).filter((descriptor) => descriptor.Id > 0),
        Chakras: toArray(raw?.Chakras).map((chakra: any) => ({
            ...normalizarNombreTraducible(chakra),
            Ocupa: toBoolean(chakra?.Ocupa),
            Vinculo: toBoolean(chakra?.Vinculo),
            Efecto_vinculo: toNullableText(chakra?.Efecto_vinculo),
        })).filter((chakra) => chakra.Id > 0),
        // La resistencia a la energía que da (tanda 8y, caché `fusiones` 2).
        Resistencias_energia: toArray(raw?.Resistencias_energia).map((fila: any) => ({
            Id_tipo: toInt(fila?.Id_tipo),
            Tipo: toText(fila?.Tipo),
            Valor_base: Math.max(0, toInt(fila?.Valor_base)),
            Por_esencia: Math.max(0, toInt(fila?.Por_esencia)),
            Id_actitud: toInt(fila?.Id_actitud) > 0 ? toInt(fila.Id_actitud) : null,
            Actitud: toNullableText(fila?.Actitud),
            // Con un chakra, solo vinculada a él (las garras de kruthik, a los hombros; E2 de la revisión del máster de la 8y).
            Id_chakra: toInt(fila?.Id_chakra) > 0 ? toInt(fila.Id_chakra) : null,
            Chakra: toNullableText(fila?.Chakra),
        })).filter((fila) => fila.Id_tipo > 0),
    };
}

export function normalizarCapacidadEsencia(raw: any): CapacidadEsencia {
    return {
        Nivel_minimo: toInt(raw?.Nivel_minimo),
        Nivel_maximo: toNumberOrNull(raw?.Nivel_maximo),
        Capacidad: toInt(raw?.Capacidad),
        Incremento_cada: toNumberOrNull(raw?.Incremento_cada),
    };
}

/** Filas «desde el nivel N, +B (en un chakra)» del moldeado (`Capacidad`, `Nivel_moldeador_chakras`), por nivel. */
function filasBonificadorChakra(raw: any): ClaseMoldeadoCapacidad[] {
    return toArray(raw).map((fila: any) => ({
        Nivel: toInt(fila?.Nivel),
        Bonificador: toInt(fila?.Bonificador),
        Chakra: nombreTraducibleONulo(fila?.Chakra),
    })).sort((a, b) => a.Nivel - b.Nivel);
}

/** Cómo moldea (`MoldeadoCabecera`), igual en el `Moldeado` de una clase y en el de un nivel de sustitución. */
function normalizarMoldeadoCabecera(raw: any): MoldeadoCabecera {
    return {
        Divisor_nivel_moldeador: Math.max(1, toInt(raw?.Divisor_nivel_moldeador, 1)),
        Caracteristica_cd: idNombre(raw?.Caracteristica_cd),
        Caracteristica_fusiones: idNombre(raw?.Caracteristica_fusiones),
        Limitado_por_alineamiento: toBoolean(raw?.Limitado_por_alineamiento),
    };
}

/**
 * Unos chakras con el nivel desde el que se abren: los de `Moldeado.Chakras` y los que una clase abre para todas sus clases
 * moldeadoras (`Clase.Chakras_abiertos`; sin el campo, la caché de antes de la versión 36, ninguno).
 */
export function normalizarChakrasConNivel(raw: any): ClaseMoldeadoChakra[] {
    return toArray(raw).map((chakra: any) => ({ ...normalizarNombreTraducible(chakra), Nivel: toInt(chakra?.Nivel) }))
        .filter((chakra) => chakra.Id > 0);
}

/**
 * La capacidad de más de una clase (`Clase.Capacidad_extra`): sin el campo (la caché de antes de la versión 37), ninguna;
 * sin objetivo o con más de uno, la fila no vale.
 */
export function normalizarCapacidadExtra(raw: any): ClaseCapacidadExtra[] {
    return toArray(raw).map((x: any): ClaseCapacidadExtra => ({
        Nivel: toInt(x?.Nivel),
        Bono: toInt(x?.Bono),
        Chakra: nombreTraducibleONulo(x?.Chakra),
        Descriptor: idNombre(x?.Descriptor),
        Dote: idNombre(x?.Dote),
    })).filter((x) => x.Nivel > 0 && x.Bono > 0 && [x.Chakra, x.Descriptor, x.Dote].filter((o) => !!o).length === 1);
}

/** `Moldeado` de una clase, o `null` si no moldea fusiones. */
export function normalizarClaseMoldeado(raw: any): ClaseMoldeado | null {
    if (!raw || typeof raw !== 'object')
        return null;
    return {
        // Sin el campo (la caché de antes de la versión 38) o sin id, la suya.
        Lista: toInt(raw?.Lista?.Id) > 0 ? idNombreOVacio(raw.Lista) : null,
        ...normalizarMoldeadoCabecera(raw),
        Niveles: toArray(raw?.Niveles).map((nivel: any) => ({
            Nivel: toInt(nivel?.Nivel),
            Fusiones: toInt(nivel?.Fusiones),
            Esencia: toInt(nivel?.Esencia),
            Vinculos: toInt(nivel?.Vinculos),
        })).filter((nivel) => nivel.Nivel > 0).sort((a, b) => a.Nivel - b.Nivel),
        Chakras: normalizarChakrasConNivel(raw?.Chakras),
        Capacidad: filasBonificadorChakra(raw?.Capacidad),
        Nivel_moldeador_chakras: filasBonificadorChakra(raw?.Nivel_moldeador_chakras)
            .filter((fila): fila is ClaseMoldeado['Nivel_moldeador_chakras'][number] => !!fila.Chakra),
        // Sin el campo (la caché de antes de la versión 31), ninguno.
        Doble_vinculo: toArray(raw?.Doble_vinculo)
            .map((fila: any) => ({ Nivel: toInt(fila?.Nivel), Chakra: nombreTraducibleONulo(fila?.Chakra) }))
            .filter((fila): fila is ClaseMoldeado['Doble_vinculo'][number] => !!fila.Chakra)
            .sort((a, b) => a.Nivel - b.Nivel),
        Fusiones: toArray(raw?.Fusiones).map(normalizarNombreTraducible).filter((fusion) => fusion.Id > 0),
    };
}

/**
 * `Moldeado` de un racial que moldea como una clase (el dragón de incarnum, el gigante totémico), o `null` si no moldea (o
 * la caché de antes de la versión 40 de razas y 25 de monstruos, sin el campo). La fila de todas, la primera.
 */
export function normalizarRacialMoldeado(raw: any): RacialMoldeado | null {
    if (!raw || typeof raw !== 'object' || toInt(raw?.Lista?.Id) <= 0)
        return null;
    // La cabecera, la de una clase sin divisor: el nivel de moldeador sale de la fila (o de sus DG raciales).
    const { Divisor_nivel_moldeador, ...cabecera } = normalizarMoldeadoCabecera(raw);
    return {
        Lista: idNombreOVacio(raw.Lista),
        ...cabecera,
        Filas: toArray(raw?.Filas).map((fila: any) => ({
            Categoria_edad: idNombre(fila?.Categoria_edad),
            Fusiones: toInt(fila?.Fusiones),
            Vinculos: toInt(fila?.Vinculos),
            Esencia: toInt(fila?.Esencia),
            Nivel_moldeador: toNumberOrNull(fila?.Nivel_moldeador),
            Capacidad: toNumberOrNull(fila?.Capacidad),
            Chakras: toArray(fila?.Chakras)
                .map((chakra: any) => ({ ...normalizarNombreTraducible(chakra), Capacidad_bono: toInt(chakra?.Capacidad_bono) }))
                .filter((chakra) => chakra.Id > 0),
        })),
    };
}

/** `Moldeado` de un nivel de sustitución (el monje skarn de 10.º), o `null` si no da. */
export function normalizarSustitucionMoldeado(raw: any): SustitucionMoldeado | null {
    if (!raw || typeof raw !== 'object' || toInt(raw?.Lista?.Id) <= 0)
        return null;
    return {
        Lista: idNombreOVacio(raw.Lista),
        ...normalizarMoldeadoCabecera(raw),
        Fusiones: toInt(raw?.Fusiones),
        Esencia: toInt(raw?.Esencia),
        Vinculos: toInt(raw?.Vinculos),
        Chakras: toArray(raw?.Chakras).map(normalizarNombreTraducible).filter((chakra) => chakra.Id > 0),
    };
}

export function normalizarHabilidadesPorAlineamiento(raw: any): ClaseHabilidadPorAlineamiento[] {
    return toArray(raw).map((item: any) => ({
        Id_habilidad: toInt(item?.Id_habilidad),
        Habilidad: toText(item?.Habilidad).trim(),
        Id_extra: toNumberOrNull(item?.Id_extra),
        Extra: toNullableText(item?.Extra),
        Alineamiento: idNombreOVacio(item?.Alineamiento),
    })).filter((item) => item.Id_habilidad > 0 && item.Alineamiento.Id > 0);
}

/** `Incarnum` de una dote; sin el bloque (las dotes de una raza, un borrador de la web), nada de incarnum. */
export function normalizarDoteIncarnum(raw: any): DoteIncarnum | null {
    if (!raw || typeof raw !== 'object')
        return null;
    const capacidad = raw?.Capacidad && typeof raw.Capacidad === 'object'
        ? {
            Bono: toInt(raw.Capacidad.Bono),
            Ambito: (toText(raw.Capacidad.Ambito) === 'dotes' ? 'dotes' : 'fusiones') as 'fusiones' | 'dotes',
            Tope_constitucion: toBoolean(raw.Capacidad.Tope_constitucion),
        }
        : null;
    return {
        Esencia_reserva: toInt(raw?.Esencia_reserva),
        Esencia_reserva_moldeador: toNumberOrNull(raw?.Esencia_reserva_moldeador),
        Receptaculo: toBoolean(raw?.Receptaculo),
        Capacidad: capacidad,
        Abre_chakra: toBoolean(raw?.Abre_chakra),
        Fusiones_en_chakra: toInt(raw?.Fusiones_en_chakra) > 1 ? toInt(raw.Fusiones_en_chakra) : null,
        Divisor_nivel_moldeador: toNumberOrNull(raw?.Divisor_nivel_moldeador),
        Caracteristica_cd_fusion: idNombre(raw?.Caracteristica_cd_fusion),
        Sustituye_caracteristica: idNombre(raw?.Sustituye_caracteristica?.De) && idNombre(raw?.Sustituye_caracteristica?.Por)
            ? { De: idNombre(raw.Sustituye_caracteristica.De)!, Por: idNombre(raw.Sustituye_caracteristica.Por)! }
            : null,
        Pg_por_esencia: toInt(raw?.Pg_por_esencia),
        Pg_por_dote: toInt(raw?.Pg_por_dote?.Valor) !== 0 && idNombre(raw?.Pg_por_dote?.Tipo)
            ? { Valor: toInt(raw.Pg_por_dote.Valor), Tipo: idNombre(raw.Pg_por_dote.Tipo)! }
            : null,
        Descriptores_sin_alineamiento: idNombres(raw?.Descriptores_sin_alineamiento),
    };
}

/** `Esencia` de un racial o un especial; sin ella (o a cero, sin receptáculo y sin bonos por fusiones), `null`. */
export function normalizarEsenciaRasgo(raw: any): EsenciaRasgo | null {
    if (!raw || typeof raw !== 'object')
        return null;
    const esencia: EsenciaRasgo = {
        Reserva: toInt(raw?.Reserva),
        Receptaculo: toBoolean(raw?.Receptaculo),
        // Sin el campo (los raciales; la caché de antes de la versión 11 de especiales y 38 de clases), la de la tabla.
        Capacidad_divisor_nivel_clase: toInt(raw?.Capacidad_divisor_nivel_clase) >= 1 ? toInt(raw.Capacidad_divisor_nivel_clase) : null,
        Habilidades_por_fusiones: toArray(raw?.Habilidades_por_fusiones).map((h: any) => ({
            Habilidad: toText(h?.Habilidad).trim(),
            Ids_habilidad: toArray(h?.Ids_habilidad).map((id: any) => toInt(id)).filter((id: number) => id > 0),
            Bono: toInt(h?.Bono),
            Fusiones_por_punto: Math.max(1, toInt(h?.Fusiones_por_punto, 1)),
        })).filter((h) => h.Ids_habilidad.length > 0),
    };
    return esencia.Reserva > 0 || esencia.Receptaculo || esencia.Habilidades_por_fusiones.length > 0 ? esencia : null;
}

function refFicha(raw: any): PersonajeIncarnumRef {
    return {
        id: toInt(raw?.id),
        nombre: toText(raw?.nombre).trim(),
        nombreOriginal: toNullableText(raw?.nombreOriginal),
        traducido: toBoolean(raw?.traducido),
    };
}

function refFichaONula(raw: any): PersonajeIncarnumRef | null {
    return raw && typeof raw === 'object' && toInt(raw?.id) > 0 ? refFicha(raw) : null;
}

function cdFicha(raw: any): PersonajeIncarnumCd | null {
    return raw && typeof raw === 'object'
        ? { base: toInt(raw.base), caracteristica: toText(raw.caracteristica).trim(), modificador: toInt(raw.modificador) }
        : null;
}

/**
 * `progresionMoldeador` de la ficha o del alta: sus selecciones con los ids como enteros, sin las incompletas (sin el campo,
 * ninguna).
 */
export function normalizarProgresionMoldeador(raw: any): PersonajeProgresionMoldeadorDto {
    return {
        selecciones: toArray(raw?.selecciones)
            .map((s: any) => ({
                idClaseAplicada: toInt(s?.idClaseAplicada),
                nivelClaseAplicado: toInt(s?.nivelClaseAplicado),
                idClaseObjetivo: toInt(s?.idClaseObjetivo),
            }))
            .filter((s) => s.idClaseAplicada > 0 && s.nivelClaseAplicado > 0 && s.idClaseObjetivo > 0),
    };
}

/** Los ámbitos de `capacidad.modificadores`; uno que no conoce, `fusiones`. */
const AMBITOS_CAPACIDAD: PersonajeIncarnumModificadorCapacidad['ambito'][] = ['fusiones', 'dotes', 'chakra', 'descriptor', 'dote'];

/** `incarnum` de la ficha de la API (`PersonajeIncarnum`), o `null` si el personaje no tiene nada de incarnum. */
export function normalizarPersonajeIncarnum(raw: any): PersonajeIncarnum | null {
    if (!raw || typeof raw !== 'object')
        return null;
    const formacion = raw?.formacion && typeof raw.formacion === 'object'
        ? {
            fusiones: toArray(raw.formacion.fusiones).map((f: any) => ({
                fusion: refFicha(f?.fusion),
                clase: f?.clase && typeof f.clase === 'object' ? idNombreFicha(f.clase) : null,
                racial: f?.racial && typeof f.racial === 'object' ? idNombreFicha(f.racial) : null,
                chakra: refFicha(f?.chakra),
                vinculo: refFichaONula(f?.vinculo),
                segundoVinculo: refFichaONula(f?.segundoVinculo),
                ...(f?.actitud && typeof f.actitud === 'object' ? { actitud: idNombreFicha(f.actitud) } : {}),
                esencia: toInt(f?.esencia),
                capacidad: toInt(f?.capacidad),
                nivelMoldeador: toNumberOrNull(f?.nivelMoldeador),
                cd: toNumberOrNull(f?.cd),
            })),
            esenciaInvertida: toInt(raw.formacion.esenciaInvertida),
        }
        : null;
    return {
        nivelPersonaje: toInt(raw?.nivelPersonaje),
        reserva: {
            total: toInt(raw?.reserva?.total),
            desglose: toArray(raw?.reserva?.desglose).map((p: any) => ({
                tipo: toText(p?.tipo), origen: toText(p?.origen).trim(), valor: toInt(p?.valor),
            })),
        },
        capacidad: {
            basica: toInt(raw?.capacidad?.basica),
            modificadores: toArray(raw?.capacidad?.modificadores).map((m: any): PersonajeIncarnumModificadorCapacidad => {
                const ambito = AMBITOS_CAPACIDAD.find((a) => a === toText(m?.ambito)) ?? 'fusiones';
                const modificador: PersonajeIncarnumModificadorCapacidad = {
                    origen: toText(m?.origen).trim(), ambito, bono: toInt(m?.bono), tope: toNumberOrNull(m?.tope),
                };
                // La capacidad de más de una clase (desde la API 1.28.0): la clase y su objetivo.
                if (m?.clase)
                    modificador.clase = idNombreFicha(m.clase);
                if (ambito === 'chakra')
                    modificador.chakra = refFicha(m?.chakra);
                if (ambito === 'descriptor' || ambito === 'dote')
                    modificador[ambito] = idNombreFicha(m?.[ambito]);
                return modificador;
            }),
        },
        puedeMoldear: toBoolean(raw?.puedeMoldear),
        clases: toArray(raw?.clases).map((c: any) => ({
            id: toInt(c?.id),
            nombre: toText(c?.nombre).trim(),
            // Sin el campo (una ficha de antes de la API 1.30.0), una clase.
            origen: (toText(c?.origen) === 'racial' ? 'racial' : 'clase') as 'clase' | 'racial',
            categoriaEdad: c?.categoriaEdad && typeof c.categoriaEdad === 'object' ? idNombreFicha(c.categoriaEdad) : null,
            nivel: toInt(c?.nivel),
            // Sin el campo (una ficha de antes de la subtanda C), su nivel.
            nivelTabla: toInt(c?.nivelTabla ?? c?.nivel),
            nivelMoldeador: toInt(c?.nivelMoldeador),
            nivelMoldeadorChakras: toArray(c?.nivelMoldeadorChakras)
                .map((n: any) => ({ chakra: refFicha(n?.chakra), nivelMoldeador: toInt(n?.nivelMoldeador) })),
            fusionesTabla: toInt(c?.fusionesTabla),
            fusionesMaximas: toInt(c?.fusionesMaximas),
            caracteristicaFusiones: toNullableText(c?.caracteristicaFusiones),
            esencia: toInt(c?.esencia),
            vinculos: toInt(c?.vinculos),
            chakrasAbiertos: toArray(c?.chakrasAbiertos).map((ch: any) => ({ ...refFicha(ch), nivel: toInt(ch?.nivel) })),
            capacidadFusiones: toInt(c?.capacidadFusiones),
            capacidadChakras: toArray(c?.capacidadChakras).map((ch: any) => ({ chakra: refFicha(ch?.chakra), capacidad: toInt(ch?.capacidad) })),
            cd: cdFicha(c?.cd),
            limitadoPorAlineamiento: toBoolean(c?.limitadoPorAlineamiento),
            // Sin el campo (una ficha de antes de la tanda 3), su propia lista.
            lista: c?.lista && typeof c.lista === 'object' && toInt(c.lista.id) > 0
                ? idNombreFicha(c.lista)
                : { id: toInt(c?.id), nombre: toText(c?.nombre).trim() },
            chakrasDobleVinculo: toArray(c?.chakrasDobleVinculo).map(refFicha).filter((ch) => ch.id > 0),
            aumentos: toArray(c?.aumentos).map((a: any) => ({
                clase: idNombreFicha(a?.clase),
                nivel: toInt(a?.nivel),
                tipo: idNombreFicha(a?.tipo),
                subeTabla: toBoolean(a?.subeTabla),
                fusionesExtra: toInt(a?.fusionesExtra),
                vinculosExtra: toInt(a?.vinculosExtra),
            })),
        })),
        chakrasDeDotes: toArray(raw?.chakrasDeDotes).map((d: any) => ({ chakra: refFicha(d?.chakra), dote: idNombreFicha(d?.dote) })),
        chakrasDeClases: toArray(raw?.chakrasDeClases).map((d: any) => ({ chakra: refFicha(d?.chakra), clase: idNombreFicha(d?.clase) })),
        chakrasNoDisponibles: toArray(raw?.chakrasNoDisponibles).map(refFicha).filter((ch) => ch.id > 0),
        chakrasDobles: toArray(raw?.chakrasDobles).map((d: any) => ({
            chakra: refFicha(d?.chakra), dote: idNombreFicha(d?.dote), fusiones: Math.max(1, toInt(d?.fusiones, 1)),
        })),
        fusionesDeDotes: toArray(raw?.fusionesDeDotes).map((d: any) => ({
            fusion: refFicha(d?.fusion), dote: idNombreFicha(d?.dote), nivelMoldeador: toNumberOrNull(d?.nivelMoldeador), cd: cdFicha(d?.cd),
        })),
        puntosGolpe: toArray(raw?.puntosGolpe).map((p: any) => ({
            tipo: toText(p?.tipo), origen: toText(p?.origen).trim(), valor: toInt(p?.valor),
        })),
        bonosHabilidad: toArray(raw?.bonosHabilidad).map((b: any) => ({
            origen: toText(b?.origen).trim(),
            habilidad: toText(b?.habilidad).trim(),
            idsHabilidad: toArray(b?.idsHabilidad).map((id: any) => toInt(id)),
            bono: toInt(b?.bono),
            fusiones: toInt(b?.fusiones),
        })),
        receptaculos: toArray(raw?.receptaculos).map((r: any) => ({
            tipo: (['dote', 'racial', 'especial'].includes(toText(r?.tipo)) ? toText(r?.tipo) : 'dote') as 'dote' | 'racial' | 'especial',
            id: toInt(r?.id),
            nombre: toText(r?.nombre).trim(),
            capacidad: toInt(r?.capacidad),
            esencia: toInt(r?.esencia),
        })),
        formacion,
    };
}
