# Informe de la práctica

Autor o integrantes: Leonardo Andres Carrio Campoverde (leonardo-3003), Jose Luis Chanahuano Azogue (JoseLuisCh), Denis Fernando Llamuca Melena (Monkyfernando15)
Fecha: 2026-12-06
Versión de Node.js: 24.22.3 (el material se verificó con 24.22.1; misma línea mayor)
Identificador de la entrega o commit: ver `git log` (commit de implementación `ad230de` y siguientes)

## Decisión sobre la arquitectura

**Modelo de participantes.**

| Organización | Declara (actor) | Verifica firmas | Aprueba bloques (validador) |
|---|---|---|---|
| productor | REGISTRO de CA-001 y CA-004 | cualquier participante con el registro público | `v_productor` |
| transportista | DESPACHO de CA-002 y CA-005 | ídem | `v_transportista` |
| exportador | RECEPCION de CA-003 y CA-006 | ídem | `v_exportador` |
| cooperativa | no emite eventos; concilia y verifica | ídem | `v_cooperativa` |

Cada organización tiene **dos identidades Ed25519 distintas**: una para firmar eventos (dominio `EVENTO:cacaoandes-aula-s1`) y otra para votar bloques (dominio `VOTO:cacaoandes-aula-s1`). Separar los dominios impide reutilizar una firma de evento como voto, o al revés.

**Evento, transacción y bloque.** Un *evento* es el hecho comercial declarado (`id, lote, tipo, emisor, cantidad, fecha`). Una *transacción* es `{ evento, firma }`: el evento más la firma del emisor sobre su forma canónica. Un *bloque* agrupa dos transacciones, y su cabecera (`red, indice, anterior, raizMerkle`) las une con el bloque previo. Los votos de los validadores se guardan junto al bloque.

**Por qué una red privada y permisionada.** El problema de CacaoAndes no es la falta de un servidor. El problema es que ninguna parte acepta como definitiva la versión que conserva otra: los dos archivos con el mismo lote y distintas cantidades no permitieron saber quién cambió qué. Una red permisionada aporta:
- organizaciones identificadas y un registro de claves gobernado por el consorcio;
- firma por emisor, que atribuye cada registro;
- encadenamiento y Merkle, que hacen detectable cualquier modificación posterior;
- un quórum de organizaciones distintas para aceptar el historial, de modo que ninguna parte reescribe sola;
- copias en cada participante, para que todos puedan verificar sin depender de uno.

**Frente a una base central de la cooperativa.** Sería más simple y barata. **Bastaría si** todos los participantes aceptan a la cooperativa como autoridad neutral, existe una auditoría externa de sus registros (bitácora inmutable, por ejemplo con WORM o sellado de tiempo) y el riesgo de conflicto de interés es bajo. En el caso, la cooperativa es precisamente quien concilia las discrepancias, así que concentrar en ella el registro y la corrección mantiene el punto único de confianza que originó el problema.

**Frente a una red pública.** Ofrece verificación abierta sin un operador propio, pero expone datos comerciales (lotes, cantidades, socios), tiene costos por transacción, exige gestionar wallets y no resuelve el alta controlada de participantes. El piloto no necesita apertura al público.

**Quién hace qué.** Consultan: las cuatro organizaciones y, si se acuerda, auditores. Registran: el productor, el transportista y el exportador, cada uno solo sus tipos de evento. Validan: los cuatro validadores. Administra las identidades (altas, bajas y rotación): el comité del consorcio, con decisión documentada y no por una sola organización.

## Aplicación técnica

Todas las funciones están en [src/actividad.mjs](../src/actividad.mjs) y reutilizan las herramientas de [src/core.mjs](../src/core.mjs):

