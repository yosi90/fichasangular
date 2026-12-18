import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { DatoFranja, chakrasDondeSeMoldea, unirLista } from 'src/app/components/detalles/ficha';
import {
    Chakra,
    FormacionIncarnumDto,
    FormacionIncarnumFusionDto,
    Fusion,
    PersonajeIncarnum,
    PersonajeIncarnumReceptaculo,
} from 'src/app/interfaces/incarnum';
import {
    AlineamientoParaFusiones,
    FalloFormacion,
    capacidadesDeFormacion,
    chakrasAbiertos,
    claveFuenteIncarnum,
    componentesDelMoldeado,
    esenciaInvertida,
    fusionesALaVez,
    fusionesMoldeables,
    fusionesPorChakra,
    idsChakrasNoDisponibles,
    validarFormacionIncarnum,
    vinculosALaVez,
    vinculosDeFusion,
} from 'src/app/services/utils/incarnum';
import { toInt } from 'src/app/services/utils/normalizacion';

/** Una lista de fusiones que puede moldear: la de una de sus clases, la de un racial que moldea o las que eligió con una dote. */
interface ListaFusiones {
    clave: string;
    titulo: string;
    idClase: number | null;
    /** El racial que moldea como una clase (el dragón de incarnum); `null` en una clase o en las de dotes. */
    idRacial: number | null;
    fusiones: Fusion[];
}

/** Una fusión de la lista, con dónde se puede moldear ahora y por qué no, si no se puede. */
interface FilaLista {
    fusion: Fusion;
    chakras: string;
    moldeada: boolean;
    opciones: { idChakra: number; nombre: string; }[];
    motivo: string;
}

/**
 * Un chakra de la tabla de la derecha: la fusión moldeada en él, sus vínculos posibles y su esencia. Con Chakra doble, una
 * fila por fusión del chakra (y una libre mientras quepa otra).
 */
interface FilaChakra {
    clave: string;
    idChakra: number;
    nombre: string;
    fusion: Fusion | null;
    vinculos: { idChakra: number; texto: string; activo: boolean; motivo: string; cerrado: boolean; }[];
    /**
     * Con qué componente de su alineamiento la moldea, si tiene dos que valen (la casulla planar del caótico bueno; tanda
     * 8z): uno por componente, con la energía que da. Vacío en las demás.
     */
    componentes: { idActitud: number; texto: string; activo: boolean; }[];
    nota: string;
    esencia: number;
    motivoMas: string;
    motivoMenos: string;
    conError: boolean;
}

/** Un receptáculo (dote, racial o aptitud de clase) con su esencia. */
interface FilaReceptaculo {
    receptaculo: PersonajeIncarnumReceptaculo;
    etiqueta: string;
    esencia: number;
    motivoMas: string;
    motivoMenos: string;
    conError: boolean;
}

const ETIQUETA_RECEPTACULO: Record<string, string> = { dote: 'Dote', racial: 'Racial', especial: 'Aptitud' };

/**
 * El paso «Formación» de la creación (Magic of Incarnum, decisión 4 de la fase 0, opción B; lienzo `Formacion.dc.html`):
 * opcional. Moldear fusiones de la lista de su clase (o de las elegidas con una dote) en chakras libres, vincularlas a
 * los chakras abiertos y repartir la esencia entre fusiones y receptáculos, con los límites del bloque `incarnum`. Cada
 * cambio se comprueba como lo hará la API (`validarFormacionIncarnum`, los mismos códigos); la API decide al guardar y,
 * si no la acepta, su error llega en `errorApi`. Emite la formación al continuar, o `saltar`.
 */
@Component({
    selector: 'app-formacion-incarnum',
    templateUrl: './formacion-incarnum.component.html',
    styleUrls: ['./formacion-incarnum.component.sass'],
    standalone: false
})
export class FormacionIncarnumComponent implements OnChanges {
    /** El bloque `incarnum` del personaje, calculado como la API, sin formación. */
    @Input() bloque: PersonajeIncarnum | null = null;
    @Input() fusiones: Fusion[] = [];
    /** El catálogo de chakras, para su orden y sus nombres. */
    @Input() chakras: Chakra[] = [];
    @Input() alineamiento: AlineamientoParaFusiones = { actitudes: [], descriptoresSinAlineamiento: [] };
    /** La formación que ya tenía (al volver tras un error de la API). */
    @Input() inicial: FormacionIncarnumDto | null = null;
    /** El error de la API al guardar la formación (sus códigos de `docs/publica/INCARNUM.md`). */
    @Input() errorApi: FalloFormacion | null = null;
    @Input() guardando = false;

