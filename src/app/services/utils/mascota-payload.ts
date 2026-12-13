import { CompaneroMonstruoDetalle, FamiliarMonstruoDetalle, MonstruoHabilidad } from 'src/app/interfaces/monstruo';
import {
    PersonajeCreateCompaneroDto,
    PersonajeCreateFamiliarDto,
    PersonajeCreateHabilidadMascotaDto,
} from 'src/app/interfaces/personajes-api';
import { marcaDeArmaNatural } from './dote-extras-de-criatura';
import { ID_EXTRA_HABILIDAD_SIN_EXTRA } from './habilidad-extra-visible';
import { claveDeDote, extraComparable, normalizarTexto, sinRepetidos, toInt, toNumber } from './normalizacion';
import { carasDado, dgEnterosDeLaMascota } from './puntos-golpe';
import { inteligenciasDeLaMascota, rangosDelCompaneroQueCaben } from './companero-reglas';
import { carasDeLosDgAdicionales, pgDeLasDotesDeLaMascota, pgMediosDeLaMascota } from './mascota-pg';
import { Dote } from 'src/app/interfaces/dote';
import { dgDeLaDoteDelCompanero, dotesElegidasDelCompanero, esDoteDelMonstruoDelCompanero, quitarLoDeLosDgQueNoTieneElCompanero } from './companero-dotes';
import { quitarLosTrucosQueNoCaben, trucosParaGuardar } from './companero-trucos';
import { TablaDelFamiliar } from './familiar-reglas';
import { idDelMonstruo } from './mascota-cupos';

/**
 * El familiar y el compañero animal de la creación, en la forma de `POST /personajes/add` (bloques `familiar` y
 * `companero`, que la API guarda como un familiar o un compañero propios con sus habilidades, dotes y especiales).
 *
 * Familiar (Manual del jugador, págs. 44-45; contrato: `docs/publica/endpoints/personajes.md`, «El familiar, comprobado
 * por la API»): la mitad de los puntos de golpe de su amo y el ataque base del amo (con `Pg_ataque_mayores` en su
 * pseudoplantilla, los mayores entre esos y los suyos: el dracónico, el celestial; con `Pg_mayores`, solo los PG: el
 * familiar elemental del hechicero raptorán), en cada salvación la base mejor (la
 * suya o la del amo) con sus modificadores, en cada habilidad los rangos mejores (los suyos o los del amo), y la fila de su
 * tabla al nivel de su amo (`tablaDelFamiliar`): armadura natural, Inteligencia y resistencia a conjuros. Lleva los
 * valores de su monstruo; lo de su nivel se le suma aquí.
 */

const LONGITUD_NOMBRE_MASCOTA = 50;

export interface AmoDelFamiliar {
    /** Puntos de golpe del amo. */
    vida: number;
    /** Ataque base del amo (el primero, «+6/+1» → 6). */
    ataqueBase: number;
    /** Las salvaciones base del amo por sus clases. */
    salvacionesBase: { fortaleza: number; reflejos: number; voluntad: number; };
    /** Las habilidades del amo, ya en la forma del contrato. */
    habilidades: PersonajeCreateHabilidadMascotaDto[];
}

/** La mitad de los puntos de golpe del amo, hacia abajo y como mínimo 1: los del familiar (MJ, pág. 44). */
export function mitadDeLosPg(vidaAmo: number): number {
    return Math.max(1, Math.floor(toNumber(vidaAmo) / 2));
}

/**
 * Los PG medios de la criatura de un familiar (`pgMediosDeLaMascota`), también con menos de un DG (el gato, ½ DG: 2; la
 * rata, ¼: 1), con lo que dan las dotes de su monstruo (las de `Contexto.Entidad` «Monstruo»: *Dureza*), como la API
 * (`utils/familiar._monstruo`; tanda 8n).
 */
