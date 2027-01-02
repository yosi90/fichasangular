import { Caracteristica, CARACTERISTICAS } from 'src/app/interfaces/caracteristica';
import { Personaje } from 'src/app/interfaces/personaje';
import { PersonajeCreateNivelDto, PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import { Plantilla } from 'src/app/interfaces/plantilla';
import { ExperienciaPersonaje } from 'src/app/interfaces/sesiones';
import type { MotorDesdeFichaService } from 'src/app/services/motor-desde-ficha.service';
import type { NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import {
    CambioPlantilla, filaDeLosPx, filasDeCaracteristicas, filasDePgYCombate, filasDelTipo, nombresDeDotes, nombresNuevos, pasoDeDado, SE_CONSERVAN_EN_PLANTILLA,
} from './adquirir-plantilla';
import { LISTAS_DE_LA_RAZA } from './adquirir-raza-mutada';
import { caracteristicasPerdidasDe, modConstitucionQueCuenta, modificadorCaracteristica } from './caracteristicas';
import { daDotePorNivelDePersonaje, daIncrementoPorNivelDePersonaje } from './clase-niveles';
import { claveDoteDeLaFicha, sacarDoteDeLaFicha, sinDecisionesDeDotesQueNoTiene } from './correccion-ficha';
import { cambiosDeLasMascotas, sinLoQueYaNoDaLaMascota } from './mascota-al-dia';
import { ajusteDePlantillas, dgsDePlantilla } from './nivel-personaje';
import { toInt } from './normalizacion';
import { dotesQueVuelvenACumplir, marcarDotesSinPrerrequisitos } from './perder-nivel';
import { carasDado } from './puntos-golpe';
import { diferencia, fichaConLoDelMotor, pgDeUnDgGuardado } from './subida-nivel';

/*
 * La ficha sin una de sus plantillas, hecha con el motor de la creación (contrato en `personajes.md`, «Perder una
 * plantilla»): la que se manda a `POST /personajes/{id}/plantillas/perdida` si la API no sabe cómo era sin ella, porque la
 * tiene desde la creación o porque la ficha ha cambiado en lo mismo. Es lo contrario de `adquirir-plantilla.ts`.
 */

/** La clave de cada característica en el cuerpo del alta (`caracteristicas.constitucion`). */
const clave = (key: Caracteristica) => key.toLowerCase() as keyof PersonajeCreateRequestDto['caracteristicas'];

/** Las colecciones de las que se quita lo que quita el motor: lo mismo que puede dar una raza. */
const QUITAR_EN: ReadonlySet<string> = new Set([...LISTAS_DE_LA_RAZA, 'dgsExtra']);

export interface EntradaPgSinPlantilla {
    /** La `entrada` guardada: los PG de ahora, los niveles con su tirada y las plantillas con las suyas. */
    entrada: PersonajeCreateRequestDto;
    idPlantilla: number;
    /** Sus DG de ahora, con los de la plantilla (`dgsPlantilla`, de `carasPlantilla` caras y con su Constitución). */
    dgsAntes: number;
    dgsPlantilla: number;
    carasPlantilla: number;
    modConPlantilla: number;
    modConAntes: number;
    modConDespues: number;
    /** Las caras del DG de cada clase y las de los DG sin nivel (raciales), con la plantilla y sin ella. */
    carasClaseAntes: (idClase: number) => number;
    carasClaseDespues: (idClase: number) => number;
    carasRacialAntes: number;
    carasRacialDespues: number;
}

/** Si ese nivel se tiró ya con el dado de la plantilla: la tiene desde la creación, lo ganó después o no cabe en el suyo. */
function tiradoConLaPlantilla(nivel: PersonajeCreateNivelDto, tirada: number, carasSinElla: number, idSesion: number): boolean {
    return idSesion < 1 || toInt(nivel.idSesion) > idSesion || tirada > carasSinElla;
}

/**
 * Los PG sin la plantilla. Un DG tirado antes de tenerla vuelve a su tirada; uno tirado ya con su dado (el vampiro, d12)
 * pasa al suyo por el método de las medias, como al adquirirla (`puntosGolpeTrasPlantilla`), y cada uno suma el modificador
 * de Constitución de después, al menos 1. Los que le dio la plantilla se van con lo que salió en ellos. Lo que no tiene su
 * tirada, con la media (`exacto: false`).
 */
export function puntosGolpeSinPlantilla(datos: EntradaPgSinPlantilla): { total: number; exacto: boolean; } {
    const [modA, modD] = [toInt(datos.modConAntes), toInt(datos.modConDespues)];
    const suya = (datos.entrada.colecciones?.plantillas ?? []).find((p) => toInt(p.idPlantilla) === toInt(datos.idPlantilla));
    const niveles = datos.entrada.niveles ?? [];
    let total = toInt(datos.entrada.personaje?.puntosGolpe);
    let exacto = true;
    const aOjo = (cambio: number) => {
        total += cambio;
        exacto = exacto && cambio === 0;
    };
    niveles.forEach((nivel) => {
        const carasA = toInt(datos.carasClaseAntes(toInt(nivel.idClase)));
        const carasD = toInt(datos.carasClaseDespues(toInt(nivel.idClase)));
        const tirada = toInt(nivel.pg?.tirada);
        if (!nivel.pg?.maximo && tirada < 1)
            return aOjo(carasA > 0 ? pasoDeDado(carasA, carasD) + modD - modA : 0);
        const aOtroDado = (valor: number, de: number, a: number) => Math.min(a, Math.max(1, valor + pasoDeDado(de, a)));
        const yaConElla = tiradoConLaPlantilla(nivel, tirada, carasD, toInt(suya?.idSesion));
        const con = nivel.pg?.maximo ? carasA : yaConElla ? tirada : aOtroDado(tirada, carasD, carasA);
        const sin = nivel.pg?.maximo ? carasD : yaConElla ? aOtroDado(tirada, carasA, carasD) : tirada;
        total += Math.max(1, sin + modD) - Math.max(1, con + modA);
    });
    const sinNivel = Math.max(0, toInt(datos.dgsAntes) - toInt(datos.dgsPlantilla) - niveles.length);
    aOjo(sinNivel * (pasoDeDado(toInt(datos.carasRacialAntes), toInt(datos.carasRacialDespues)) + modD - modA));
    for (let i = 0; i < toInt(datos.dgsPlantilla); i++) {
        const dg = pgDeUnDgGuardado({ tirada: suya?.tiradas?.[i] ?? null, maximo: false }, datos.carasPlantilla, datos.modConPlantilla);
        total -= dg.pg;
        exacto = exacto && dg.exacto;
    }
    return { total: Math.max(1, total), exacto };
}

/** Lo que le sobra a quien se queda con `dgs` y contaba además con los de la plantilla (*Manual del jugador*, tabla 3-2). */
export function loQueLeSobra(dgs: number, dgsPlantilla: number): string[] {
    const cuantos = (da: (nivel: number) => boolean) => Array.from({ length: Math.max(0, toInt(dgsPlantilla)) }, (_, i) => toInt(dgs) + i + 1).filter(da).length;
    const [dotes, aumentos] = [cuantos(daDotePorNivelDePersonaje), cuantos(daIncrementoPorNivelDePersonaje)];
    return [
        ...(dotes > 0 ? [`${dotes} ${dotes === 1 ? 'dote' : 'dotes'}`] : []),
        ...(aumentos > 0 ? [`${aumentos} ${aumentos === 1 ? 'aumento' : 'aumentos'} de característica`] : []),
    ];
}

export interface EntradaFichaSinPlantilla {
    entrada: PersonajeCreateRequestDto;
    antes: PersonajeCreateRequestDto;
    despues: PersonajeCreateRequestDto;
    idPlantilla: number;
    puntosGolpe: number;
    /** Las características que vuelve a tener, con su puntuación. */
    recuperadas?: Readonly<Partial<Record<Caracteristica, number>>>;
    /** Las dotes que dan sus mascotas, que se miran aparte (`sinLoQueYaNoDaLaMascota`). */
    dotesDeMascota?: ReadonlySet<number>;
}

/**
 * La ficha que se manda: la `entrada` con lo que cambia el motor al quitar la plantilla, sin ella, sin sus dotes y sin la
 * decisión de tenerla sin sus requisitos. El alineamiento, las clases y los niveles, los de ahora.
 */
export function fichaSinLaPlantilla(datos: EntradaFichaSinPlantilla): PersonajeCreateRequestDto {
    const { entrada, antes, despues, puntosGolpe } = datos;
    const ficha = fichaConLoDelMotor({ entrada, antes, despues, puntosGolpe, seConservan: SE_CONSERVAN_EN_PLANTILLA, quitarEn: QUITAR_EN });
    CARACTERISTICAS.filter((key) => datos.recuperadas?.[key] !== undefined).forEach((key) => {
        ficha.caracteristicas[clave(key)] = { ...ficha.caracteristicas[clave(key)], valor: toInt(datos.recuperadas![key]), perdido: false };
    });
    const col: any = ficha.colecciones;
    col.plantillas = (entrada.colecciones?.plantillas ?? []).map((p) => ({ idPlantilla: toInt(p.idPlantilla) }))
        .filter((p) => p.idPlantilla !== toInt(datos.idPlantilla));
    col.dotes = [...(col.dotes ?? [])];
    diferencia(antes.colecciones?.dotes ?? [], despues.colecciones?.dotes ?? []).quitados
        .filter((d) => !datos.dotesDeMascota?.has(toInt(d['idDote'])))
        .forEach((d) => sacarDoteDeLaFicha(col.dotes, toInt(d['idDote']), toInt(d['idExtra']), `${d['origen'] ?? ''}`));
    if (ficha.decisionesHomebrew)
        ficha.decisionesHomebrew = sinDecisionesDeDotesQueNoTiene(ficha.decisionesHomebrew, col.dotes)
            .filter((d) => d.tipo !== 'requisitos_plantilla' || toInt(d.idElemento) !== toInt(datos.idPlantilla));
    return ficha;
}

/** El personaje ya en el motor (`MotorDesdeFichaService.hidratar`), antes de quitarle la plantilla. */
export interface PersonajeEnElMotor {
    pj: Personaje;
    entrada: PersonajeCreateRequestDto;
    experiencia: ExperienciaPersonaje | null;
}

export interface SinLaPlantilla {
    ficha: PersonajeCreateRequestDto;
    cambios: CambioPlantilla[];
    /** Las características que recupera y cuya puntuación no está guardada: hay que decirla. */
    sinPuntuacion: Caracteristica[];
    /** Lo que le sobra por los DG que le daba la plantilla (`loQueLeSobra`). */
    sobra: string[];
}

/** La puntuación que queda si no se sabe la suya: la media de una persona corriente (*Manual del jugador*, pág. 8). */
const PUNTUACION_MEDIA = 10;

/**
 * Su ficha sin la plantilla y lo que cambia, con las `puntuaciones` que se hayan dicho. El motor se queda sin ella:
 * para volver a calcularla hay que volver a hidratarlo. `null` si no le encuentra la plantilla.
 */
export function calcularSinLaPlantilla(svc: NuevoPersonajeService, motor: MotorDesdeFichaService, { pj, entrada, experiencia }: PersonajeEnElMotor, plantilla: Plantilla,
    puntuaciones: Readonly<Partial<Record<Caracteristica, number>>> = {}): SinLaPlantilla | null {
    const pjAntes: Personaje = JSON.parse(JSON.stringify(svc.PersonajeCreacion));
    const antes = motor.cuerpoDelMotor(svc, entrada);
    const caras = () => new Map((entrada.niveles ?? []).map((n) => [toInt(n.idClase), svc.carasDadoGolpeDeClase(svc.claseDelCatalogo(n.idClase))] as const));
    const [carasAntes, carasRacialAntes, pgAptitudesAntes] = [caras(), svc.carasDadoGolpeRacial(), svc.pgDeAptitudes()];
    const rotasAntes = new Set(svc.dotesSinSusPrerrequisitos().map(claveDoteDeLaFicha));
    const dgsAntes = svc.nivelDeProgresionDe(pj);
    const dgsPlantilla = dgsDePlantilla(plantilla);

    const guardada = (key: Caracteristica) => toInt(entrada.caracteristicas?.[clave(key)]?.valor);
    const perdidas = CARACTERISTICAS.filter((key) => caracteristicasPerdidasDe(pjAntes)[key]);
    const puntuacion = Object.fromEntries(perdidas.map((key) => [key, guardada(key) || toInt(puntuaciones[key]) || PUNTUACION_MEDIA])) as Partial<Record<Caracteristica, number>>;
    const vuelven = svc.quitarPlantillaDeLaFicha(plantilla.Id, puntuacion);
    if (!vuelven)
        return null;
    // Lo que era su amo cambia: sus mascotas se vuelven a mirar, como al adquirirla.
    const mascotas = svc.ponerMascotasAlDia();
    const delAmo = svc.loQueDanLasMascotasAlAmo();
    const despues = motor.cuerpoDelMotor(svc, entrada);
    const carasDespues = caras();
    const pg = puntosGolpeSinPlantilla({
        entrada, idPlantilla: plantilla.Id, dgsAntes, dgsPlantilla,
        carasPlantilla: carasDado(plantilla.Licantronia_dg?.Dado),
        // La de su forma animal, con la que se sumaron (Manual de monstruos, «Licántropo»).
        modConPlantilla: caracteristicasPerdidasDe(pjAntes).Constitucion ? 0
            : modificadorCaracteristica(toInt(pjAntes.Constitucion) + toInt(plantilla.Modificadores_forma_animal?.Constitucion)),
        modConAntes: modConstitucionQueCuenta(pjAntes), modConDespues: modConstitucionQueCuenta(svc.PersonajeCreacion),
        carasClaseAntes: (id) => carasAntes.get(id) ?? 0, carasClaseDespues: (id) => carasDespues.get(id) ?? 0,
        carasRacialAntes, carasRacialDespues: svc.carasDadoGolpeRacial(),
    });
    const puntosGolpe = Math.max(1, pg.total + svc.cambioDePgPorLasDotes(antes, dgsAntes, despues, dgsAntes - dgsPlantilla) + svc.pgDeAptitudes() - pgAptitudesAntes);

    const rotas = svc.dotesSinSusPrerrequisitos();
    const marcar = rotas.filter((d) => !rotasAntes.has(claveDoteDeLaFicha(d)));
    const sinElla = fichaSinLaPlantilla({
        entrada, antes, despues, idPlantilla: plantilla.Id, puntosGolpe, dotesDeMascota: delAmo.dotes,
        recuperadas: Object.fromEntries(vuelven.map((key) => [key, puntuacion[key]])),
    });
    const ficha = marcarDotesSinPrerrequisitos(sinLoQueYaNoDaLaMascota(sinElla, antes, despues, delAmo), marcar,
        dotesQueVuelvenACumplir(entrada.colecciones?.dotes, rotas));

    const ahora = svc.PersonajeCreacion;
    const pgAntes = toInt(entrada.personaje.puntosGolpe);
    const nep = toInt(experiencia?.nivel);
    const nepDespues = Math.max(0, nep - ajusteDePlantillas([plantilla]) - dgsPlantilla);
    const px = filaDeLosPx(experiencia, nepDespues);
    const fila = (que: string, de: string, a: string, porque = ''): CambioPlantilla => ({ que, antes: de, ahora: a, porque });
    const nombresDeRasgos = (p: Personaje) => (p.Raciales ?? []).map((r) => `${r?.Nombre ?? ''}`.trim()).filter(Boolean);
    const pierde = (que: string, lista: string[]) => lista.length > 0 ? [fila(que, lista.join(', '), '')] : [];
    const cambios = [
        ...(experiencia && nep !== nepDespues ? [fila('NEP', `${nep}`, `${nepDespues}`, px?.porque)] : []),
        ...filasDelTipo(pjAntes, ahora, ''),
        ...filasDeCaracteristicas(pjAntes, ahora, ''),
        ...(puntosGolpe !== pgAntes ? [fila('Puntos de golpe', `${pgAntes}`, `${puntosGolpe}`, pg.exacto ? '' : 'aproximado: faltan tiradas')] : []),
        ...filasDePgYCombate(pjAntes, ahora, null, [], ''),
        ...pierde('Pierde las dotes', nombresNuevos(nombresDeDotes(ahora), nombresDeDotes(pjAntes))),
        ...pierde('Pierde los rasgos', nombresNuevos(nombresDeRasgos(ahora), nombresDeRasgos(pjAntes))),
        ...pierde('Deja de cumplir los prerrequisitos de', marcar.map((d) => d.nombre)),
        ...cambiosDeLasMascotas(entrada, () => ficha, mascotas, svc.nombresDeLoQueEligeLaMascota()),
    ];
    return { ficha, cambios, sinPuntuacion: vuelven.filter((key) => guardada(key) < 1), sobra: loQueLeSobra(dgsAntes - dgsPlantilla, dgsPlantilla) };
}