    @Output() confirmar = new EventEmitter<FormacionIncarnumDto>();
    @Output() saltar = new EventEmitter<void>();
    @Output() fusionDetalles = new EventEmitter<number>();

    formacion: FormacionIncarnumDto = { fusiones: [], receptaculos: [] };
    listas: ListaFusiones[] = [];
    listaActiva = '';
    filasLista: FilaLista[] = [];
    filasChakras: FilaChakra[] = [];
    filasReceptaculos: FilaReceptaculo[] = [];
    franja: DatoFranja[] = [];
    fallo: FalloFormacion | null = null;
    /** La fusión o el receptáculo que señala el error de la API. */
    private claveConErrorApi = '';

    ngOnChanges(): void {
        if (this.inicial && this.formacion.fusiones.length < 1 && this.formacion.receptaculos.length < 1)
            this.formacion = { fusiones: [...this.inicial.fusiones], receptaculos: [...this.inicial.receptaculos] };
        this.listas = this.construirListas();
        if (!this.listas.some((lista) => lista.clave === this.listaActiva))
            this.listaActiva = this.listas[0]?.clave ?? '';
        this.claveConErrorApi = this.claveDelCampo(this.errorApi?.field ?? '');
        this.recalcular();
    }

    get listaActual(): ListaFusiones | null {
        return this.listas.find((lista) => lista.clave === this.listaActiva) ?? null;
    }

    get nota(): string {
        if (this.fallo)
            return this.fallo.mensaje;
        return 'Es la formación con la que empieza a jugar: cada mañana puede cambiarla, y la esencia de los crisoles se reasigna en cada asalto.';
    }

    elegirLista(clave: string): void {
        this.listaActiva = clave;
        this.recalcular();
    }

    moldear(fila: FilaLista, idChakra: number): void {
        const nueva = this.conFusion(fila.fusion, idChakra);
        if (nueva)
            this.aplicar(nueva);
    }

    quitar(idFusion: number): void {
        this.aplicar({ ...this.formacion, fusiones: this.formacion.fusiones.filter((f) => f.idFusion !== idFusion) });
    }

    /** Pulsar un vínculo: lo quita si está o lo pone (como segundo vínculo si vale, el del tótem; si no, en lugar del que tenía). */
    vincular(idFusion: number, idChakra: number): void {
        const nueva = this.conVinculo(idFusion, idChakra);
        if (nueva)
            this.aplicar(nueva);
    }

    /** Elegir el componente del alineamiento con que la moldea (la casulla planar; tanda 8z). */
    elegirComponente(idFusion: number, idActitud: number): void {
        if (this.formacion.fusiones.some((f) => f.idFusion === idFusion))
            this.aplicar({
                ...this.formacion,
                fusiones: this.formacion.fusiones.map((f) => f.idFusion === idFusion ? { ...f, idActitud } : f),
            });
    }

    cambiarEsenciaFusion(idFusion: number, delta: number): void {
        const nueva = this.conEsenciaFusion(idFusion, delta);
        if (nueva && !this.motivoEsencia(nueva, delta))
            this.aplicar(nueva);
    }

    cambiarEsenciaReceptaculo(r: PersonajeIncarnumReceptaculo, delta: number): void {
        const nueva = this.conEsenciaReceptaculo(r, delta);
        if (nueva && !this.motivoEsencia(nueva, delta))
            this.aplicar(nueva);
    }

    continuar(): void {
        if (this.fallo || this.guardando)
            return;
        this.confirmar.emit({
            // El segundo vínculo, solo si lo tiene (el doble vínculo del tótem), el racial, solo en una de un racial, y el
            // componente del alineamiento, solo en la que lo elige (la casulla planar).
            fusiones: this.formacion.fusiones.map(({ idChakraSegundoVinculo, idRacial, idActitud, ...f }) => ({
                ...f,
                ...(idChakraSegundoVinculo ? { idChakraSegundoVinculo } : {}),
                ...(idRacial ? { idRacial } : {}),
                ...(idActitud ? { idActitud } : {}),
            })),
            receptaculos: this.formacion.receptaculos.filter((r) => r.esencia > 0).map((r) => ({ ...r })),
        });
    }