1. **`validarEvento`** rechaza el objeto salvo que tenga **exactamente** los seis campos del contrato (claves ordenadas y comparadas, así que no admite campos extra como `secreto`). Exige `id`, `lote` y `emisor` como cadenas no vacías; un emisor incluido en `organizaciones`; un `tipo` del catálogo `REGISTRO/DESPACHO/RECEPCION`; y `cantidad` entera segura y positiva. La fecha debe cumplir el formato `AAAA-MM-DDTHH:mm:ss.sssZ` **y** sobrevivir la ida y vuelta `new Date(f).toISOString() === f`. *Hallazgo:* V8 convierte `2026-02-30` en `2026-03-02` sin error, por lo que comprobar solo que no sea `NaN` aceptaría fechas imposibles (caso E04).
2. **`verificarAutoria`** obtiene la clave pública de `actores[tx.evento.emisor]` (usando `Object.hasOwn`, para que un emisor desconocido o heredado del prototipo se rechace) y llama a `verificarFirma` con el dominio `EVENTO:${red}`. Nunca usa una clave que venga dentro de la transacción.
3. **`evaluarQuorum`** delega en `examinarVotos` la revisión de identidad, duplicación, bloque, red y firma. Acepta solo si hay `votosValidos >= 3`, `organizaciones >= 3` y `errores.length === 0`. Los umbrales son constantes con nombre.
4. **`verificarInclusion`** llama a `verificarPrueba(tx, prueba, raiz)`. Hashea la transacción completa (evento y firma), recorre los hermanos comprobando el lado según la posición y compara el resultado con la raíz **recibida**. No recalcula ninguna raíz.
5. **`validarCadena`** llama a `inspeccionarCadena(cadena, contexto, { validarEvento, verificarAutoria, evaluarQuorum }, checkpoint)`. Las reglas propias se integran con la revisión de enlaces, raíces, hashes, eventos repetidos y checkpoint.
6. **`recuperarCapacidad`** sigue estos pasos dentro de un `try/catch` que devuelve `false` ante cualquier error:
   - `restaurarClave` (scrypt y AES-256-GCM: la etiqueta de autenticación detecta una contraseña incorrecta o un respaldo alterado);
   - compara `huella(privada)` con la huella autorizada;
   - firma el desafío en el dominio `RECUPERACION:AULA-S1`;
   - verifica esa firma con la clave pública derivada.

**Relación con los archivos de evidencia** (ejecución del 2026-12-06):

| Bloque | Hash (inicio) | Anterior (inicio) | Raíz de Merkle (inicio) | Eventos |
|---|---|---|---|---|
| 0 | `6f72837086188` | `000000000000` | `bb0ed7d1d1cc` | CA-001, CA-002 |
| 1 | `31fe1b2d23b5` | `6f7283708618` | `4ef37416c9e8` | CA-003, CA-004 |
| 2 | `a5b9faab76c0` | `31fe1b2d23b5` | `42804aefee3e` | CA-005, CA-006 |

El checkpoint ([evidencias/referencias/checkpoint.json](../evidencias/referencias/checkpoint.json)) registra la red `cacaoandes-aula-s1`, 3 bloques y el último hash `a5b9faab…`. El registro público ([evidencias/referencias/registro_publico.json](../evidencias/referencias/registro_publico.json)) contiene solo claves públicas y huellas.

**Recorrido de los lotes** ([evidencias/trazabilidad.txt](../evidencias/trazabilidad.txt)):

- CAC-201: CA-001 REGISTRO productor 150, luego CA-002 DESPACHO transportista 150, luego CA-003 RECEPCION exportador 150 (12-oct, 09:00 a 11:00).
- CAC-202: CA-004 REGISTRO productor 90, luego CA-005 DESPACHO transportista 90, luego CA-006 RECEPCION exportador 90 (13-oct, 09:00 a 11:00).

Con archivos separados, cada organización tendría solo su tramo y nada uniría las versiones: dos hojas con el mismo lote y distintas cantidades serían igual de "válidas". Aquí el orden lo fija la cadena, cada tramo está firmado por su emisor y cualquier versión alternativa rompe firmas, hashes o el checkpoint.

