import {
    AplicacionMaterial,
    CambiosArmadura,
    CampoFichaBonificador,
    CategoriaObjeto,
    CifraFichaObjetivo,
    ConjuntoObjetosDetalle,
    EncantamientoDetalle,
    EquipoAura,
    EquipoCatalogos,
    EquipoObjetivoModificador,
    EquipoRef,
    EquipoTipoBonificador,
    EquipoTipoDano,
    EquipoTipoObjeto,
    MaterialDetalle,
    ModificadorEstructurado,
    MunicionDetalle,
    ObjetoDetalle,
    OrigenDescripcion,
    PiezaMaterial,
    ResultadoTirada,
    TablaTirada,
    TextoEquipo,
    ValoracionTirada,
} from 'src/app/interfaces/equipo';
import { normalizeManualOpcional } from 'src/app/services/utils/manual-mapper';
import { idNombre, idNombres, toArray, toBoolean, toNullableText, toNumber, toNumberOrNull, toText } from 'src/app/services/utils/normalizacion';

/*
 * Los mappers del modelo de objetos, equipo y armas (`docs/publica/endpoints/catalogos.md`, «Equipo»). Las cachés
 * nuevas de la RTDB copian la respuesta de la API tal cual, así que el mismo mapper vale para las dos.
 */

/** Las referencias de una lista, sin las que no vienen. */
export function normalizeEquipoRefs(raw: any): EquipoRef[] {
    return idNombres(raw, { filtro: 'conIdONombre' });
}

/** Los tipos de daño de `GET /equipo/catalogos`, con su `Energia`. */
export function normalizeTiposDano(raw: any): EquipoTipoDano[] {
    const energia = new Map(toArray(raw).map((item: any) => [toNumber(item?.Id), toBoolean(item?.Energia)]));
    return normalizeEquipoRefs(raw).map((ref) => ({ ...ref, Energia: energia.get(ref.Id) === true }));
}

/** Las energías de los tipos de daño (ácido, electricidad, frío, fuego y sónico): las que se eligen en una dote o una resistencia. */
export function energiasDeLosTiposDeDano(tipos: readonly Partial<EquipoTipoDano>[] | null | undefined): EquipoRef[] {
    return (tipos ?? []).filter((tipo) => tipo?.Energia === true && toNumber(tipo?.Id) > 0)
        .map((tipo) => ({ Id: toNumber(tipo.Id), Nombre: `${tipo.Nombre ?? ''}` }));
}

function normalizeOrigenDescripcion(raw: any): OrigenDescripcion {
    return `${raw ?? ''}`.trim().toLowerCase() === 'srd' ? 'srd' : 'propia';
}

/** La descripción con su origen, el nombre original de los libros traducidos y el manual. */
export function normalizeTextoEquipo(raw: any): TextoEquipo {
    return {
        Descripcion: toText(raw?.Descripcion),
        Origen_descripcion: normalizeOrigenDescripcion(raw?.Origen_descripcion),
        Nombre_original: toNullableText(raw?.Nombre_original),
        Traducido: toBoolean(raw?.Traducido),
        Manual: normalizeManualOpcional(raw?.Manual),
    };
}

const CAMPOS_FICHA: readonly CampoFichaBonificador[] = ['armadura', 'escudo', 'armadura_natural', 'desvio', 'varios'];
const CIFRAS_FICHA: readonly CifraFichaObjetivo[] = ['ca', 'salvaciones', 'fortaleza', 'reflejos', 'voluntad', 'nivel_lanzador', 'pruebas_caracteristica',
    'iniciativa', 'presa', 'ataque', 'dano', 'caracteristica', 'habilidad', 'velocidad', 'reduccion_dano', 'resistencia_conjuros',
    'resistencia_energia', 'puntos_golpe'];

/** La cifra de la ficha de un objetivo (`Cifra_ficha`), o `null` si no es una que se conozca. */
export function cifraFichaObjetivo(valor: unknown): CifraFichaObjetivo | null {
    return CIFRAS_FICHA.find((cifra) => cifra === valor) ?? null;
}

/**
 * Un tipo de bonificador del contrato (la misma forma en el catálogo, en los modificadores y en los bonificadores de un
 * rasgo). Sin las marcas (una caché anterior), cuenta de toque y desprevenido, como el valor por defecto de la base.
 */