export function vidaMediaDelMonstruo(monstruo: Pick<FamiliarMonstruoDetalle, 'Dados_golpe' | 'Caracteristicas' | 'Dotes'> | null | undefined): number {
    const cantidad = monstruo?.Dados_golpe?.Cantidad;
    // Las de su monstruo: `Entidad` «Monstruo» tal cual llega o, ya normalizada (`normalizeContexto`), su `Id_monstruo`.
    const deSuMonstruo = (monstruo?.Dotes ?? []).filter((item) => normalizarTexto(`${item?.Contexto?.Entidad ?? ''}`) === 'monstruo'
        || toInt(item?.Contexto?.Id_monstruo) > 0);
    return pgMediosDeLaMascota({
        dados: `${cantidad ?? ''}`,
        caras: carasDado(monstruo?.Dados_golpe?.Tipo_dado?.Nombre),
        modConstitucion: toInt((monstruo?.Caracteristicas as Record<string, number | null> | undefined)?.['Constitucion_modificador']),
        pgDotes: pgDeLasDotesDeLaMascota({ Dotes: deSuMonstruo }, dgEnterosDeLaMascota(cantidad)),
    });
}

function nombreMascota(nombre: unknown, porDefecto: string): string {
    const texto = `${nombre ?? ''}`.trim();
    return (texto.length > 0 ? texto : porDefecto).slice(0, LONGITUD_NOMBRE_MASCOTA);
}

export function habilidadesDelMonstruo(habilidades: MonstruoHabilidad[] | null | undefined): PersonajeCreateHabilidadMascotaDto[] {
    return (habilidades ?? [])
        .filter((habilidad) => toInt(habilidad?.Id_habilidad) > 0)
        .map((habilidad) => ({
            idHabilidad: toInt(habilidad.Id_habilidad),
            idExtra: habilidad?.Id_extra === null || habilidad?.Id_extra === undefined
                ? ID_EXTRA_HABILIDAD_SIN_EXTRA
                : Math.max(ID_EXTRA_HABILIDAD_SIN_EXTRA, toInt(habilidad.Id_extra)),
            rangos: Math.max(0, toInt(habilidad?.Rangos)),
        }));
}

/** Une las habilidades por habilidad y extra, con los rangos mayores. */
function unirHabilidadesConRangosMayores(...listas: PersonajeCreateHabilidadMascotaDto[][]): PersonajeCreateHabilidadMascotaDto[] {
    const porClave = new Map<string, PersonajeCreateHabilidadMascotaDto>();
    listas.flat().forEach((habilidad) => {
        const clave = `${habilidad.idHabilidad}|${habilidad.idExtra}`;
        const actual = porClave.get(clave);
        if (!actual || habilidad.rangos > actual.rangos)
            porClave.set(clave, { ...habilidad });
    });
    return Array.from(porClave.values());
}

function especialesDe(mascota: FamiliarMonstruoDetalle | CompaneroMonstruoDetalle): Array<{ idEspecial: number; idExtra: number; }> {
    return (mascota?.Especiales ?? [])
        .map((item) => ({
            idEspecial: toInt((item?.Especial as any)?.Id),
            idExtra: extraComparable(item?.Contexto?.['Id_extra']),
        }))
        .filter((item) => item.idEspecial > 0);
}

/** Las dotes que la creación le dio a la mascota (no las de su monstruo, que la API ya lee de él). */
function dotesPropias(mascota: FamiliarMonstruoDetalle | CompaneroMonstruoDetalle): Array<{ idDote: number; idExtra: number; extraArmaNatural?: boolean; }> {
    return (mascota?.Dotes ?? [])
        .filter((item) => item?.Contexto?.Entidad === 'personaje' && toInt(item?.Dote?.Id) > 0)
        .map((item) => ({ idDote: toInt(item.Dote.Id), idExtra: extraComparable(item?.Contexto?.Id_extra), ...marcaDeArmaNatural(item) }));
}

/**
 * Las dotes del compañero para guardar (contrato: «Las dotes y las mejoras que elige el compañero»): las de su tabla, sin
 * `dg`, y las que eligió con sus DG, con su `dg`; las de su monstruo (`Dotes_monstruo`) no se mandan. Sin `Dotes_monstruo`,
 * las que la creación le dio (`dotesPropias`). Una repetida con otro extra se manda (antes se perdía).
 */