## Registro de decisiones

| Decisión | Alternativa considerada | Justificación | Riesgo o limitación |
|---|---|---|---|
| Umbral de aprobación: 3 votos válidos de 3 organizaciones y ningún voto inválido | Mayoría simple (2 de 4) o unanimidad (4 de 4) | Tolera un validador ausente (Q02) y exige que al menos tres partes distintas respalden el bloque. La unanimidad bloquearía el piloto ante una sola ausencia. | Con dos ausentes el sistema se detiene (Q03): se prioriza la seguridad sobre la disponibilidad. Rechazar ante cualquier voto inválido permite que un validador bloquee bloques enviando votos malos (denegación de servicio). |
| Independencia de organizaciones | Contar claves en lugar de organizaciones | Se cuentan organizaciones distintas, así que tres claves de un mismo operador no alcanzan el quórum (Q05). | El programa **confía** en el campo `organizacion` del registro y no verifica la independencia real (accionistas, proveedor de TI común, personal compartido). |
| Origen del registro público de claves | Aceptar la clave incluida en el mensaje | La clave se toma del registro autorizado del consorcio; aceptar la del mensaje permitiría suplantar a cualquiera. | Si un adversario sustituye el registro, todo lo firmado con sus claves pasa como válido. El registro debe publicarse por un canal independiente y con control de cambios. |
| Conservación del checkpoint | Confiar solo en la coherencia interna de la cadena | Un prefijo es internamente válido (C05); solo una referencia externa detecta el truncamiento (C04). | El checkpoint sirve solo si el adversario no puede reemplazarlo: debe guardarse fuera de la copia examinada (por ejemplo firmado por el quórum y repartido entre las organizaciones). |
| Custodia y recuperación de claves | Guardar la clave en claro o junto con su contraseña | Keystore con scrypt y AES-GCM; el respaldo y la contraseña se separan; la recuperación se prueba con huella y desafío. | En el simulador la contraseña es efímera y el respaldo guardado no se puede recuperar entre sesiones. No es una wallet Ethereum. |

## Resultados y evidencias

Detalle del quórum: `node scripts/analisis_quorum.mjs` aplica `evaluarQuorum` a los votos del bloque 0 de **la misma ejecución** (lee `evidencias/`, sin claves privadas) y guarda `votosValidos`, `organizaciones` y `errores` de cada caso en [evidencias/analisis_quorum.json](../evidencias/analisis_quorum.json). `resultados.json` solo guarda aceptado o rechazado.

Comandos: `node scripts/ejecutar.mjs` dio **29/29** ([evidencias/resultados.json](../evidencias/resultados.json)) y `node --test test/*.test.mjs` dio **39/39** ([evidencias/pruebas.txt](../evidencias/pruebas.txt)). Cada grupo `--grupo=E|F|M|Q|C|R` se comprobó por separado sin errores.