export function normalizeTipoBonificador(raw: any): EquipoTipoBonificador | null {
    const ref = idNombre(raw, { filtro: 'conIdONombre' });
    return ref ? {
        ...ref,
        Apila: toBoolean(raw?.Apila),
        Cuenta_toque: toBoolean(raw?.Cuenta_toque ?? true),
        Cuenta_desprevenido: toBoolean(raw?.Cuenta_desprevenido ?? true),
        Campo_ficha: CAMPOS_FICHA.find((campo) => campo === raw?.Campo_ficha) ?? null,
    } : null;
}

/** Los tipos de bonificador que valen con un objetivo (sin los de su `Tipos_no_validos`: la «Mejora» a la CA). */
export function tiposValidosConObjetivo<T extends EquipoRef>(tipos: readonly T[], objetivo: EquipoObjetivoModificador | null | undefined): T[] {
    const fuera = new Set((objetivo?.Tipos_no_validos ?? []).map((tipo) => tipo.Id));
    return tipos.filter((tipo) => !fuera.has(tipo.Id));
}

function normalizeCategoria(raw: any): CategoriaObjeto {
    const valor = `${raw ?? ''}`.trim().toLowerCase();
    return valor === 'magico' || valor === 'psionico' ? valor : 'mundano';
}

function normalizeTipoObjeto(raw: any): EquipoTipoObjeto | null {
    const ref = idNombre(raw, { filtro: 'conIdONombre' });
    return ref ? { ...ref, Categoria: normalizeCategoria(raw?.Categoria) } : null;
}

export function normalizeModificadorEstructurado(raw: any): ModificadorEstructurado {
    return {
        Objetivo: idNombre(raw?.Objetivo, { filtro: 'conIdONombre' }),
        Tipo_bonificador: normalizeTipoBonificador(raw?.Tipo_bonificador),
        Valor: toNumber(raw?.Valor),
        Caracteristica: idNombre(raw?.Caracteristica, { filtro: 'conIdONombre' }),
        Habilidad: idNombre(raw?.Habilidad, { filtro: 'conIdONombre' }),
        Extra: idNombre(raw?.Extra, { filtro: 'conIdONombre' }),
        Habilidad_custom: idNombre(raw?.Habilidad_custom, { filtro: 'conIdONombre' }),
        Tipo_dano: idNombre(raw?.Tipo_dano, { filtro: 'conIdONombre' }),
        Supera: toNullableText(raw?.Supera),
        Condicion: toNullableText(raw?.Condicion),
        ...(toBoolean(raw?.Al_consumir) ? { Al_consumir: true } : {}),
    };
}

function normalizeAura(raw: any): EquipoAura {
    return {
        Intensidad: idNombre(raw?.Intensidad, { filtro: 'conIdONombre' }),
        Escuelas: normalizeEquipoRefs(raw?.Escuelas),
    };
}

const PIEZAS_MATERIAL: readonly PiezaMaterial[] = ['arma', 'municion', 'armadura', 'escudo'];

const LISTAS_DEL_RASGO: NonNullable<EquipoObjetivoModificador['Lista_del_rasgo']>[] = ['salvaciones', 'caracteristicas', 'habilidades'];