function dotesDelCompanero(companero: CompaneroMonstruoDetalle): Array<{ idDote: number; idExtra: number; dg?: number; extraArmaNatural?: boolean; }> {
    const propias = (companero?.Dotes ?? [])
        .filter((item) => item?.Contexto?.Entidad === 'personaje' && toInt(item?.Dote?.Id) > 0)
        .filter((item) => dgDeLaDoteDelCompanero(item) > 0 || !companero.Dotes_monstruo || !esDoteDelMonstruoDelCompanero(companero, item));
    return sinRepetidos(propias.map((item) => {
        const dg = dgDeLaDoteDelCompanero(item);
        return { idDote: toInt(item.Dote.Id), idExtra: extraComparable(item?.Contexto?.Id_extra), ...(dg > 0 ? { dg } : {}),
            ...marcaDeArmaNatural(item) };
    }), claveDeDoteDelCompaneroGuardada);
}

/**
 * Las dotes que eligió una mascota con sus DG (las que llevan `Dg`: el compañero y la montura), en la forma del alta, con
 * su `dg`.
 */
export function dotesQueEligioConSusDg(mascota: CompaneroMonstruoDetalle | null | undefined)
    : Array<{ idDote: number; idExtra: number; dg: number; extraArmaNatural?: boolean; }> {
    return dotesElegidasDelCompanero(mascota).filter((item) => toInt(item?.Dote?.Id) > 0)
        .map((item) => ({ idDote: toInt(item.Dote.Id), idExtra: extraComparable(item?.Contexto?.Id_extra), dg: dgDeLaDoteDelCompanero(item),
            ...marcaDeArmaNatural(item) }));
}

/**
 * La clave de una dote del compañero en la forma del alta (`companero.dotes`): su dote, su extra (sin él, 0) y su `dg`
 * (sin él, 0). Una repetida con otro extra o en otro DG es otra. La usan el alta y la subida de nivel (`subida-nivel`).
 */
export function claveDeDoteDelCompaneroGuardada(d: { idDote?: number; idExtra?: number; dg?: number; extraArmaNatural?: boolean; } | null | undefined): string {
    return `${claveDeDote(d?.idDote, d?.idExtra)}|${toInt(d?.dg)}${d?.extraArmaNatural === true ? '|n' : ''}`;
}

/**
 * El familiar para guardar con su amo y la fila de su tabla al nivel de su amo (`tablaDelFamiliar`). Sus aptitudes son las
 * que ya lleva (las de su monstruo y las de su nivel, que le pone la creación); las del amo van en el personaje.
 */
export function construirFamiliarParaGuardar(
    familiar: FamiliarMonstruoDetalle,
    amo: AmoDelFamiliar,
    tabla: TablaDelFamiliar,
): PersonajeCreateFamiliarDto {
    if (familiar?.Inactiva)
        return familiarInactivoParaGuardar(familiar);
    const bonos = tabla.bonos;
    // Con `Pg_ataque_mayores`, los PG y el ataque base mayores; con solo `Pg_mayores` (el familiar elemental), los PG
    // mayores y el ataque base de su amo (catalogos.md, «Las mascotas de los niveles de sustitución»).
    const mayores = !!tabla.plantilla?.Pg_ataque_mayores;
    const pgMayores = mayores || !!tabla.plantilla?.Pg_mayores;
    const caracteristicas = (familiar?.Caracteristicas ?? {}) as Record<string, number | null>;
    const salvacion = (clave: 'Fortaleza' | 'Reflejos' | 'Voluntad', caracteristica: string): number => {
        const total = toNumber(familiar?.Salvaciones?.[clave]);
        const modificador = toNumber(caracteristicas[`${caracteristica}_modificador`]);
        const base = amo.salvacionesBase[clave.toLowerCase() as keyof AmoDelFamiliar['salvacionesBase']];
        return Math.max(total, toNumber(base) + modificador);
    };
    const inteligenciaMonstruo = toInt(caracteristicas['Inteligencia']);
    const mitad = mitadDeLosPg(amo.vida);
    const dto: PersonajeCreateFamiliarDto = {
        nombre: nombreMascota(familiar?.Nombre, 'Familiar'),
        idMonstruo: idDelMonstruo(familiar),
        idPlantilla: Math.max(0, toInt(familiar?.Plantilla?.Id)),
        vida: pgMayores ? Math.max(mitad, vidaMediaDelMonstruo(familiar)) : mitad,
        ataqueBase: mayores ? Math.max(toInt(amo.ataqueBase), toInt(familiar?.Ataque?.Ataque_base)) : toInt(amo.ataqueBase),
        fortaleza: salvacion('Fortaleza', 'Constitucion'),
        reflejos: salvacion('Reflejos', 'Destreza'),
        voluntad: salvacion('Voluntad', 'Sabiduria'),
        armaduraNatural: toInt(familiar?.Defensa?.Armadura_natural) + toInt(bonos.Armadura_natural),
        inteligencia: bonos.Inteligencia === null ? inteligenciaMonstruo : Math.max(toInt(bonos.Inteligencia), inteligenciaMonstruo),
        habilidades: unirHabilidadesConRangosMayores(habilidadesDelMonstruo(familiar?.Habilidades), amo.habilidades),
        especiales: sinRepetidos(
            especialesDe(familiar).map(({ idEspecial }) => ({ idEspecial })),
            (item) => `${item.idEspecial}`
        ),
        dotes: dotesPropias(familiar),
    };
    if (bonos.Rc_sobre_nivel !== null)
        dto.rc = `${tabla.nivel + toInt(bonos.Rc_sobre_nivel)}`;
    return dto;
}