    porClave(_indice: number, fila: FilaChakra): string {
        return fila.clave;
    }

    verFusion(id: number): void {
        if (id > 0)
            this.fusionDetalles.emit(id);
    }

    private aplicar(nueva: FormacionIncarnumDto): void {
        this.formacion = nueva;
        this.claveConErrorApi = '';
        this.recalcular();
    }

    /**
     * La lista de cada clase con moldeado (las que su alineamiento deja, si la clase lo limita), la de cada racial que moldea
     * como una clase (el dragón de incarnum) y la de las dotes.
     */
    private construirListas(): ListaFusiones[] {
        const listas: ListaFusiones[] = (this.bloque?.clases ?? [])
            .filter((clase) => clase.fusionesMaximas > 0)
            .map((clase) => {
                // La de su clase o, con el moldeado de un nivel de sustitución o de un racial, la de otra (el monje skarn y el
                // dragón de incarnum: la del nacido del alma).
                const lista = clase.lista ?? { id: clase.id, nombre: clase.nombre };
                const deRacial = clase.origen === 'racial';
                return {
                    clave: claveFuenteIncarnum(clase),
                    titulo: lista.id === clase.id && !deRacial ? `Lista de ${clase.nombre}` : `Lista de ${lista.nombre} (${clase.nombre})`,
                    idClase: deRacial ? null : clase.id,
                    idRacial: deRacial ? clase.id : null,
                    fusiones: fusionesMoldeables(lista.id, clase.limitadoPorAlineamiento, this.fusiones, this.alineamiento),
                };
            });
        const deDotes = (this.bloque?.fusionesDeDotes ?? [])
            .map((d) => this.fusiones.find((f) => f.Id === d.fusion.id))
            .filter((f): f is Fusion => !!f);
        if (deDotes.length > 0)
            listas.push({ clave: 'dotes', titulo: 'Elegidos con dotes', idClase: null, idRacial: null, fusiones: deDotes });
        return listas;
    }

    private recalcular(): void {
        const bloque = this.bloque;
        this.fallo = validarFormacionIncarnum(this.formacion, bloque, this.fusiones, this.alineamiento, this.nombresChakras());
        const lista = this.listaActual;
        this.filasLista = (lista?.fusiones ?? []).map((fusion) => this.filaLista(fusion, lista!));
        this.filasChakras = this.construirFilasChakras();
        this.filasReceptaculos = (bloque?.receptaculos ?? []).map((r) => {
            const esencia = this.formacion.receptaculos.find((x) => x.tipo === r.tipo && x.id === r.id)?.esencia ?? 0;
            return {
                receptaculo: r,
                etiqueta: ETIQUETA_RECEPTACULO[r.tipo] ?? r.tipo,
                esencia,
                motivoMas: this.motivoEsencia(this.conEsenciaReceptaculo(r, 1), 1),
                motivoMenos: esencia > 0 ? '' : 'Ya está a 0.',
                conError: this.claveConErrorApi === `receptaculo:${r.tipo}:${r.id}` || this.esCampoDelFallo(r),
            };
        });
        this.franja = this.construirFranja();
    }

    private filaLista(fusion: Fusion, lista: ListaFusiones): FilaLista {
        const moldeada = this.formacion.fusiones.some((f) => f.idFusion === fusion.Id);
        const limites = fusionesPorChakra(this.bloque);
        const lleno = (id: number) => this.formacion.fusiones.filter((f) => f.idChakra === id).length >= (limites.get(id) ?? 1);
        const noDisponibles = idsChakrasNoDisponibles(this.bloque);
        const opciones = fusion.Chakras.filter((c) => c.Ocupa && !lleno(c.Id) && !noDisponibles.has(c.Id))
            .map((c) => ({ idChakra: c.Id, nombre: c.Nombre }));
        let motivo = '';
        if (!moldeada) {
            if (opciones.length < 1)
                motivo = fusion.Chakras.some((c) => c.Ocupa && !noDisponibles.has(c.Id))
                    ? 'Sus chakras ya tienen otro crisol.'
                    : 'Sin Constitución no tiene su chakra.';
            else {
                // Con dos componentes que valen (la casulla planar), se prueba con uno: el que elija después no cambia nada más.
                const prueba = this.conFusion(fusion, opciones[0].idChakra, lista, componentesDelMoldeado(fusion, this.alineamiento.actitudes)[0]?.Id ?? null);
                const fallo = prueba ? this.falloNuevo(prueba) : null;
                motivo = fallo ? fallo.mensaje : '';
            }
        }
        return {
            fusion,
            chakras: unirLista(chakrasDondeSeMoldea(fusion).map((c) => c.Nombre), 'o'),
            moldeada,
            opciones: motivo ? [] : opciones,
            motivo,
        };
    }