export function normalizeEquipoCatalogos(raw: any): EquipoCatalogos {
    const refs = (clave: string) => normalizeEquipoRefs(raw?.[clave]);
    return {
        Manejos_armas: refs('Manejos_armas'),
        Propiedades_armas: toArray(raw?.Propiedades_armas).map((item: any) => ({
            Id: toNumber(item?.Id),
            Nombre: toText(item?.Nombre),
            Descripcion: toText(item?.Descripcion),
        })),
        Tipos_dano: normalizeTiposDano(raw?.Tipos_dano),
        Tipos_arma: refs('Tipos_arma'),
        Pesos_armadura: refs('Pesos_armadura'),
        Tipos_escudo: refs('Tipos_escudo'),
        Tipos_objeto: toArray(raw?.Tipos_objeto)
            .map((item: any) => normalizeTipoObjeto(item))
            .filter((item): item is EquipoTipoObjeto => item !== null),
        Ranuras: toArray(raw?.Ranuras).map((item: any) => ({
            Id: toNumber(item?.Id),
            Nombre: toText(item?.Nombre),
            Maximo: toNumber(item?.Maximo, 1),
        })),
        Intensidades_aura: refs('Intensidades_aura'),
        Tipos_activacion: refs('Tipos_activacion'),
        Tipos_accion: refs('Tipos_accion'),
        Tipos_bonificador: toArray(raw?.Tipos_bonificador)
            .map((item: any) => normalizeTipoBonificador(item))
            .filter((item): item is EquipoTipoBonificador => item !== null),
        Objetivos_modificador: toArray<any>(raw?.Objetivos_modificador)
            .map((item) => {
                const ref = idNombre(item, { filtro: 'conIdONombre' });
                return ref ? {
                    ...ref,
                    Cifra_ficha: cifraFichaObjetivo(item?.Cifra_ficha),
                    Lista_del_rasgo: LISTAS_DEL_RASGO.find((lista) => lista === item?.Lista_del_rasgo) ?? null,
                    De_siempre_en_el_rasgo: toBoolean(item?.De_siempre_en_el_rasgo),
                    Caracteristica_en_el_rasgo: toBoolean(item?.Caracteristica_en_el_rasgo),
                    Tipos_no_validos: normalizeEquipoRefs(item?.Tipos_no_validos),
                } : null;
            })
            .filter((item): item is EquipoObjetivoModificador => item !== null),
        Empunaduras: refs('Empunaduras'),
        Aplicaciones_material: toArray<any>(raw?.Aplicaciones_material)
            .map((item) => {
                const ref = idNombre(item, { filtro: 'conIdONombre' });
                return ref ? {
                    ...ref,
                    Piezas: toArray<any>(item?.Piezas).filter((pieza): pieza is PiezaMaterial => PIEZAS_MATERIAL.includes(pieza)),
                    Manejo: idNombre(item?.Manejo, { filtro: 'conIdONombre' }),
                    Peso_armadura: idNombre(item?.Peso_armadura, { filtro: 'conIdONombre' }),
                } : null;
            })
            .filter((item): item is AplicacionMaterial => item !== null),
        Danos_por_tamano: toArray(raw?.Danos_por_tamano).map((item: any) => ({
            Dano_mediano: toText(item?.Dano_mediano),
            Danos: toArray(item?.Danos).map((dano: any) => ({
                Id_tamano: toNumber(dano?.Id_tamano),
                Tamano: toText(dano?.Tamano),
                Dano: toNullableText(dano?.Dano),
            })),
        })),
        Riqueza_por_nivel: toArray(raw?.Riqueza_por_nivel)
            .map((item: any) => ({ Nivel: toNumber(item?.Nivel), Po: toNumber(item?.Po), Po_pnj: toNumberOrNull(item?.Po_pnj) }))
            .sort((a, b) => a.Nivel - b.Nivel),
        Oro_inicial_por_clase: toArray(raw?.Oro_inicial_por_clase).map((item: any) => ({
            Clase: idNombre(item?.Clase, { filtro: 'conIdONombre' }) ?? { Id: 0, Nombre: '' },
            Dados: toText(item?.Dados),
            Multiplicador: toNumber(item?.Multiplicador, 1),
            Maximo: toNumber(item?.Maximo),
        })),
    };
}

export function normalizeMaterial(raw: any): MaterialDetalle {
    return {
        Id: toNumber(raw?.Id),
        Nombre: toText(raw?.Nombre),
        ...normalizeTextoEquipo(raw),
        Dureza: toNumberOrNull(raw?.Dureza),
        Pg_por_pulgada: toNumberOrNull(raw?.Pg_por_pulgada),
        Cuenta_como_gran_calidad: toBoolean(raw?.Cuenta_como_gran_calidad),
        Supera_rd: toBoolean(raw?.Supera_rd),
        Efectos: {
            Peso_multiplicador: toNumberOrNull(raw?.Efectos?.Peso_multiplicador),
            Bon_des_mas: toNumberOrNull(raw?.Efectos?.Bon_des_mas),
            Penalizador_menos: toNumberOrNull(raw?.Efectos?.Penalizador_menos),
            Fallo_arcano_menos: toNumberOrNull(raw?.Efectos?.Fallo_arcano_menos),
            Categoria_mas_ligera: toBoolean(raw?.Efectos?.Categoria_mas_ligera),
            Dano_mod: toNumberOrNull(raw?.Efectos?.Dano_mod),
        },
        Costes: toArray(raw?.Costes).map((coste: any) => ({
            Aplicacion: idNombre(coste?.Aplicacion, { filtro: 'conIdONombre' }) ?? { Id: 0, Nombre: '' },
            Coste: toNumberOrNull(coste?.Coste),
            Coste_por_libra: toNumberOrNull(coste?.Coste_por_libra),
            Multiplicador_precio: toNumberOrNull(coste?.Multiplicador_precio),
            Coste_encantar: toNumberOrNull(coste?.Coste_encantar),
        })),
        Modificadores: toArray(raw?.Modificadores).map((mod: any) => ({
            Aplicacion: idNombre(mod?.Aplicacion, { filtro: 'conIdONombre' }) ?? { Id: 0, Nombre: '' },
            ...normalizeModificadorEstructurado(mod),
        })),
        Cambios: toArray(raw?.Cambios).map((cambio: any) => ({
            Aplicacion: idNombre(cambio?.Aplicacion, { filtro: 'conIdONombre' }) ?? { Id: 0, Nombre: '' },
            ...normalizeCambiosArmadura(cambio),
            Multiplica_fallo_arcano: toNumber(cambio?.Multiplica_fallo_arcano, 1),
            Multiplica_peso: toNumber(cambio?.Multiplica_peso, 1),
            Peso: toNumber(cambio?.Peso),
        })),
        Oficial: toBoolean(raw?.Oficial),
    };
}