| Caso | Esperado | Obtenido | Archivo o comando | Interpretación |
|---|---|---|---|---|
| Evento y firma válidos (E01, F01) | Aceptar | Aceptado | `resultados.json` | El evento cumple el contrato y la firma corresponde a la clave autorizada del productor. |
| Dato modificado (E02, F02, C02) | Rechazar | Rechazado | `resultados.json` | Cantidad negativa: falla el contrato. Cantidad +1 con la firma antigua: la firma cubre el contenido canónico. En la cadena se rompen la raíz y la autoría. |
| Firma de otra identidad (F03) | Rechazar | Rechazado | `resultados.json` | La firma es criptográficamente válida, pero de la cooperativa, no del productor: firmar no basta, debe firmar la identidad autorizada para ese emisor. |
| Firma en otra red (F04) | Rechazar | Rechazado | `resultados.json` | El dominio `EVENTO:red` impide reutilizar firmas entre redes. |
| Emisor externo, fecha imposible, campo extra (E03 a E05) | Rechazar | Rechazado | `resultados.json` | Contrato estricto: no se admiten emisores externos ni campos adicionales (p. ej. secretos), y el 30 de febrero no existe. |
| Inclusión válida y prueba alterada (M01 a M03) | Aceptar y rechazar | Aceptado / rechazado / rechazado | `inclusion.json` | La transacción CA-001 se verifica con un solo hermano contra la raíz `bb0ed7d1…`, sin usar el resto del bloque. Alterar el lote o el hermano cambia el resultado. |
| Cuatro validadores (Q01) | Aceptar | Aceptado: 4 votos válidos, 4 organizaciones, 0 errores | `analisis_quorum.json` | Supera el umbral con margen. |
| Tres votos independientes (Q02) | Aceptar | Aceptado: 3 votos, 3 organizaciones, 0 errores | `analisis_quorum.json` | Con un validador ausente se cumple justo el umbral. |
| Solo dos votos (Q03) | Rechazar | Rechazado: 2 votos, 2 organizaciones, 0 errores | `analisis_quorum.json` | No hay ningún voto inválido: se rechaza por **umbral**. Es pérdida de disponibilidad, no un ataque. |
| Voto repetido (Q04) | Rechazar | Rechazado: 2 votos, 2 organizaciones, error `Validador duplicado.` | `analisis_quorum.json` | El duplicado no cuenta como voto válido y además genera un error que bloquea el bloque. |
| Tres claves de una organización (Q05) | Rechazar | Rechazado: 3 votos, **1** organización, 0 errores | `analisis_quorum.json` | Las tres firmas son válidas; falla solo la diversidad organizacional. Se cuentan organizaciones, no claves. |
| Validador desconocido (Q06) | Rechazar | Rechazado: 3 votos, 3 organizaciones, error `Validador desconocido.` | `analisis_quorum.json` | Se alcanza el umbral, pero la política estricta rechaza cualquier voto no atribuible al registro. |
| Votos para otro bloque (Q07) | Rechazar | Rechazado: 0 votos válidos, 3 errores `Voto con contenido o firma inválidos.` | `resultados.json`, `analisis_quorum.json` | Cada voto firma el hash de un bloque concreto: no sirve para aprobar otro. |
| Historial íntegro con checkpoint (C01) | Aceptar | Aceptado | `cadena.json`, `checkpoint.json` | Enlaces, raíces, firmas, quórum y referencia final coinciden. |
| Hashes recalculados (C03) | Rechazar | Rechazado | `resultados.json` | El atacante rehace raíces y hashes, pero no puede rehacer la firma del productor ni los votos del bloque. |
| Cadena truncada con checkpoint (C04) | Rechazar | Rechazado | `resultados.json` | El checkpoint dice 3 bloques y `a5b9faab…`; la copia tiene 2. |
| Prefijo válido sin checkpoint (C05) | Aceptar internamente y explicar | Aceptado | `resultados.json` | Los dos primeros bloques son coherentes entre sí: sin una referencia externa no hay forma de saber que falta el tercero. |
| Evento repetido re-firmado (C06) | Rechazar | Rechazado | `resultados.json` | Aunque se vuelva a votar el bloque, el `id` CA-001 aparece dos veces. |
| Restauración de la identidad autorizada (R01) | Aceptar | Aceptado | `respaldo_cifrado.json` | Se descifra, la huella coincide con la del productor (`5df2ac23…`) y la firma del desafío se verifica. |
| Contraseña incorrecta, huella diferente, respaldo manipulado (R02 a R04) | Rechazar | Rechazado | `resultados.json` | GCM detecta la contraseña errónea y la etiqueta alterada; una huella distinta impide aceptar una clave que no es la autorizada. |

