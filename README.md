# CacaoAndes Laboratorio autónomo de la semana 1

**Autor:** Iván Reyes. **Evaluación:** rúbrica institucional.

## Estado de la entrega

| Elemento | Estado |
|---|---|
| Seis funciones de [src/actividad.mjs](src/actividad.mjs) | Implementadas |
| Comprobaciones del caso (`node scripts/ejecutar.mjs`) | **29/29** |
| Pruebas automáticas (`node --test test/*.test.mjs`) | **39/39** |
| Trazabilidad de CAC-201 y CAC-202 | 3 eventos cada uno ([evidencias/trazabilidad.txt](evidencias/trazabilidad.txt)) |
| Evidencias de una misma ejecución | [evidencias/](evidencias/) |
| Informe técnico | [docs/INFORME.md](docs/INFORME.md) |
| Matriz de requisitos, pruebas y evidencias | [docs/MATRIZ.md](docs/MATRIZ.md) |
| Registro de cambios | `git log` |

**Requisitos:** Node.js 24 (verificado con 24.22.3); no requiere paquetes de npm. Archivos modificados: `src/actividad.mjs`, `docs/INFORME.md`, este README y `.gitignore` (este último para no versionar el PDF del caso, que tiene derechos reservados). Se añadieron `docs/MATRIZ.md`, `evidencias/` y `scripts/analisis_quorum.mjs`. Este script lee solo las evidencias públicas de la misma ejecución y documenta votos válidos, organizaciones y errores de cada caso de quórum, junto con el SHA-256 de las réplicas, en `evidencias/analisis_quorum.json`. Las pruebas originales no se modificaron.

Para reproducir la entrega:

```sh
node scripts/diagnostico.mjs
node --test test/base.test.mjs
node scripts/ejecutar.mjs
node --test test/*.test.mjs
node scripts/trazabilidad.mjs CAC-201
node scripts/trazabilidad.mjs CAC-202
node scripts/analisis_quorum.mjs
```

Cada ejecución genera identidades nuevas, por lo que los hashes cambian; las evidencias versionadas corresponden a una única ejecución.

---

*Instrucciones originales de la actividad:*

## Situación y objetivo

CacaoAndes necesita evaluar un registro verificable de lotes entre productor, cooperativa, transportista y exportador. El caso completo está en el documento «Escenario de estudio Semana 1» publicado en la plataforma CANVAS. Su trabajo consiste en completar seis funciones de `src/actividad.mjs`, generar evidencias y justificar las decisiones. Se puede utilizar como referencia el laboratorio trabajado en clase con el docente.

El archivo `datos/caso.json` incluye seis eventos, dos lotes y cuatro organizaciones. CAC-201 tiene 150 sacos y CAC-202 tiene 90. Cada lote tiene registro, despacho y recepción. Se conservan el contrato de datos y las herramientas del guiado. El tiempo orientativo de trabajo autónomo es de tres a cuatro horas.

## Preparación

Descomprima el repositorio, abra una terminal en su raíz y ejecute:

```sh
node --version
node scripts/diagnostico.mjs
node --test test/base.test.mjs
```

Use Node.js 24; el material fue verificado con 24.22.1. El diagnóstico debe ser correcto y las diez pruebas base deben aprobarse desde el inicio. No necesita instalar dependencias de npm.

## Estado inicial esperado

```sh
node scripts/ejecutar.mjs
```

Inicialmente se informan **29 comprobaciones pendientes**, porque las seis funciones contienen `throw new Error('PENDIENTE: ...')`. El comando termina con código 1 y genera `salidas/resultados.json`. Este resultado identifica el trabajo por completar; no significa que falten dependencias. `node --test test/*.test.mjs` también fallará en los casos de la actividad hasta completar las funciones.

## Trabajo requerido