    private construirFilasChakras(): FilaChakra[] {
        // Sin los chakras que no tiene (sin Constitución, el del alma).
        const noDisponibles = idsChakrasNoDisponibles(this.bloque);
        const enListas = new Set(this.listas.flatMap((l) => l.fusiones)
            .flatMap((f) => f.Chakras.filter((c) => c.Ocupa && !noDisponibles.has(c.Id)).map((c) => c.Id)));
        this.formacion.fusiones.forEach((f) => enListas.add(f.idChakra));
        const orden = this.chakras.length > 0
            ? this.chakras.filter((c) => enListas.has(c.Id)).map((c) => ({ id: c.Id, nombre: c.Nombre }))
            : Array.from(enListas).map((id) => ({ id, nombre: this.nombresChakras().get(id) ?? `#${id}` }));
        const limites = fusionesPorChakra(this.bloque);
        return orden.flatMap((chakra) => {
            const enChakra = this.formacion.fusiones.filter((x) => x.idChakra === chakra.id);
            // Una fila por fusión y, mientras quepa otra (Chakra doble), una libre.
            const filas: (FormacionIncarnumFusionDto | null)[] = [...enChakra];
            if (enChakra.length < (limites.get(chakra.id) ?? 1))
                filas.push(null);
            return filas.map((f) => this.filaChakra(chakra, f));
        });
    }

    private filaChakra(chakra: { id: number; nombre: string; }, f: FormacionIncarnumFusionDto | null): FilaChakra {
        const fusion = f ? this.fusiones.find((x) => x.Id === f.idFusion) ?? null : null;
        const noDisponibles = idsChakrasNoDisponibles(this.bloque);
        const opciones = f && fusion ? fusion.Chakras
            .filter((c) => c.Vinculo && (c.Id === f.idChakra || !c.Ocupa) && !noDisponibles.has(c.Id))
            .map((c) => {
                const activo = vinculosDeFusion(f).includes(c.Id);
                const prueba = activo ? null : this.conVinculo(f.idFusion, c.Id);
                const fallo = prueba ? this.falloNuevo(prueba) : null;
                return {
                    idChakra: c.Id,
                    texto: c.Id === f.idChakra ? (activo ? 'Vinculada' : 'Vincular') : (activo ? `Vinculada a ${c.Nombre}` : `Vincular a ${c.Nombre}`),
                    activo,
                    motivo: fallo?.mensaje ?? '',
                    cerrado: fallo?.code === 'chakra_cerrado',
                };
            }) : [];
        // Los chakras aún cerrados no se ofrecen: la nota lo dice.
        const vinculos = opciones.filter((v) => v.activo || !v.cerrado);
        const nota = !f ? '' : opciones.length < 1 ? 'sin vínculo' : vinculos.length < 1 ? 'chakra aún cerrado' : '';
        const esencia = f?.esencia ?? 0;
        const candidatos = f && fusion ? componentesDelMoldeado(fusion, this.alineamiento.actitudes) : [];
        const componentes = candidatos.length < 2 ? [] : candidatos.map((a) => {
            const energias = (fusion?.Resistencias_energia ?? []).filter((r) => toInt(r.Id_actitud) === a.Id).map((r) => `${r.Tipo ?? ''}`.toLowerCase());
            return { idActitud: a.Id, texto: energias.length > 0 ? `${a.Nombre}: ${unirLista(energias, 'y')}` : a.Nombre, activo: toInt(f?.idActitud) === a.Id };
        });
        return {
            clave: `${chakra.id}:${f?.idFusion ?? 'libre'}`,
            idChakra: chakra.id,
            nombre: chakra.nombre,
            fusion,
            vinculos,
            componentes,
            nota,
            esencia,
            motivoMas: f ? this.motivoEsencia(this.conEsenciaFusion(f.idFusion, 1), 1) : '',
            motivoMenos: esencia > 0 ? '' : 'Ya está a 0.',
            conError: !!f && (this.claveConErrorApi === `fusion:${this.formacion.fusiones.indexOf(f)}` || this.esCampoDelFallo(f)),
        };
    }

