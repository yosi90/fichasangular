export type CacheEntityKey =
    | "monstruos"
    | "monstruos_indice"
    | "familiares"
    | "companeros"
    | "familiares_progresion"
    | "razas"
    | "manuales"
    | "manuales_asociados"
    | "tipos_criatura"
    | "subtipos"
    | "rasgos"
    | "conjuros"
    | "extras"
    | "dotes"
    | "clases"
    | "especiales"
    | "escuelas_conjuros"
    | "disciplinas_conjuros"
    | "subdisciplinas_conjuros"
    | "alineamientos"
    | "alineamientos_basicos"
    | "alineamientos_combinaciones"
    | "alineamientos_prioridades"
    | "alineamientos_preferencia_ley"
    | "alineamientos_preferencia_moral"
    | "actitudes"
    | "maniobrabilidades"
    | "tipos_dado"
    | "componentes_conjuros"
    | "tiempos_lanzamiento"
    | "alcances_conjuros"
    | "descriptores_conjuros"
    | "habilidades"
    | "habilidades_custom"
    | "idiomas"
    | "enemigos_predilectos"
    | "tamanos"
    | "armas"
    | "armaduras"
    | "equipo_catalogos"
    | "materiales"
    | "municiones"
    | "encantamientos"
    | "conjuntos_objetos"
    | "grupos_armas"
    | "grupos_armaduras"
    | "dominios"
    | "regiones"
    | "ambitos"
    | "pabellones"
    | "deidades"
    | "plantillas"
    | "ventajas_desventajas"
    | "fusiones"
    | "chakras"
    | "trucos"
    | "companeros_progresion"
    | "raciales"
    | "capacidades_carga";

export interface CacheContractEntry {
    key: CacheEntityKey;
    label: string;
    schemaVersion: number;
}

