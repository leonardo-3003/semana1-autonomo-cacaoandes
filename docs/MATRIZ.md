# Matriz de requisitos, pruebas y evidencias

Ejecución de referencia: 2026-12-06, Node.js 24.22.3. Todas las evidencias de [evidencias/](../evidencias/) provienen de la misma ejecución de `node scripts/ejecutar.mjs`.

| Requisito (caso / contrato) | Función | Casos positivos | Casos negativos | Evidencia |
|---|---|---|---|---|
| Evento con exactamente seis campos, tipos y restricciones | `validarEvento` | E01 | E02 cantidad negativa, E03 emisor externo, E04 fecha imposible, E05 campo inesperado | `evidencias/resultados.json` |
| Firma contra la clave autorizada del emisor y la red | `verificarAutoria` | F01 | F02 contenido modificado, F03 otra identidad, F04 otra red | `evidencias/resultados.json`, `evidencias/referencias/registro_publico.json` |
| Inclusión frente a una raíz recibida, sin el resto del bloque | `verificarInclusion` | M01 | M02 transacción modificada, M03 hermano alterado | `evidencias/inclusion.json` |
| Quórum: 3 votos válidos, 3 organizaciones, ningún voto incorrecto | `evaluarQuorum` | Q01 cuatro disponibles, Q02 tres disponibles | Q03 dos disponibles, Q04 voto repetido, Q05 una sola organización, Q06 desconocido, Q07 otro bloque | `evidencias/resultados.json`, `evidencias/analisis_quorum.json` (votos válidos, organizaciones y errores por caso) |
| Integridad del historial y contraste con el checkpoint | `validarCadena` | C01 íntegro, C05 prefijo sin referencia (aceptado a propósito) | C02 registro alterado, C03 hashes recalculados, C04 truncamiento con checkpoint, C06 evento repetido | `evidencias/cadena.json`, `evidencias/referencias/checkpoint.json` |
| Recuperación: restaurar, comparar huella y firmar un desafío | `recuperarCapacidad` | R01 | R02 contraseña incorrecta, R03 huella diferente, R04 respaldo manipulado | `evidencias/resultados.json`, `evidencias/respaldo_cifrado.json` |
| Replicación en cuatro copias | (script) | Las 4 copias son idénticas (mismo SHA-256 que `cadena.json`) | — | `evidencias/nodos/*.json`, `evidencias/analisis_quorum.json` |
| Reconstrucción de ambos lotes (3 eventos cada uno) | `validarCadena` + script | CAC-201 y CAC-202 | — | `evidencias/trazabilidad.txt` |
| 39 pruebas automáticas (10 base + 29 de la actividad) | todas | 39/39 | — | `evidencias/pruebas.txt` |
| Sin claves privadas ni contraseñas en la entrega | — | Búsqueda de `PRIVATE` y `contrasena` en `evidencias/`: sin resultados | — | `git log`, `evidencias/` |

Sobre `respaldo_cifrado.json`: se incluye como muestra del formato del keystore (scrypt y AES-256-GCM). **Limitación:** la contraseña fue aleatoria, existió solo en memoria y no se conserva, de modo que este archivo **no puede restaurarse** fuera de la ejecución que lo creó. La recuperación quedó comprobada dentro de esa ejecución (R01 a R04).