    private construirFranja(): DatoFranja[] {
        const bloque = this.bloque;
        if (!bloque)
            return [];
        const maximo = fusionesALaVez(bloque);
        const vinculos = vinculosALaVez(bloque);
        const idsAbiertos = new Set(chakrasAbiertos(bloque).map((chakra) => chakra.id));
        const abiertos = this.chakras.filter((c) => idsAbiertos.has(c.Id)).map((c) => c.Nombre.toLowerCase());
        const capacidades = bloque.clases.map((c) => `${c.capacidadFusiones} en crisoles de ${c.nombre}`);
        const receptaculoDote = bloque.receptaculos.find((r) => r.tipo === 'dote');
        return [
            { etiqueta: 'Crisoles moldeados', valor: this.formacion.fusiones.length, detalle: `de ${maximo}` },
            {
                etiqueta: 'Vínculos',
                // El doble vínculo gasta dos.
                valor: this.formacion.fusiones.reduce((suma, f) => suma + vinculosDeFusion(f).length, 0),
                detalle: [`de ${vinculos}`, unirLista(abiertos, 'o')].filter(Boolean).join(' · '),
            },
            { etiqueta: 'Esencia repartida', valor: esenciaInvertida(this.formacion), detalle: `de ${bloque.reserva.total}` },
            {
                etiqueta: 'Capacidad',
                valor: bloque.capacidad.basica,
                detalle: [...capacidades, receptaculoDote ? `${receptaculoDote.capacidad} en dotes` : ''].filter(Boolean).join(' · '),
            },
        ];
    }

    /**
     * La formación con la fusión moldeada en ese chakra (de la lista activa: su clase o su racial), o `null` si ya estaba.
     * Con un solo componente de su alineamiento que vale (la casulla planar del legal neutral), con ese; con dos, sin
     * ninguno hasta que lo elija (`idActitud`, salvo el que se pase).
     */
    private conFusion(fusion: Fusion, idChakra: number, lista: ListaFusiones | null = this.listaActual,
        idActitud: number | null = null): FormacionIncarnumDto | null {
        if (this.formacion.fusiones.some((f) => f.idFusion === fusion.Id))
            return null;
        const candidatos = componentesDelMoldeado(fusion, this.alineamiento.actitudes);
        const actitud = idActitud ?? (candidatos.length === 1 ? candidatos[0].Id : null);
        const nueva: FormacionIncarnumFusionDto = {
            idFusion: fusion.Id, idClase: lista?.idClase ?? null, ...(lista?.idRacial ? { idRacial: lista.idRacial } : {}),
            idChakra, idChakraVinculo: null, ...(actitud ? { idActitud: actitud } : {}), esencia: 0,
        };
        return { ...this.formacion, fusiones: [...this.formacion.fusiones, nueva] };
    }

    /**
     * La formación tras pulsar el vínculo a ese chakra de la fusión: si ya lo tiene, sin él (el segundo pasa a ser el
     * primero); si no, como segundo vínculo cuando vale (el doble vínculo del tótem) y, si no, en lugar del que tenía.
     */
    private conVinculo(idFusion: number, idChakra: number): FormacionIncarnumDto | null {
        const f = this.formacion.fusiones.find((x) => x.idFusion === idFusion);
        if (!f)
            return null;
        const con = (cambio: Partial<FormacionIncarnumFusionDto>): FormacionIncarnumDto => ({
            ...this.formacion, fusiones: this.formacion.fusiones.map((x) => x === f ? { ...x, ...cambio } : x),
        });
        const segundo = f.idChakraSegundoVinculo ?? null;
        if (f.idChakraVinculo === idChakra)
            return con({ idChakraVinculo: segundo, idChakraSegundoVinculo: null });
        if (segundo === idChakra)
            return con({ idChakraSegundoVinculo: null });
        if (!f.idChakraVinculo)
            return con({ idChakraVinculo: idChakra, idChakraSegundoVinculo: null });
        const doble = con({ idChakraSegundoVinculo: idChakra });
        return this.falloNuevo(doble) ? con({ idChakraVinculo: idChakra, idChakraSegundoVinculo: null }) : doble;
    }