export const CACHE_CONTRACT_MANIFEST: CacheContractEntry[] = [
    // 21 con la `Especial` de cada fila de `Niveles_clase` (la aptitud que la abre); `familiares` y `companeros` 18, igual;
    // `familiares_progresion` 3, con `Pg_mayores` en cada pseudoplantilla; y `clases` 27, con `Solo_lista_propia` en la
    // `Mascota` de cada aptitud (catalogos.md, «Las mascotas de los niveles de sustitución»; 2026-11-26).
    // 24 con `Raza` (su raza de PNJ, `{ Id, Nombre, Solo_pnj }`) y `Avance` (`Segun_clase`, `Rangos_dg`): fase 5, tanda 3a.
    // 25 con los `Crisoles` típicos de su bloque (Magic of Incarnum; API 1.30.0) y el `Moldeado` de sus raciales.
    // 26 con la esencia por DG de sus raciales (las chispas de alma; API 1.33.0).
    // 27 con las dotes de la 22 dentro (la dote épica como regla, tanda 2 de las reglas épicas; API 1.39.0).
    // 28 con las dotes de la 23 dentro (las dotes de una clase lanzadora, tanda 4 de las reglas épicas; API 1.41.0).
    // 29 con las dotes de la 24 dentro (los totales épicos, tanda 8a de las reglas épicas; API 1.45.0).
    // 30 con las dotes de la 25 dentro (tanda 8b de las reglas épicas; API 1.46.0).
    // 31 con las dotes de la 26 dentro (tanda 8d de las reglas épicas; API 1.48.0).
    // 32 con las dotes de la 27 dentro (tanda 8e de las reglas épicas; API 1.49.0).
    // 33 con las dotes de la 28 dentro (tanda 8g de las reglas épicas; API 1.52.0).
    // 34 con las dotes de la 29 dentro (tanda 8h de las reglas épicas; API 1.53.0).
    // 35 con las dotes de la 30 dentro (correcciones del máster a la tanda 8i; API 1.54.0).
    // 36 con `Tamano_amo` y `Cierra_la_lista` en cada fila de `Niveles_clase` (tanda 8j; API 1.55.0).
    // 37 con `Veces` en el `Contexto` de la dote que su monstruo tiene más de una vez («Dureza (2)»; tanda 8o; API 1.60.0).
    // 38 con `Resistencias_energia` (`[{ Id_tipo, Tipo, Valor, Se_suma }]`) en sus raciales (tanda 8w; API 1.67.0).
    // 39 con `Resistencias_energia` (`[{ Id_tipo, Tipo, Valor }]`) en cada uno de sus `Crisoles` (tanda 8y; API 1.69.0).
    // 40, con `Vulnerabilidades_energia` e `Inmunidades_energia` en sus raciales (tanda 8z; API 1.70.0).
    // 41 con las dotes de la 36 dentro (el prerrequisito `exclusiva`) (contenido de los manuales, lote 1; API 1.72.0).
    // 43 con los puntos de poder de los rasgos y las dotes completos que lleva (`Puntos_poder`…; API 1.81.0).
    // 44, con las dotes de la 43 dentro (API 1.85.0).
    // 45, con las dotes de la 44 dentro (API 1.86.0).
    // 46, con las dotes de la 45 dentro (API 1.87.0).
    // 47, con las dotes de la 46 dentro (API 1.88.0).
    // 50, con `Lanzamiento` (los que lanzan conjuros como una clase).
    { key: "monstruos", label: "Monstruos", schemaVersion: 50 },
    // El índice ligero de los monstruos (`MonstruosIndice/<id>`; catalogos.md, «El índice ligero de los monstruos»):
    // lo que leen el listado, la búsqueda global y los selectores; el detalle, de `Monstruos/<id>` (2026-11-26).
    // 2 con `Montura`: alguna fila de su lista es de una montura (tanda 8j; API 1.55.0).
    { key: "monstruos_indice", label: "Índice de los monstruos", schemaVersion: 2 },
    // `familiares` y `companeros` 21 con las dotes de la 22 dentro (la dote épica como regla, tanda 2 de las reglas épicas; API 1.39.0).
    // 22, con las de la 23 (tanda 4 de las reglas épicas; API 1.41.0).
    // 23, con las de la 24 (los totales épicos, tanda 8a de las reglas épicas; API 1.45.0).
    // 24, con las de la 25 (tanda 8b de las reglas épicas; API 1.46.0).
    // 25, con las de la 26 (tanda 8d de las reglas épicas; API 1.48.0).
    // 26, con las de la 27 (tanda 8e de las reglas épicas; API 1.49.0).
    // 27, con las de la 28 (tanda 8g de las reglas épicas; API 1.52.0).
    // 28, con las de la 29 (tanda 8h de las reglas épicas; API 1.53.0).
    // 29, con las de la 30 (correcciones del máster a la tanda 8i; API 1.54.0).
    // 30, con `Tamano_amo` y `Cierra_la_lista` en cada fila de `Niveles_clase` (tanda 8j; API 1.55.0).
    // 31, con `Veces` en las dotes de su monstruo (tanda 8o; API 1.60.0).
    // 32, con ídem en los raciales de su monstruo (tanda 8z; API 1.70.0).
    // 33, con las dotes de la 36 en su monstruo (el prerrequisito `exclusiva`) (contenido de los manuales, lote 1; API 1.72.0).
    // 35 con los puntos de poder de los rasgos y las dotes completos que lleva (`Puntos_poder`…; API 1.81.0).
    // 36, con las dotes de la 43 dentro (API 1.85.0).
    // 37, con las dotes de la 44 dentro (API 1.86.0).
    // 38, con las dotes de la 45 dentro (API 1.87.0).
    // 39, con las dotes de la 46 dentro (API 1.88.0).
    { key: "familiares", label: "Familiares", schemaVersion: 41 },
    // `companeros` 32, con el león marino y el aracnófago en la lista de Bestia compañera (tanda 8w; API 1.67.0).
    // 33, con ídem en los raciales de su monstruo (tanda 8z; API 1.70.0).
    // 34, ídem (contenido de los manuales, lote 1; API 1.72.0).
    // 36 con los puntos de poder de los rasgos y las dotes completos que lleva (`Puntos_poder`…; API 1.81.0).
    // 37, con las dotes de la 43 dentro (API 1.85.0).
    // 38, con las dotes de la 44 dentro (API 1.86.0).
    // 39, con las dotes de la 45 dentro (API 1.87.0).
    // 40, con las dotes de la 46 dentro (API 1.88.0).
    { key: "companeros", label: "Compañeros animales", schemaVersion: 42 },
    // 4 con `Repite_cada` en cada aptitud (el Conjuro de familiar del familiar épico, al 21 y cada 10; tanda 8i; API 1.54.0).
    { key: "familiares_progresion", label: "Progresión del familiar", schemaVersion: 4 },
    // 27 desde la `Progresion` de cada racial (lo que crece con los DG o llega por nivel, 2026-11-12) y 28 desde sus
    // `Bonificadores_condicionales` (el +1 al ataque contra orcos, la esquiva contra gigantes; 2026-11-12); 29 desde
    // `Cd_dg_totales` de cada racial y `Elige_opcional` en su `Progresion` (rama `mutadas/creacion-resto`, 2026-11-12).
    // `Bonificadores_condicionales` (el +1 al ataque contra orcos, la esquiva contra gigantes; 2026-11-12); 30 desde su
    // `Condicion` `null` si cuentan siempre y el `Apila` de su tipo (la esquiva del svirfneblin; 2026-11-12); 31 con
    // `Cuenta_toque` y `Cuenta_desprevenido` de su tipo y su `Caracteristica` y `Cantidad_del_valor` (los sigilos de poder).
    // 32 con `Tope_dg` en cada bonificador (krau), `Cifra_ficha` en su `Objetivo` y `Campo_ficha` en su tipo.
    // 38 con `Solo_pnj` y `Monstruo` (`{ Id, Nombre }`): la raza de PNJ de un monstruo (fase 5, tanda 3a).
    // 40 con el `Moldeado` de cada racial (el dragón de incarnum, el gigante totémico; API 1.30.0).
    // 41 con `Avance_dg` y `Pg_adicionales` (el avance por DG de un PNJ, fase 5, tanda 5b; API 1.33.0).
    // 42 con `Cd_bonificador` en cada racial (el +2 racial del veneno del diablillo; API 1.34.0).
    // 43 con `Dotes_epicas_desde_categoria` (`{ Id, Nombre }` o `null`) y `Dotes_epicas_sin_nivel_epico` (la dote épica como regla, tanda 2 de las reglas épicas; API 1.39.0).
    // 44 con `Dotes_por_nivel_lanzador` (`[{ Dote, Desde, Cada }]`: la Capacidad de conjuros mejorada de los dragones épicos) y las dotes de la 23 dentro (tanda 4 de las reglas épicas; API 1.41.0).
    // 45 con `Resistencias_energia` (`[{ Tipo: { Id, Nombre }, Valor }]`: las que da la raza como dato) y las dotes de la 29
    // dentro (tanda 8h de las reglas épicas; API 1.53.0).
    // 46 con las dotes de la 30 dentro (correcciones del máster a la tanda 8i; API 1.54.0).
    // 47 con `Con_dominios` en la `Clase` de su `Lanzamiento` (la clase del lanzamiento racial tiene dominios: la androesfinge;
    // tanda 8m de las reglas épicas, E4 de la revisión del máster de la 8l; API 1.58.0).
    // 48 con `Listas_a_elegir` en su `Lanzamiento` (`{ Cantidad, Listas }` o `null`: los dominios que elige el personaje; el
    // lamasu, dos de cuatro; tanda 8o de las reglas épicas, E2 de la revisión del máster de la 8n; API 1.60.0).
    // 49 con `De_la_deidad` en `Listas_a_elegir` (los elige también de los dominios de su deidad: los ángeles, el
    // clangarconte y el ghaele; tanda 8p de las reglas épicas, E3 de la revisión del máster de la 8o; API 1.61.0).
    // 52 con `Resistencias_energia` (`[{ Id_tipo, Tipo, Valor, Se_suma }]`) en cada uno de sus `Raciales` (la quitina de la
    // dromita, a elegir una y que se suma; tanda 8w; API 1.67.0).
    // 53 con `Energia_elegida` y `Ajuste_nivel` en cada uno de sus `Raciales` y `Grupos_raciales` (`[{ Grupo, Elecciones,
    // Maximo_con_ajuste? }]`: el fey'ri elige cuatro, como mucho una con asterisco; tanda 8y; API 1.69.0).
    // 54, con `Vulnerabilidades_energia` e `Inmunidades_energia` en sus raciales (tanda 8z; API 1.70.0).
    // 55, con la `Resistencia_conjuros` de sus raciales (lote 4 de los manuales; API 1.80.0).
    // 56 con `Puntos_poder` y `Puntos_poder_por_nivel` en cada racial, los que da a la reserva (el kalashtar, 1 por nivel; API 1.81.0).
    // 57, con `Linea_de_sangre`, `Armadura_natural`, `Otra_si_la_tiene`, `Se_suma`, la medida `linea`, `Alternativa` y
    // `Condicion` en sus raciales (las líneas de sangre; API 1.82.0).
    // 58, con `Como_terrestre` en la velocidad de la progresión de sus raciales (API 1.83.0).
    // 63, con lo que dice el lanzamiento de su monstruo.
    { key: "razas", label: "Razas", schemaVersion: 63 },
    { key: "manuales", label: "Manuales", schemaVersion: 1 },
    { key: "manuales_asociados", label: "Manuales asociados", schemaVersion: 3 },
    // 4 con `Habilidades_caracteristica` (el muerto viviente, Carisma en Concentración; N1, 2026-12-04).
    // 6 con `Dg_por_vd_avance` y `Pg_por_tamano` (API 1.33.0).
    // 7, con `Vulnerabilidades_energia` e `Inmunidades_energia` en cada uno de sus `Rasgos` (E8 de la revisión del máster de la 8z; API 1.70.0).
    // 8, con `Recibe_críticos` y `Puede_ser_flanqueado` del derecho.
    { key: "tipos_criatura", label: "Tipos de criatura", schemaVersion: 8 },
    // 8 con `Por_reserva_esencia` (el incarnum; API 1.30.0).
    // 9, con `Vulnerabilidades_energia` e `Inmunidades_energia` del subtipo y de sus rasgos (tanda 8z; API 1.70.0).
    // 10, con `Por_ser_psionico` (el psiónico; API 1.83.0).
    { key: "subtipos", label: "Subtipos", schemaVersion: 10 },
    // 3, con `Vulnerabilidades_energia` e `Inmunidades_energia` (tanda 9; API 1.71.0).
    { key: "rasgos", label: "Rasgos", schemaVersion: 3 },
    // 7 con `Listas_comunes` (sus actitudes vetadas) y `Requisitos_lanzador` en cada componente (C14 y C17 de la revisión del
    // máster del lote 1; sin publicar, API 1.72.0).
    // 8, con la `Frase` de cada lista común y la `Frase_lanzador` de cada componente que pide algo (tanda 10; API 1.74.0).
    // 9, con `Espontaneo_con` en sus `Nivel_clase` (las aptitudes con las que es espontáneo: curar e infligir heridas en el
    // clérigo, según su energía; tanda 11; API 1.76.0).
    // 10 con `Niveles_lanzador_minimos` (API 1.99.0); 11 con `Vale_para` (API 1.100.0).
    // 13, con `Heredado` en `Nivel_clase` y `Epico`.
    { key: "conjuros", label: "Conjuros", schemaVersion: 13 },
    { key: "extras", label: "Extras", schemaVersion: 2 },
    // 21 con `Incarnum.Fusiones_en_chakra` (Chakra doble; tanda 3 de Magic of Incarnum, 2026-12-04): la del backend.
    // 22 con `Solo_epica` en cada uno de sus `Tipos` y `Modificadores.Pg_por_dg_divisor` (la dote épica como regla, tanda 2 de las reglas épicas; API 1.39.0).
    // 23 con `Espacio_conjuro_adicional`, `Conjuros_conocidos_adicionales`, `Extras_soportados.Extra_clase_lanzadora`
    // (la clase se elige entre las del personaje, como las demás familias de criatura) y el prerrequisito `lanzar_nivel_maximo`
    // (tanda 4 de las reglas épicas; API 1.41.0).
    // 24 con `Grados_especial`, la `Cantidad` del prerrequisito `tipo_dote` y en `Modificadores` `Ataque`, `Ataque_arma`,
    // `Dano_arma`, `Resistencia_conjuros`, `Reduccion_dano` (texto o `null`) y `Rd_se_apila` (los totales épicos, tanda 8a de las reglas épicas; API 1.45.0).
    // 25 con `Modificadores.Pierde_armadura` (la armadura con la que deja de sumar: Velocidad épica, pesada) (tanda 8b de las reglas épicas; API 1.46.0).
    // 26 con `Repetible_maximo` (las veces que se puede tomar como mucho: Ocultarse, cinco) y el prerrequisito `narrativo`
    // (Liderazgo épico, la puntuación de Liderazgo) (tanda 8d de las reglas épicas; API 1.48.0).
    // 27 con el prerrequisito `alternativa_clase` (`{ Id_clase, Clase, Nivel }`: con esos niveles de la clase, sin los demás;
    // Precisión asombrosa, explorador 11) (tanda 8e de las reglas épicas; API 1.49.0).
    // 28 con `Resistencia_energia`, las banderas `Extra_conjuro`, `Extra_dominio`, `Extra_material` y `Extra_energia` y sus
    // listas `Materiales` y `Energias` (Resistencia a la energía, Penetrar reducción al daño; tanda 8g; API 1.52.0).
    // 29 con `Conjuro_elegido` (`{ Tipo, Nivel_maximo, Coste_material_maximo, Sin_coste_px, Conjuros }`: las restricciones
    // del conjuro que se elige; Conjuro de familiar, Emanación permanente) y la pareja de conjuro y sortílega (tanda 8h; API 1.53.0).
    // 30 con `Conocido` en su `Conjuro_elegido` (uno que conoce o, sin ella, uno que puede lanzar; correcciones del máster
    // a la tanda 8i, E6; API 1.54.0).
    // 31 con los extras de las familias de una tabla (armas, armaduras, escuelas y habilidades) en `Extras_disponibles` por
    // nombre, como los materiales y las energías (tanda 8m de las reglas épicas; API 1.58.0).
    // 32 con `Repetible` y `Repetible_maximo` al día (tanda 8q; API 1.62.0).
    // 33 con `Tipos_arma_del_extra` (`[{ Id, Nombre }]`: los tipos de arma que admite su extra; Competencia con arma marcial,
    // «Marcial»; tanda 8s; API 1.64.0).
    // 36 con el prerrequisito `exclusiva` (`{ Id_grupo, Grupo, Dotes: [{ Id_dote, Nombre }], Frase }`: las dotes excluyentes,
    // las de herencia del Manual planario) (contenido de los manuales, lote 1; API 1.72.0).
    // 37, con `Prerrequisitos_por_extra` (lo que pide elegir cada extra; tanda 11; API 1.76.0).
    // 38, con los prerrequisitos `poder_lanzar_conjuro` (`{ Id_conjuro, Conjuro, Opcional, Frase }`) y `subtipo`, y la
    // raza de cada región (`Id_raza`, `Raza`; las dotes de los manuales que faltaban por sus requisitos; API 1.79.0). Las que llevan dotes completas dentro suben con ella.
    // 39 con `Modificadores.Puntos_poder`, `Puntos_poder_crece`, `Puntos_poder_por_dote` y `Puntos_poder_id_tipo_dote` (Talento innato, Talento psiónico, Mente deformada; API 1.81.0).
    // 40 con `Sortilegas` (`[{ Conjuro, Nivel_lanzador, Usos_diarios, Mejora }]`: las sortílegas que da la dote; API 1.82.0).
    // 41, con `Requiere_psionico` en sus `Tipos`, `Tipo_criatura` y `Subtipos` (`[{ Id, Nombre, Quita, Condicion }]`; API 1.83.0).
    // 43, con los prerrequisitos `nadar`, `dominios_minimos`, `sortilega_conjuro`, `forma_de_lanzar` y `deidad_patrona` (API 1.85.0).
    // 44, con los prerrequisitos `racial` (`{ Id_racial, Racial, Opcional, Frase }`) y `licantropo` (API 1.86.0).
    // 45, con `Conjuros_de_lista` (`{ Tipo, Nivel_minimo, Clases, Conjuros }`) y los prerrequisitos `ficha` y `genero` (API 1.87.0).
    // 46, con los rangos en una habilidad personalizada en `habilidad` (`Custom`) (API 1.88.0).
    // 49 con `Armas_naturales` y las armaduras en `Competencias_otorgadas`; las que llevan dotes dentro suben con ella (API 1.103.0).
    { key: "dotes", label: "Dotes", schemaVersion: 49 },
    // 28 con `Sin_aptitudes_de_mascota` en cada aptitud de los niveles y de los niveles de sustitución (las filas de la
    // tabla de la mascota que no gana quien la tiene: el explorador gnomo no comparte conjuros; 2026-12-02).
    // 32 con `Moldeado.Doble_vinculo`, el `Moldeado` de los niveles de `Sustituciones` y la `Esencia` del `Especial` de
    // cada aptitud de sus niveles (tanda 3 de Magic of Incarnum, 2026-12-04): la del backend.
    // 33 con los requisitos de criatura (`tipo_criatura`, `tipo_criatura_prohibido`, `subtipo_prohibido` y el `Maximo` de
    // `caracteristica`; fase 5 del roadmap de personajes, tanda 1): la del backend.
    // 34 con `Reserva_esencia` en cada nivel de `Desglose_niveles` (la esencia propia de la clase, `clases_esencia`; tanda 4
    // de Magic of Incarnum): la del backend.
    // 35 con `Otorga_enemigo_predilecto` en el `Especial` de cada nivel (la marca del especial, API 1.26.0): la del backend.
    // 36 con `Aumentos_clase_moldeadora` en cada nivel y `Chakras_abiertos` en la clase (subtanda C de las clases de
    // prestigio de Magic of Incarnum).
    // 37 con `Capacidad_extra` en la clase (subtanda D de las clases de prestigio de Magic of Incarnum) y
    // `Id_enemigo_predilecto_fijo` en las aptitudes que no dejan elegir el enemigo (el matagigantes gnomo); API 1.27.0: la del backend.
    // 38 con `Enemigos_predilectos` (`[{ Id, Nombre, Paso, Solo_con_aptitud }]`) en el `Especial` de cada aptitud de sus
    // niveles y de sus niveles de sustitución (los enemigos raciales de los exploradores elfo, gnomo y kóbold): la del backend.
    // 38 con `Moldeado.Lista` (moldea de la lista de otra clase: el guerrero de las púas) y `Esencia.Capacidad_divisor_nivel_clase`
    // en el `Especial` de cada nivel (subtanda E de las clases de prestigio de Magic of Incarnum; API 1.28.0): la del backend.
    // 39 con «Elegir» (`Extra_comodin: "elegir"`) en la dote de un nivel que deja elegir su extra (id 0), que antes se leía
    // como sin extra (fase 4 de personajes; API 1.31.0): la del backend.
    // 40 con `Tipo_bonificador` (`TipoBonificador` o `null`) y `Niveles_como_clase` en el `Especial` de cada nivel, y
    // las aptitudes de cada clase separadas (el movimiento rápido y el bonificador a la CA; API 1.32.0): la del backend.
    // 41 con las dotes de la 22 dentro (la dote épica como regla, tanda 2 de las reglas épicas; API 1.39.0).
    // 42 con la progresión épica (`Dote_epica_cada`, `Dote_epica_primera`, `Nivel_max_epico`, `Dotes_adicionales_epicas`)
    // y las filas de `Desglose_niveles` hasta `Nivel_max_epico`, sin ataque base ni salvaciones (tanda 3; API 1.40.0).
    // 43 con las dotes de la 23 dentro (tanda 4 de las reglas épicas; API 1.41.0).
    // 44 con `Sube_tabla` en los `Aumentos_clase_lanzadora` de cada nivel y varios por nivel (tanda 5a; API 1.43.0).
    // 45 con `Solo_epica` (las clases de prestigio épicas: todas sus filas de `Desglose_niveles` sin ataque base ni
    // salvaciones; tanda 5b; API 1.44.0).
    // 46 con el prerrequisito `deidad_patrona` y, en el `Especial` de cada nivel, `Extras_soportados.Extra_da_pg`, `Grado`
    // y `Rd_se_apila` (los totales épicos, tanda 8a de las reglas épicas; API 1.45.0).
    // 47 con el prerrequisito `salvacion_minimo`, `Tipo_lanzamiento` en `conjuro_conocido` y `Cuenta_como_clase` en las
    // aptitudes de cada nivel (la furia del ojo de Gruumsh, como bárbaro) (tanda 8b de las reglas épicas; API 1.46.0).
    // 48 con el prerrequisito `narrativo` (`{ Texto, Opcional, Frase }`: lo confirma el jugador o el máster; tanda 8c de
    // las reglas épicas; API 1.47.0).
    // 49 con el prerrequisito `ex_clase` (`{ Id_clase, Clase, Nivel_conjuro, Nivel_minimo, Opcional, Frase }`: el asolador) y
    // `Grado.Adicional` en el `Especial` de cada nivel (tanda 8d de las reglas épicas; API 1.48.0).
    // 50 con `Segun_ex_clase` (lo que da según los niveles de otra clase ex: el paladín caído del guardia negro) e
    // `Intercambio_ex_clase` (tanda 8e de las reglas épicas; API 1.49.0).
    // 51 con `Recupera_ex_clase` (lo que devuelve de lo que perdió otra clase ex: el ronin que fue samurái; tanda 8f de las
    // reglas épicas; API 1.50.0).
    // 52 con `Dominios` (`[{ Id, Nombre }]`) en cada nivel de `Sustituciones` (el clérigo planario de 7.º; API 1.51.0).
    // 53 con `Dotes_lista` y `Habilidades_por_extra` en el `Especial` de cada nivel (tanda 8g; API 1.52.0).
    // 54 con `Otorga_montura` en el `Especial` de cada nivel y lo de la montura en su `Mascota` (`Id_tabla_montura`,
    // `Solo_mejora`, `Incremento_desde`, `Incremento_cada` y `Nivel_personaje_hasta`; tanda 8i; API 1.54.0).
    // 55 con `Ajuste_bonos`, `Solo_suma`, `Espera_hasta_nivel` y `Penalizacion_perdida` en su `Mascota` (tanda 8j; API 1.55.0).
    // 56 con `Manual` (`{ Id, Nombre, Pagina }` o `null`) en el `Especial` de cada nivel y de las sustituciones (la cita de la
    // aptitud que da la mascota; tanda 8l; API 1.57.0).
    // 57 con `Competencias` en el `Especial` de cada nivel y de las sustituciones (la Senda de la hoja del pirata; tanda 8s;
    // API 1.64.0).
    // 59 con `Resistencias_energia` (`[{ Id_tipo?, Tipo, Valor, Se_suma, Solo_a_la_natural }]`; sin `Id_tipo`, la energía
    // elegida como extra de la aptitud) en cada aptitud de `Desglose_niveles` (tanda 8w; API 1.67.0).
    // 61 con `Inmune` e `Id_especial_energia` en sus `Resistencias_energia` (el erudito elemental) y las de las aptitudes de
    // sus `Sustituciones` (el discípulo del Fénix; tanda 8y; API 1.69.0).
    // 62, con las aptitudes separadas por clase (E7, E8) y la «Familiaridad con el terreno mejorada» con «Elegir» (tanda 8z; API 1.70.0).
    // 63, con `Otra_si_la_tiene`, `Dote_extra_de` y `Extra_a_distancia` en las dotes de sus niveles y `Excluida` en las
    // `Dotes_lista` de sus aptitudes (el dictamen de las aptitudes que dan una dote; tanda 9; API 1.71.0).
    // 64, con `Id_especial_requerido` en sus `Aumentos_clase_lanzadora` (la aptitud del nivel que pide el aumento: los
    // siervos de Orcus y de Demogorgon) y `Dotes_derivadas` en sus aptitudes (tanda 10; API 1.74.0).
    // 65, con `Extra` en el `Cumple_como` de las aptitudes de sus niveles y de `Segun_ex_clase` (tanda 11; API 1.76.0).
    // 66, con `Nivel_personaje` en sus `Desglose_niveles` (la progresión racial por pasos; API 1.81.0).
    // 67, con `Linea_de_sangre` (la clase de los niveles de una línea de sangre; API 1.82.0).
    // 68, con `Raciales` y `Tipo_criatura` en los `Especiales` de sus niveles (lo que da una aptitud de clase; API 1.83.0).
    // 71, con los rangos en una habilidad personalizada en `rangos_habilidad` (`Custom`) (API 1.88.0).
    // 76, con las familias de requisitos que comparten con las dotes, `Variante`, `En_su_lista`, `Conjuros_diarios_adicionales`, `Otra_que_la_pida`,
    // `Mod_cd_conjuros` y `Competencia_arma_deidad` (API 1.107.0); 75, con `Listas_de_origen` y `Heredado`.
    { key: "clases", label: "Clases", schemaVersion: 76 },
    // 11 con `Enemigos_predilectos` en cada especial (la misma lista): la del backend.
    // Especiales 11 con `Esencia.Capacidad_divisor_nivel_clase` (la capacidad del receptáculo por nivel de clase; API 1.28.0).
    // 12 con `Se_pierde` (`{ Armadura, Escudo, Carga }`: con qué pierde lo que suma a la CA y a la velocidad; API 1.31.0).
    // 13 con `Tipo_bonificador`, `Niveles_como_clase` y `Bonificadores.Caracteristica` (API 1.32.0): la del backend.
    // 14 con `Flags_extra.Da_PG`, `Grado` (`{ Sumable, Id_especial }`) y `Rd_se_apila` (los totales épicos, tanda 8a de las reglas épicas; API 1.45.0).
    // 15 con `Grado.Adicional` (los grados de más sobre las filas que sustituye: la Forma salvaje menguada; tanda 8d; API 1.48.0).
    // 17 con `Dotes_lista` (la lista cerrada de la dote que da: el ronin, el mago elfo) y `Habilidades_por_extra` (lo que suma
    // según el extra: Entrenamiento de especialista) (tanda 8g; API 1.52.0).
    // 18 con `Repetible` y `Veces_maximas` en cada extra (el que se puede elegir otra vez y hasta cuántas; tanda 8h; API 1.53.0).
    // 19 con `Otorga_montura` (la aptitud da una montura; tanda 8i; API 1.54.0).
    // 20 con `Manual` (`{ Id, Nombre, Pagina }` o `null`; la cita de la aptitud que da la mascota; tanda 8l; API 1.57.0).
    // 21 con `Competencias` (`{ Armas, Armaduras, Grupos_arma, Grupos_armadura }`: las que da a quien la tiene; tanda 8s; API 1.64.0).
    // 22 con las energías como `Extras` de «Resistencia a la energía» y el `Manual` de más aptitudes (tanda 8w; API 1.67.0).
    // 23 con `Energia` en cada extra, `Energia_de_la_dote` y `Extras_compartidos_con` (tanda 8y; API 1.69.0).
    // 24, con `Extras_de`, `Repite_mismo_extra_cada_niveles`, el `Subtipo` de cada extra y `Subtipo_del_extra_de` (tanda 8z; API 1.70.0).
    // 25, con `Bonificador_por_extra` (la familiaridad con el terreno) y `Excluida` en sus `Dotes_lista` (tanda 9; API 1.71.0).
    // 26, con `Dotes_derivadas` (la dote que da con cada extra de otra dote: *Lanzamiento crítico*; tanda 10; API 1.74.0).
    // 27, con `Prerrequisitos` en los extras que piden algo (la energía del clérigo, las aptitudes del hierofante) y `Extra`
    // en su `Cumple_como`, `Una_eleccion` y `Aviso_al_reciclar` (tanda 11; API 1.76.0).
    { key: "especiales", label: "Especiales", schemaVersion: 28 },
    { key: "escuelas_conjuros", label: "Escuelas de conjuros", schemaVersion: 3 },
    { key: "disciplinas_conjuros", label: "Disciplinas de conjuros", schemaVersion: 4 },
    { key: "subdisciplinas_conjuros", label: "Subdisciplinas de conjuros", schemaVersion: 1 },
    { key: "alineamientos", label: "Alineamientos", schemaVersion: 3 },
    { key: "alineamientos_basicos", label: "Alineamientos básicos", schemaVersion: 4 },
    { key: "alineamientos_combinaciones", label: "Combinaciones de alineamiento", schemaVersion: 3 },
    { key: "alineamientos_prioridades", label: "Prioridades de alineamiento", schemaVersion: 2 },
    { key: "alineamientos_preferencia_ley", label: "Preferencia legal de alineamiento", schemaVersion: 3 },
    { key: "alineamientos_preferencia_moral", label: "Preferencia moral de alineamiento", schemaVersion: 3 },
    { key: "actitudes", label: "Actitudes", schemaVersion: 2 },
    { key: "maniobrabilidades", label: "Maniobrabilidades", schemaVersion: 2 },
    { key: "tipos_dado", label: "Tipos de dado", schemaVersion: 1 },
    { key: "componentes_conjuros", label: "Componentes de conjuros", schemaVersion: 1 },
    { key: "tiempos_lanzamiento", label: "Tiempos de lanzamiento", schemaVersion: 2 },
    { key: "alcances_conjuros", label: "Alcances de conjuros", schemaVersion: 1 },
    { key: "descriptores_conjuros", label: "Descriptores de conjuros", schemaVersion: 3 },
    { key: "habilidades", label: "Habilidades", schemaVersion: 6 },
    { key: "habilidades_custom", label: "Habilidades custom", schemaVersion: 5 },
    { key: "idiomas", label: "Idiomas", schemaVersion: 1 },
    // 2 con `Solo_con_aptitud` (los siervos de Lolth) y `Aptitudes` (`[{ Id, Nombre, Paso }]`): la del backend.
    { key: "enemigos_predilectos", label: "Enemigos predilectos", schemaVersion: 2 },
    // 5 con `Avance` (lo que cambia una categoría más al avanzar: tabla 4-2 del MM; API 1.33.0): la del backend.
    { key: "tamanos", label: "Tamaños", schemaVersion: 5 },
    // 4 con `Equivalentes` (`[{ Id, Nombre }]`: la katana y la espada bastarda; tanda 8g; API 1.52.0).
    // 5 con `Tipo_arma_alternativo` (`{ Id, Nombre }` o `null`: su tipo alternativo, como la espada bastarda o el arpón,
    // marciales; tanda 8s; API 1.64.0).
    // 7 con las arrojadizas que faltaban, cuatro armas y `Sin_tirada_de_ataque` (el explosionador de arena, fuera de
    // *Desarmar a distancia*; tanda 8w con la revisión del máster; API 1.67.0).
    // 9 con `Grupo_competencia` (`{ Id, Nombre }` o `null`: las armas de fuego, una sola competencia para todas; API 1.93.0).
    // 10 con `Fuerza_al_dano` (qué suma la Fuerza a su daño a distancia; API 1.102.0).
    { key: "armas", label: "Armas", schemaVersion: 10 },
    // 7 con `Exotica`, `Competencia_como` y `Equivalentes` (API 1.103.0).
    { key: "armaduras", label: "Armaduras", schemaVersion: 7 },
    // 5 desde `De_siempre_en_el_rasgo` en cada objetivo (2026-11-12).
    // 7 con `Campo_ficha` en cada tipo, los tipos «Mejora de la armadura» y «Mejora del escudo», y `Cifra_ficha` y
    // `Tipos_no_validos` en cada objetivo (2026-11-12).
    // 8 con `Energia` en cada `Tipos_dano` (`tipos_daños.energia`; correcciones del máster a la tanda 8h; API 1.53.0).
    { key: "equipo_catalogos", label: "Catálogos del equipo", schemaVersion: 9 },
    { key: "materiales", label: "Materiales", schemaVersion: 2 },
    // 2, con `Magica`.
    { key: "municiones", label: "Munición", schemaVersion: 2 },
    // 2 con el tipo de cada modificador en la forma de todos (2026-11-12); 3 con `Epica` y `Aptitudes_previas` (API 1.78.0);
    // 6 con `Mejora_de_objeto` (API 1.98.0).
    // 7, con `Aplica_a.Solo_arrojadizas`.
    { key: "encantamientos", label: "Aptitudes especiales de armas y armaduras", schemaVersion: 7 },
    { key: "conjuntos_objetos", label: "Conjuntos de objetos", schemaVersion: 1 },
    // 3, con `Manejo` (API 1.107.0).
    { key: "grupos_armas", label: "Grupos de armas", schemaVersion: 3 },
    { key: "grupos_armaduras", label: "Grupos de armaduras", schemaVersion: 1 },
    // 3 con `Solo_con_competencia` en sus `Dotes` (C10 de la revisión del máster del lote 1: Antepasado venerado; sin
    // publicar, API 1.72.0).
    { key: "dominios", label: "Dominios", schemaVersion: 3 },
    { key: "regiones", label: "Regiones", schemaVersion: 1 },
    { key: "ambitos", label: "Ambitos", schemaVersion: 1 },
    { key: "pabellones", label: "Pabellones", schemaVersion: 1 },
    // 4, con `Extras_devotos` (lo que fija a sus devotos: la energía de los clérigos de Wee Jas; tanda 11; API 1.76.0).
    // 5, con `Alineamiento_libre` (las de Eberron, sin la regla del alineamiento de sus clérigos; API 1.88.0).
    { key: "deidades", label: "Deidades", schemaVersion: 5 },
    // 22 con `Ajuste_nivel` que puede no estar (solo PNJ), `Solo_catalogo`, `Vd_ajuste`, `Bonificador_correr` y
    // `Danos_por_tamano` en sus armas naturales (tanda B de los monstruos de Incarnum; API 1.29.0): la del backend.
    // 23 con la esencia por DG de sus raciales (el zombi de necrocarnum; API 1.33.0).
    // 24 con las dotes de la 22 dentro (la dote épica como regla, tanda 2 de las reglas épicas; API 1.39.0).
    // 25 con las dotes de la 23 dentro (tanda 4 de las reglas épicas; API 1.41.0).
    // 26 con las de la 24 (los totales épicos, tanda 8a de las reglas épicas; API 1.45.0).
    // 27 con las de la 25 (tanda 8b de las reglas épicas; API 1.46.0).
    // 28 con las de la 26 (tanda 8d de las reglas épicas; API 1.48.0).
    // 29 con las de la 27 (tanda 8e de las reglas épicas; API 1.49.0).
    // 30 con las de la 28 (tanda 8g de las reglas épicas; API 1.52.0).
    // 31 con `Resistencias_energia` (`[{ Tipo, Valor, Dgs_minimos }]`) y las dotes de la 29 (tanda 8h; API 1.53.0).
    // 32 con las dotes de la 30 dentro (correcciones del máster a la tanda 8i; API 1.54.0).
    // 33 con `Resistencias_energia` (`[{ Id_tipo, Tipo, Valor, Se_suma }]`) en sus raciales (tanda 8w; API 1.67.0).
    // 34, con `Vulnerabilidades_energia` e `Inmunidades_energia` en sus raciales (tanda 8z; API 1.70.0).
    // 35 con las dotes de la 36 dentro (el prerrequisito `exclusiva`) (contenido de los manuales, lote 1; API 1.72.0).
    // 36 con las dotes de la 38 dentro (dotes de los manuales, lote B; API 1.79.0).
    // 37 con `Ca_modificadores` (`[{ Objetivo, Modo, Valor, Caracteristica, Minimo, Tamano }]`) y los rasgos a elegir
    // (`Raciales[].Opcional` y `Grupos_raciales`; API 1.80.0).
    // 38 con los puntos de poder de los rasgos y las dotes completos que lleva (`Puntos_poder`…; API 1.81.0).
    // 39, con las dotes de la 43 dentro (API 1.85.0).
    // 40, con las dotes de la 44 dentro (API 1.86.0).
    // 41, con las dotes de la 45 dentro (API 1.87.0).
    // 42, con las dotes de la 46 dentro (API 1.88.0).
    // 46, con `Se_pierde` (`{ Causas: [{ Clave, Nombre, Texto, Manual }], Conserva }`; API 1.128.0).
    { key: "plantillas", label: "Plantillas", schemaVersion: 46 },
    { key: "ventajas_desventajas", label: "Ventajas y desventajas", schemaVersion: 2 },
    // Magic of Incarnum (docs/publica/INCARNUM.md, «Cachés de la RTDB»): las dos cachés nuevas.
    // Versión 2 (tanda 8y; API 1.69.0): `Resistencias_energia` (`[{ Id_tipo, Tipo, Valor_base, Por_esencia, Id_actitud,
    // Actitud }]`).
    { key: "fusiones", label: "Crisoles de almas", schemaVersion: 2 },
    // Versión 2 (hito 8 del roadmap de inserciones, 2026-11-05): `Oficial`.
    // Versión 3 (API 1.30.0): `Requiere_constitucion` (el chakra del alma).
    { key: "chakras", label: "Chakras del incarnum", schemaVersion: 3 },
    // Al día con `CACHES` de la API 1.69.0 (tanda 8y, 2026-12-18): las versiones de arriba y las cachés que faltaban.
    { key: "trucos", label: "Trucos", schemaVersion: 1 },
    { key: "companeros_progresion", label: "Progresión del compañero animal", schemaVersion: 4 },
    { key: "raciales", label: "Raciales", schemaVersion: 7 },
    { key: "capacidades_carga", label: "Capacidad de carga", schemaVersion: 1 },
];