/**
 * El familiar inactivo (contrato: `personajes.md`, «La mascota inactiva, y la mascota en los cambios de la ficha»): la
 * criatura de su monstruo tal cual, sin lo que le da el nivel de su amo (ni sus PG, ni su ataque base, ni sus salvaciones
 * base, ni sus rangos, ni la tabla). Sus aptitudes de la tabla ya no las lleva (las quita el motor).
 */
function familiarInactivoParaGuardar(familiar: FamiliarMonstruoDetalle): PersonajeCreateFamiliarDto {
    const caracteristicas = (familiar?.Caracteristicas ?? {}) as Record<string, number | null>;
    return {
        nombre: nombreMascota(familiar?.Nombre, 'Familiar'),
        idMonstruo: idDelMonstruo(familiar),
        idPlantilla: Math.max(0, toInt(familiar?.Plantilla?.Id)),
        vida: vidaMediaDelMonstruo(familiar),
        ataqueBase: toInt(familiar?.Ataque?.Ataque_base),
        fortaleza: toInt(familiar?.Salvaciones?.Fortaleza),
        reflejos: toInt(familiar?.Salvaciones?.Reflejos),
        voluntad: toInt(familiar?.Salvaciones?.Voluntad),
        armaduraNatural: toInt(familiar?.Defensa?.Armadura_natural),
        inteligencia: toInt(caracteristicas['Inteligencia']),
        habilidades: habilidadesDelMonstruo(familiar?.Habilidades),
        especiales: sinRepetidos(especialesDe(familiar).map(({ idEspecial }) => ({ idEspecial })), (item) => `${item.idEspecial}`),
        dotes: dotesPropias(familiar),
        inactiva: true,
    };
}

/**
 * Los PG medios del compañero o de la montura (`pgMediosDeLaMascota`): los DG de su monstruo con su fracción y su dado, sus
 * `adicionales` con el de su `Dado_dg_adicionales` (d8), su mod. de Con (`modConstitucion`, con sus mejoras) y lo que dan
 * sus dotes (las de su monstruo, su tabla y las elegidas con sus DG, con sus `Modificadores` del catálogo), como la API
 * (`companero_animal.pg_medios_de`; tanda 8n).
 */
export function pgMediosDelCompanero(mascota: CompaneroMonstruoDetalle, adicionales: number, modConstitucion: number,
    doteDelCatalogo?: (id: number) => Dote | null | undefined): number {
    const cantidad = mascota?.Dados_golpe?.Cantidad;
    return pgMediosDeLaMascota({
        dados: `${cantidad ?? ''}`,
        caras: carasDado(mascota?.Dados_golpe?.Tipo_dado?.Nombre),
        modConstitucion,
        adicionales,
        carasAdicionales: carasDeLosDgAdicionales(mascota),
        pgDotes: pgDeLasDotesDeLaMascota(mascota, dgEnterosDeLaMascota(cantidad, adicionales), doteDelCatalogo),
    });
}