**Replicación:** las cuatro copias de [evidencias/nodos/](../evidencias/nodos/) y `cadena.json` tienen el mismo **SHA-256** (`987ae053…`), registrado en [evidencias/analisis_quorum.json](../evidencias/analisis_quorum.json). Se usa SHA-256 y no MD5 porque MD5 tiene colisiones conocidas y no sirve como evidencia de integridad.

**Correcciones durante el trabajo.**
- *Fecha imposible (E04):* la primera idea, rechazar solo si `Date` devuelve `NaN`, aceptaría `2026-02-30` porque V8 lo convierte en `2026-03-02`. Lo comprobé en consola (`new Date('2026-02-30T10:00:00.000Z').getTime()` devuelve un número) y lo corregí con la ida y vuelta `toISOString()`. E04 pasa.
- *Entorno:* con Node 22 el diagnóstico se detenía (`version < 24`). Instalé Node 24.22.3, y entonces el diagnóstico y las 10 pruebas base pasaron antes de modificar el código.

## Reflexión crítica

1. **¿Qué demuestra que cuatro archivos coincidan?** Solo que el mismo contenido se escribió cuatro veces: hay replicación de datos. No demuestra comunicación en red, máquinas distintas, administración independiente, tolerancia a particiones ni un protocolo de consenso (Raft o PBFT). En el simulador, un único proceso escribe todas las copias en secuencia.
2. **¿Por qué se rechaza una cadena con hashes recalculados?** Porque la integridad no depende solo de los hashes. La firma Ed25519 del emisor cubre el evento canónico y los votos cubren el hash del bloque. Recalcular hashes deja firmas que ya no coinciden (F02, C03) y votos sobre un hash viejo. Para falsificar haría falta la clave privada del emisor y la de tres validadores de organizaciones distintas.
3. **Integridad, autoría, inclusión y veracidad física.**
   - *Integridad*: el dato no cambió desde que se firmó y encadenó.
   - *Autoría*: lo firmó la clave registrada para ese emisor.
   - *Inclusión*: la transacción pertenece al conjunto resumido por una raíz confiable.
   - *Veracidad física*: los 150 sacos existen y se entregaron.

   Las tres primeras las demuestra el software; la cuarta **no**. Una firma correcta sobre una cantidad falsa sigue siendo falsa: hacen falta inspecciones, guías de remisión, pesaje y auditoría.
4. **¿Y si una persona controla las claves de tres organizaciones?** Alcanzaría el quórum sola y podría aprobar cualquier bloque, porque el programa vería tres organizaciones "distintas". La regla de 3 de 3 organizaciones solo protege si esas organizaciones son realmente independientes. Q05 muestra el caso honesto (el registro declara una sola organización); el caso deshonesto (el registro miente) solo se detecta fuera del software.
5. **¿Y si el adversario reemplaza también el registro público o el checkpoint?** Con un registro falso, sus claves pasan a ser las "autorizadas" y todas las firmas falsificadas se verifican. Con un checkpoint falso, un historial truncado o reescrito coincide con la referencia (C04 pasaría a comportarse como C05). Ambas referencias son **raíces de confianza**: deben conservarse fuera del alcance de quien controla la copia examinada, firmadas y repartidas entre las organizaciones.
6. **¿Por qué cambiar la contraseña no revoca una clave expuesta?** La contraseña solo protege el archivo cifrado; la clave privada sigue siendo la misma. Quien ya copió la clave en claro, o el respaldo con la contraseña anterior, puede seguir firmando. La respuesta correcta es **revocar** la clave pública en el registro, emitir una nueva y fijar desde cuándo dejan de aceptarse firmas de la anterior.

## Procedimiento de custodia

