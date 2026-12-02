# Informe de la práctica

Autor o integrantes:
Fecha:
Versión de Node.js:
Identificador de la entrega o commit:

## Decisión sobre la arquitectura

Explique por qué una red privada y permisionada puede responder al caso. Compare con una base de datos compartida y con una red pública. Indique quién puede consultar, registrar, validar y administrar las identidades.

## Aplicación técnica

Describa las seis funciones completadas. Relacione los eventos, bloques, referencias, raíces de Merkle, firmas y claves con los archivos del repositorio.

## Registro de decisiones

| Decisión | Alternativa considerada | Justificación | Riesgo o limitación |
|---|---|---|---|
| Umbral de aprobación | | | |
| Independencia de organizaciones | | | |
| Origen del registro público de claves | | | |
| Conservación del checkpoint | | | |
| Custodia y recuperación de claves | | | |

## Resultados y evidencias

Registre al menos las siguientes comprobaciones. Las capturas complementan los archivos reproducibles.

| Caso | Esperado | Obtenido | Archivo o comando | Interpretación |
|---|---|---|---|---|
| Evento y firma válidos | Aceptar | | | |
| Dato modificado | Rechazar | | | |
| Firma de otra identidad | Rechazar | | | |
| Inclusión válida y prueba alterada | Aceptar y rechazar | | | |
| Tres votos independientes | Aceptar | | | |
| Solo dos votos | Rechazar | | | |
| Voto repetido | Rechazar | | | |
| Tres claves de una organización | Rechazar | | | |
| Cadena truncada con checkpoint | Rechazar | | | |
| Prefijo válido sin checkpoint | Aceptar internamente y explicar | | | |
| Restauración de la identidad autorizada | Aceptar | | | |
| Contraseña incorrecta o huella diferente | Rechazar | | | |

## Reflexión crítica

Responda con apoyo en las evidencias:

1. ¿Qué demuestra que cuatro archivos coincidan y qué aspectos de distribución no se han comprobado?
2. ¿Por qué una cadena cuyos hashes se recalcularon sigue siendo rechazada?
3. ¿Qué diferencia existe entre integridad, autoría, inclusión y veracidad física?
4. ¿Qué ocurriría si una persona controla las claves de tres organizaciones?
5. ¿Qué cambia si un adversario reemplaza también el registro público o el checkpoint?
6. ¿Por qué cambiar la contraseña de un keystore no revoca una clave privada ya expuesta?

## Procedimiento de custodia

Defina responsable y suplente, separación de funciones, custodia del respaldo y de la contraseña, prueba periódica de recuperación, inventario público de identidades y actuación ante sospecha de compromiso.

## Limitaciones y mejoras

Distinga lo comprobado por el simulador de lo que exigiría una plataforma real. Proponga dos mejoras concretas y explique qué riesgo reduce cada una.