/**
 * El compañero animal ya trae sus bonos por nivel del druida (DG adicionales, armadura natural, Fuerza, Destreza y
 * trucos; `clonarCompaneroParaPersonaje`); inactivo, los de su monstruo (`inactiva`). Sus puntos de golpe son los medios
 * (`pgMediosDelCompanero`, con sus dotes y el dado de sus DG adicionales). Con las habilidades de su monstruo y los puntos por DG de su tipo
 * (`Habilidades_monstruo` y `Puntos_habilidad_tipo`, en las sesiones), sus rangos son los que le caben con sus DG
 * adicionales (`rangosDelCompaneroQueCaben`).
 */
export function construirCompaneroParaGuardar(
    companeroDelMotor: CompaneroMonstruoDetalle,
    idsEspecialesDelVinculo: number[] = [],
    doteDelCatalogo?: (id: number) => Dote | null | undefined,
): PersonajeCreateCompaneroDto {
    // Sin las dotes elegidas ni las mejoras de los DG que no tiene (al perder un nivel o quedar inactivo).
    const companero: CompaneroMonstruoDetalle = companeroDelMotor
        ? { ...companeroDelMotor, Caracteristicas: { ...(companeroDelMotor.Caracteristicas ?? {}) } as any,
            Dotes: [...(companeroDelMotor.Dotes ?? [])], ...(companeroDelMotor.Mejoras ? { Mejoras: [...companeroDelMotor.Mejoras] } : {}),
            ...(companeroDelMotor.Trucos ? { Trucos: [...companeroDelMotor.Trucos] } : {}) }
        : companeroDelMotor;
    quitarLoDeLosDgQueNoTieneElCompanero(companero);
    // Y sin los trucos adicionales que ya no le caben (contrato, «Los trucos del compañero»).
    quitarLosTrucosQueNoCaben(companero);
    const caracteristicas = (companero?.Caracteristicas ?? {}) as Record<string, number | null>;
    const dgAdi = Math.max(0, toInt(companero?.Dg_adi));
    const habilidades = companero?.Habilidades_monstruo && companero.Puntos_habilidad_tipo !== undefined
        ? rangosDelCompaneroQueCaben(companero.Habilidades ?? [], companero.Habilidades_monstruo, dgAdi,
            companero.Puntos_habilidad_tipo, inteligenciasDeLaMascota(companero))
        : companero?.Habilidades;
    return {
        nombre: nombreMascota(companero?.Nombre, 'Compañero'),
        idMonstruo: idDelMonstruo(companero),
        idPlantilla: Math.max(0, toInt(companero?.Plantilla?.Id)),
        vida: pgMediosDelCompanero(companero, dgAdi, toNumber(caracteristicas['Constitucion_modificador']), doteDelCatalogo),
        dgAdi,
        armaduraNatural: toInt(companero?.Defensa?.Armadura_natural),
        fuerza: toInt(caracteristicas['Fuerza']),
        destreza: toInt(caracteristicas['Destreza']),
        inteligencia: toInt(caracteristicas['Inteligencia']),
        trucosAdi: Math.max(0, toInt(companero?.Trucos_adi)),
        habilidades: habilidadesDelMonstruo(habilidades),
        especiales: sinRepetidos(
            [...especialesDe(companero), ...idsEspecialesDelVinculo.filter((id) => id > 0).map((idEspecial) => ({ idEspecial, idExtra: 0 }))],
            (item) => `${item.idEspecial}|${item.idExtra}`
        ),
        dotes: dotesDelCompanero(companero),
        mejoras: (companero?.Mejoras ?? []).map((m) => ({ dg: toInt(m.Dg), idCaracteristica: toInt(m.Id_caracteristica) }))
            .filter((m) => m.dg > 0 && m.idCaracteristica > 0),
        // Sin trucos conocidos (la ficha de antes de los trucos), no se mandan: la API guarda los de su monstruo.
        ...(companero?.Trucos ? { trucos: trucosParaGuardar(companero) } : {}),
        ...(companero?.Inactiva ? { inactiva: true } : {}),
    };
}