1. Lea el caso de estudio y `docs/CONTRATO.md`.
2. Revise cómo MediRuta resuelve `validarEvento`. Adapte la validación al contrato, sin agregar campos a los datos ni aceptar emisores externos.
3. Implemente `verificarAutoria` utilizando la clave del registro autorizado y el dominio de la red. Compruebe firma original, mensaje modificado y firma de otra identidad.
4. Implemente `verificarInclusion` utilizando las herramientas de Merkle. La raíz y la prueba llegan como entradas; no recalcule una raíz alternativa para forzar aceptación.
5. Implemente `evaluarQuorum`: mínimo tres votos válidos, mínimo tres organizaciones y ningún voto incorrecto. Utilice `examinarVotos` para revisar firmas y duplicaciones.
6. Integre `validarCadena` mediante `inspeccionarCadena` y sus reglas. Mantenga el uso del checkpoint recibido.
7. Implemente `recuperarCapacidad`: restaure, compare huella, firme el desafío y verifique la firma. Devuelva `false` ante errores.
8. Ejecute la validación completa, reconstruya ambos lotes y complete `docs/INFORME.md`.

Trabaje únicamente en `src/actividad.mjs` y su informe. Si encuentra necesario modificar otra parte, documente el motivo y mantenga las pruebas originales. Los valores esperados constituyen los criterios de aceptación del caso.

## Comprobación por etapas

```sh
node scripts/ejecutar.mjs --grupo=E
node scripts/ejecutar.mjs --grupo=F
node scripts/ejecutar.mjs --grupo=M
node scripts/ejecutar.mjs --grupo=Q
node scripts/ejecutar.mjs --grupo=C
node scripts/ejecutar.mjs --grupo=R
```

Los grupos corresponden a eventos, firmas, Merkle, quórum, cadena y recuperación. Las comprobaciones del grupo C requieren completar también las reglas E, F y Q. Revise `salidas/resultados-LETRA.json` para conocer el resultado esperado y el obtenido.

## Validación final

```sh
node scripts/ejecutar.mjs
node --test test/*.test.mjs
node scripts/trazabilidad.mjs CAC-201
node scripts/trazabilidad.mjs CAC-202
```

La meta es obtener **29/29 comprobaciones del caso** y **39/39 pruebas automáticas**, además de reconstruir tres eventos por cada lote. Las cifras son criterios de aceptación técnica y deben acompañarse de interpretación en el informe. 

Una ejecución completa genera la cadena, cuatro copias, una prueba de inclusión, las referencias públicas y el respaldo cifrado. Copie las evidencias necesarias a `evidencias/` para incluirlas en la entrega; `salidas/` se excluye del control de versiones. Cada ejecución crea identidades nuevas: conserve juntas las evidencias de una misma sesión.

## Productos de la entrega

- Repositorio con las seis funciones implementadas, README actualizado y pruebas originales.
- Carpeta `evidencias/` con `resultados.json`, cadena, prueba de inclusión, registro público, checkpoint y cuatro copias del ledger. Incluya el respaldo cifrado si documenta su propósito y su limitación.
- Informe basado en `docs/INFORME.md`, que explique arquitectura, decisiones, resultados, limitaciones y procedimiento de custodia.
- Registro de cambios o commits que permita seguir las modificaciones.

No incluya claves privadas ni contraseñas. Las claves privadas solo se mantienen en memoria durante el ejercicio. El respaldo cifrado no contiene la contraseña y la recuperación se comprueba dentro de la ejecución.



## Aspectos que deberá explicar

El simulador no comprueba entregas físicas ni implementa comunicación entre nodos. La identidad autorizada depende del registro público confiable. La política de tres organizaciones requiere comprobar independencia en la realidad. C05 acepta un prefijo internamente válido y C04 detecta el truncamiento gracias al checkpoint. El keystore utiliza Ed25519, scrypt y AES-GCM; no es una wallet Ethereum. Estas distinciones forman parte de la reflexión técnica.

## Consulta de ayuda

Si una prueba falla, identifique su prefijo, revise el contrato de la función y contraste con el guiado. Para errores de instalación, utilice el diagnóstico. 