function normalizeCambiosArmadura(raw: any): CambiosArmadura {
    return {
        Penalizador: toNumber(raw?.Penalizador),
        Destreza_maxima: toNumber(raw?.Destreza_maxima),
        Fallo_arcano: toNumber(raw?.Fallo_arcano),
        Categoria_peso: toNumber(raw?.Categoria_peso),
    };
}

export function normalizeMunicion(raw: any): MunicionDetalle {
    return {
        Id: toNumber(raw?.Id),
        Nombre: toText(raw?.Nombre),
        ...normalizeTextoEquipo(raw),
        Precio: toNumberOrNull(raw?.Precio),
        // `null` si el libro no lo dice (se cuenta como una pieza); se conserva para que «Modificar» lo devuelva igual.
        Cantidad_por_precio: toNumberOrNull(raw?.Cantidad_por_precio),
        Peso: toNumberOrNull(raw?.Peso),
        Armas: normalizeEquipoRefs(raw?.Armas),
        Oficial: toBoolean(raw?.Oficial),
    };
}

export function normalizeEncantamiento(raw: any): EncantamientoDetalle {
    return {
        Id: toNumber(raw?.Id),
        Nombre: toText(raw?.Nombre),
        ...normalizeTextoEquipo(raw),
        Modificador: toNumber(raw?.Modificador),
        Coste: toNumber(raw?.Coste),
        Aplica_a: {
            Arma_cuerpo_a_cuerpo: toBoolean(raw?.Aplica_a?.Arma_cuerpo_a_cuerpo),
            Arma_a_distancia: toBoolean(raw?.Aplica_a?.Arma_a_distancia),
            Municion: toBoolean(raw?.Aplica_a?.Municion),
            Armadura: toBoolean(raw?.Aplica_a?.Armadura),
            Escudo: toBoolean(raw?.Aplica_a?.Escudo),
        },
        Tipos_dano_requeridos: normalizeEquipoRefs(raw?.Tipos_dano_requeridos),
        Nivel_lanzador: toNumberOrNull(raw?.Nivel_lanzador),
        Aura: normalizeAura(raw?.Aura),
        Requisitos: {
            Dotes: normalizeEquipoRefs(raw?.Requisitos?.Dotes),
            Conjuros: toArray(raw?.Requisitos?.Conjuros).map((conjuro: any) => ({
                Id: toNumber(conjuro?.Id),
                Nombre: toText(conjuro?.Nombre),
                // El grupo de alternativas (0, obligatorio): basta con uno de los del mismo número.
                Opcional: Math.max(0, toNumber(conjuro?.Opcional)),
            })),
        },
        Aptitudes_previas: normalizeEquipoRefs(raw?.Aptitudes_previas),
        Epica: toBoolean(raw?.Epica),
        Mundana: toBoolean(raw?.Mundana),
        Exige_gran_calidad: toBoolean(raw?.Exige_gran_calidad),
        Peso: toNumber(raw?.Peso),
        Cambia_armadura: normalizeCambiosArmadura(raw?.Cambia_armadura),
        Mejora_de_objeto: raw?.Mejora_de_objeto ? {
            Tipos_objeto: normalizeEquipoRefs(raw.Mejora_de_objeto.Tipos_objeto),
            Objetos: normalizeEquipoRefs(raw.Mejora_de_objeto.Objetos),
            Conjuros: toArray(raw.Mejora_de_objeto.Conjuros).map((pide: any) => ({
                Escuela: idNombre(pide?.Escuela, { filtro: 'conIdONombre' }),
                Descriptor: idNombre(pide?.Descriptor, { filtro: 'conIdONombre' }),
                Conjuro: idNombre(pide?.Conjuro, { filtro: 'conIdONombre' }),
            })),
            Suma_cd: toNumber(raw.Mejora_de_objeto.Suma_cd),
            Suma_nivel_lanzador: toNumber(raw.Mejora_de_objeto.Suma_nivel_lanzador),
            Unica: toBoolean(raw.Mejora_de_objeto.Unica),
        } : null,
        Es_plantilla: toBoolean(raw?.Es_plantilla),
        Danos: toArray(raw?.Danos).map((dano: any) => ({
            Dados: toText(dano?.Dados),
            Tipo_dano: idNombre(dano?.Tipo_dano, { filtro: 'conIdONombre' }),
            Condicion: toNullableText(dano?.Condicion),
        })),
        Modificadores: toArray(raw?.Modificadores).map((mod: any) => normalizeModificadorEstructurado(mod)),
        Oficial: toBoolean(raw?.Oficial),
    };
}