    private conEsenciaFusion(idFusion: number, delta: number): FormacionIncarnumDto | null {
        const f = this.formacion.fusiones.find((x) => x.idFusion === idFusion);
        if (!f || f.esencia + delta < 0)
            return null;
        return { ...this.formacion, fusiones: this.formacion.fusiones.map((x) => x === f ? { ...x, esencia: x.esencia + delta } : x) };
    }

    private conEsenciaReceptaculo(r: PersonajeIncarnumReceptaculo, delta: number): FormacionIncarnumDto | null {
        const actual = this.formacion.receptaculos.find((x) => x.tipo === r.tipo && x.id === r.id);
        const esencia = (actual?.esencia ?? 0) + delta;
        if (esencia < 0)
            return null;
        const receptaculos = actual
            ? this.formacion.receptaculos.map((x) => x === actual ? { ...x, esencia } : x)
            : [...this.formacion.receptaculos, { tipo: r.tipo, id: r.id, esencia }];
        return { ...this.formacion, receptaculos };
    }

    /** Por qué no se puede subir la esencia (pasa de la capacidad o de la reserva), o vacío si se puede. */
    private motivoEsencia(nueva: FormacionIncarnumDto | null, delta: number): string {
        if (!nueva)
            return delta < 0 ? 'Ya está a 0.' : '';
        if (delta < 0)
            return '';
        const fallo = validarFormacionIncarnum(nueva, this.bloque, this.fusiones, this.alineamiento, this.nombresChakras());
        return fallo && (fallo.code === 'capacidad_superada' || fallo.code === 'esencia_insuficiente') ? fallo.mensaje : '';
    }

    /** El fallo que añadiría un cambio (si ya había uno igual, no cuenta: no es culpa del cambio). */
    private falloNuevo(nueva: FormacionIncarnumDto): FalloFormacion | null {
        const fallo = validarFormacionIncarnum(nueva, this.bloque, this.fusiones, this.alineamiento, this.nombresChakras());
        if (!fallo || (this.fallo && fallo.code === this.fallo.code && fallo.field === this.fallo.field))
            return null;
        return fallo;
    }

    private nombresChakras(): Map<number, string> {
        return new Map(this.chakras.map((c) => [c.Id, c.Nombre]));
    }

    /** La fila que señala un `field` de la API: «incarnum.fusiones[2]…» o «incarnum.receptaculos[0]…». */
    private claveDelCampo(campo: string): string {
        const fusion = /^incarnum\.fusiones\[(\d+)\]/.exec(campo);
        if (fusion)
            return `fusion:${fusion[1]}`;
        const receptaculo = /^incarnum\.receptaculos\[(\d+)\]/.exec(campo);
        if (receptaculo) {
            const r = this.formacion.receptaculos[Number(receptaculo[1])];
            return r ? `receptaculo:${r.tipo}:${r.id}` : '';
        }
        return '';
    }

    /** Si el fallo de la comprobación de la web señala esta fusión o este receptáculo. */
    private esCampoDelFallo(item: FormacionIncarnumFusionDto | PersonajeIncarnumReceptaculo): boolean {
        const campo = this.fallo?.field ?? '';
        if ('idFusion' in item) {
            const indice = this.formacion.fusiones.indexOf(item);
            return indice >= 0 && campo.startsWith(`incarnum.fusiones[${indice}]`);
        }
        const indice = this.formacion.receptaculos.findIndex((r) => r.tipo === item.tipo && r.id === item.id);
        return indice >= 0 && campo.startsWith(`incarnum.receptaculos[${indice}]`);
    }

    /**
     * Lo que admite cada fusión de la formación (su capacidad con la de más de las clases y las dotes de una sola fusión),
     * para el tooltip.
     */
    capacidadDe(idFusion: number): number | null {
        if (!this.bloque)
            return null;
        const indice = this.formacion.fusiones.findIndex((f) => f.idFusion === idFusion);
        if (indice < 0)
            return null;
        const { bases, extra } = capacidadesDeFormacion(this.bloque, this.formacion.fusiones, this.fusiones);
        return bases[indice] + (extra?.[indice] ?? 0);
    }
}