| Elemento | Responsable | Suplente | Regla |
|---|---|---|---|
| Clave de registro (actor) de cada organización | Responsable de operaciones de esa organización | Una segunda persona designada en la misma organización | Uso diario solo en un equipo controlado; nunca se envía por correo. |
| Respaldo cifrado | Área de TI de la organización (almacenamiento fuera de línea, dos ubicaciones) | Custodio externo o caja de seguridad | El respaldo nunca se guarda junto con la contraseña. |
| Contraseña del respaldo | Oficial de seguridad (distinto de TI) | Suplente con sobre sellado, o división del secreto entre dos personas | Separación de funciones: quien custodia el respaldo no conoce la contraseña. |
| Registro público de identidades | Comité del consorcio | Secretaría técnica del comité | Altas, bajas y rotaciones con acta, firma del quórum y publicación de huellas por un canal independiente. |
| Checkpoint | Cada organización conserva su propia copia firmada | Auditor externo | Se compara antes de aceptar cualquier copia recibida. |

**Prueba periódica (trimestral):** restaurar el respaldo en un entorno aislado, comparar la huella con el registro público y firmar un desafío con nonce, como hace `recuperarCapacidad`. Se registra la fecha, los participantes y el resultado; no se registra el secreto.

**Ante sospecha de compromiso:**
1. Notificar al comité en el plazo acordado.
2. Marcar la clave como revocada en el registro público, con la fecha de corte.
3. Generar una nueva identidad, cifrar su respaldo y publicar su huella.
4. Revisar los eventos firmados por la clave comprometida después del último checkpoint confiable.
5. Documentar el incidente y las causas.

Cambiar la contraseña **no** sustituye la revocación (ver la pregunta 6 de la reflexión crítica).

## Limitaciones y mejoras

**Lo que el simulador comprueba:** el contrato de datos, la autoría con claves registradas, la detección de modificaciones (firmas, Merkle y encadenamiento), la inclusión con raíz de referencia, la política de quórum por organizaciones, el truncamiento frente a checkpoint y la recuperación de una identidad.

**Lo que no comprueba** (exigiría una plataforma real):
- comunicación entre nodos, elección de líder y consenso tolerante a fallos o bizantino;
- finalidad de los bloques;
- independencia real de las organizaciones;
- veracidad física de los envíos;
- persistencia del respaldo entre sesiones;
- revocación de claves;
- control de qué emisor puede emitir qué tipo de evento.

Ejemplos de esto último: hoy el transportista podría firmar un REGISTRO válido, y tampoco se exige que las cantidades coincidan entre REGISTRO, DESPACHO y RECEPCION.

**Recomendación: continuar el piloto con ajustes.** La evidencia técnica (29/29 y 39/39) muestra que el modelo detecta exactamente el incidente que motivó el caso: dos versiones del mismo lote con distintas cantidades ya no pueden coexistir sin romper firmas o referencias. Antes de pensar en un despliegue empresarial, deben cumplirse estas condiciones:
- un acuerdo de gobierno del registro de identidades y del checkpoint;
- verificación externa de la independencia de los validadores;
- una prueba sobre una plataforma distribuida real (por ejemplo Hyperledger Fabric o Besu en modo permisionado) con nodos en organizaciones distintas.

**Mejora 1: reglas de negocio por lote.** Exigir que `tipo` corresponda al rol del emisor (REGISTRO solo del productor, DESPACHO solo del transportista, RECEPCION solo del exportador), que se respete el orden REGISTRO, DESPACHO, RECEPCION con fechas crecientes, y que las cantidades no aumenten a lo largo del recorrido. *Riesgo que reduce:* eventos firmados correctamente pero incoherentes, que es precisamente el tipo de discrepancia de cantidades del caso.

**Mejora 2: checkpoint firmado por quórum y registro de claves con revocación.** Que cada checkpoint lleve las firmas de al menos tres validadores de organizaciones distintas y lo conserve cada organización. Que el registro público tenga versiones, fechas de vigencia y una lista de revocación. *Riesgo que reduce:* la sustitución de las raíces de confianza (pregunta 5 de la reflexión crítica) y el uso indefinido de claves comprometidas (pregunta 6).