export function normalizeObjeto(raw: any): ObjetoDetalle {
    const generico = raw?.Generico_conjuro;
    return {
        Id: toNumber(raw?.Id),
        Nombre: toText(raw?.Nombre),
        ...normalizeTextoEquipo(raw),
        Tipo: normalizeTipoObjeto(raw?.Tipo),
        Precio: toNumberOrNull(raw?.Precio),
        Nivel_objeto: toNumberOrNull(raw?.Nivel_objeto),
        Peso: toNumberOrNull(raw?.Peso),
        Ranura: idNombre(raw?.Ranura, { filtro: 'conIdONombre' }),
        Nivel_lanzador: toNumberOrNull(raw?.Nivel_lanzador),
        Magico: toBoolean(raw?.Magico),
        Aura: normalizeAura(raw?.Aura),
        Activaciones: toArray(raw?.Activaciones).map((activacion: any) => ({
            Id: toNumber(activacion?.Id),
            Nombre: toText(activacion?.Nombre),
            Accion: idNombre(activacion?.Accion, { filtro: 'conIdONombre' }),
        })),
        Cargas: toNumberOrNull(raw?.Cargas),
        Cargas_se_recuperan: toBoolean(raw?.Cargas_se_recuperan),
        Usos_por_dia: toNumberOrNull(raw?.Usos_por_dia),
        Maldito: toBoolean(raw?.Maldito),
        Inteligente: toBoolean(raw?.Inteligente),
        Reliquia: toBoolean(raw?.Reliquia),
        Requisitos_uso: toNullableText(raw?.Requisitos_uso),
        Creacion: {
            Coste_po: toNumberOrNull(raw?.Creacion?.Coste_po),
            Coste_px: toNumberOrNull(raw?.Creacion?.Coste_px),
            Dias: toNumberOrNull(raw?.Creacion?.Dias),
            Requisitos: {
                Dotes: normalizeEquipoRefs(raw?.Creacion?.Requisitos?.Dotes),
                Conjuros: toArray(raw?.Creacion?.Requisitos?.Conjuros).map((conjuro: any) => ({
                    Id: toNumber(conjuro?.Id),
                    Nombre: toText(conjuro?.Nombre),
                    Opcional: Math.max(0, toNumber(conjuro?.Opcional)),
                })),
            },
            Otros_requisitos: toNullableText(raw?.Creacion?.Otros_requisitos),
        },
        Conjuros: toArray(raw?.Conjuros).map((conjuro: any) => ({
            Id: toNumber(conjuro?.Id),
            Nombre: toText(conjuro?.Nombre),
            Nivel_lanzador: toNumberOrNull(conjuro?.Nivel_lanzador),
            Cargas_por_uso: toNumberOrNull(conjuro?.Cargas_por_uso),
            Usos_por_dia: toNumberOrNull(conjuro?.Usos_por_dia),
        })),
        Modificadores: toArray(raw?.Modificadores).map((mod: any) => normalizeModificadorEstructurado(mod)),
        Conjunto: idNombre(raw?.Conjunto, { filtro: 'conIdONombre' }),
        Monstruo: idNombre(raw?.Monstruo, { filtro: 'conIdONombre' }),
        Arma_base: idNombre(raw?.Arma_base, { filtro: 'conIdONombre' }),
        Armadura_base: idNombre(raw?.Armadura_base, { filtro: 'conIdONombre' }),
        Bonificador_mejora: toNumberOrNull(raw?.Bonificador_mejora),
        Bonificador_mejora_2: toNumberOrNull(raw?.Bonificador_mejora_2),
        Material: idNombre(raw?.Material, { filtro: 'conIdONombre' }),
        Encantamientos: toArray(raw?.Encantamientos).map((item: any) => ({
            Id: toNumber(item?.Id),
            Nombre: toText(item?.Nombre),
            Descripcion: toText(item?.Descripcion),
            Modificador: toNumber(item?.Modificador),
            Coste: toNumber(item?.Coste),
            Cabeza: toNumber(item?.Cabeza, 1),
            Oficial: toBoolean(item?.Oficial),
        })),
        Generico_conjuro: generico && typeof generico === 'object'
            ? {
                Precio_por_nivel: toNumber(generico.Precio_por_nivel),
                Nivel_maximo: toNumberOrNull(generico.Nivel_maximo),
                Usos_componente_caro: toNumberOrNull(generico.Usos_componente_caro),
                Exige: toNullableText(generico.Exige),
            }
            : null,
        Tablas_tirada: toArray(raw?.Tablas_tirada).map((tabla: any) => normalizeTablaTirada(tabla)),
        Oficial: toBoolean(raw?.Oficial),
    };
}

const VALORACIONES: readonly ValoracionTirada[] = ['buena', 'mala', 'neutra'];

/** Una tabla de tirada de un objeto (`docs/publica/OBJETOS_FRONT.md`, «Tablas de tirada»). */
export function normalizeTablaTirada(raw: any): TablaTirada {
    const dado = raw?.Tipo === 'dado';
    return {
        Id: toNumber(raw?.Id),
        Nombre: toText(raw?.Nombre),
        Descripcion: toNullableText(raw?.Descripcion),
        Pagina: toNumberOrNull(raw?.Pagina),
        Tipo: dado ? 'dado' : 'mazo',
        Dados: dado ? toNumberOrNull(raw?.Dados) : null,
        Caras: dado ? toNumberOrNull(raw?.Caras) : null,
        Resultados: toArray(raw?.Resultados).map((resultado: any) => normalizeResultadoTirada(resultado)),
    };
}

function normalizeResultadoTirada(raw: any): ResultadoTirada {
    return {
        Id: toNumber(raw?.Id),
        Minimo: toNumberOrNull(raw?.Minimo),
        Maximo: toNumberOrNull(raw?.Maximo),
        Nombre: toText(raw?.Nombre),
        Descripcion: toText(raw?.Descripcion),
        Valoracion: VALORACIONES.find((valoracion) => valoracion === raw?.Valoracion) ?? null,
        Se_retira: toBoolean(raw?.Se_retira),
        Tiradas_extra: Math.max(0, toNumber(raw?.Tiradas_extra)),
        Tiradas_extra_obligatorias: toBoolean(raw?.Tiradas_extra_obligatorias),
        Termina: toBoolean(raw?.Termina),
        Equivalencias: toArray(raw?.Equivalencias).map((equivalencia: any) => ({
            Sistema: toText(equivalencia?.Sistema),
            Valor: toText(equivalencia?.Valor),
            Abreviatura: toNullableText(equivalencia?.Abreviatura),
            Grupo: toNullableText(equivalencia?.Grupo),
            Simbolo: toNullableText(equivalencia?.Simbolo),
        })),
    };
}

export function normalizeConjuntoObjetos(raw: any): ConjuntoObjetosDetalle {
    return {
        Id: toNumber(raw?.Id),
        Nombre: toText(raw?.Nombre),
        ...normalizeTextoEquipo(raw),
        Piezas: normalizeEquipoRefs(raw?.Piezas),
        Bonificaciones: toArray(raw?.Bonificaciones).map((bonificacion: any) => ({
            Piezas: toNumber(bonificacion?.Piezas),
            Descripcion: toText(bonificacion?.Descripcion),
        })),
        Oficial: toBoolean(raw?.Oficial),
    };
}
