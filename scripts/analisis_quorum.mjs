/** Detalle verificable del quórum (cambio adicional, ver README).
 * Lee SOLO las evidencias públicas ya generadas (por defecto evidencias/) y aplica
 * evaluarQuorum a los votos del bloque 0 de ESA misma ejecución. No usa claves privadas
 * ni modifica pruebas, datos o resultados esperados.
 * Uso: node scripts/analisis_quorum.mjs [carpeta]   (por defecto: evidencias)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { evaluarQuorum } from '../src/actividad.mjs';

const carpeta = process.argv[2] ?? 'evidencias';
const ruta = r => new URL(`../${carpeta}/${r}`, import.meta.url);
const leer = r => JSON.parse(readFileSync(ruta(r), 'utf8'));
const sha256 = r => createHash('sha256').update(readFileSync(ruta(r))).digest('hex');

const cadena = leer('cadena.json');
const ctx = leer('referencias/registro_publico.json');
const b0 = cadena[0];
const evaluar = (votos, registro = ctx.validadores, hash = b0.hash) => {
  const r = evaluarQuorum(votos, registro, hash, ctx.red);
  return { aceptado: r.aceptado, votosValidos: r.votosValidos, organizaciones: r.organizaciones, errores: r.errores };
};
const unaOrganizacion = structuredClone(ctx.validadores);
for (const v of Object.values(unaOrganizacion)) v.organizacion = 'operador_unico';

const quorum = {
  'Q01 cuatro validadores': evaluar(b0.votos),
  'Q02 tres validadores (uno ausente)': evaluar(b0.votos.slice(0, 3)),
  'Q03 dos validadores (dos ausentes)': evaluar(b0.votos.slice(0, 2)),
  'Q04 voto repetido': evaluar([b0.votos[0], b0.votos[0], b0.votos[1]]),
  'Q05 tres claves de una sola organizacion': evaluar(b0.votos.slice(0, 3), unaOrganizacion),
  'Q06 validador desconocido': evaluar([...b0.votos.slice(0, 3), { ...b0.votos[3], validador: 'desconocido' }]),
  'Q07 votos validos usados en otro bloque': evaluar(b0.votos.slice(0, 3), ctx.validadores, cadena[1].hash),
};
const archivos = ['cadena.json', ...ctx.organizaciones.map(o => `nodos/${o}.json`)];
const replicas = Object.fromEntries(archivos.map(a => [a, sha256(a)]));
const salida = {
  fuente: `${carpeta}/ (misma ejecución que resultados.json)`,
  bloque: 0, hashBloque: b0.hash, quorum,
  replicas_sha256: replicas,
  replicas_identicas: new Set(Object.values(replicas)).size === 1,
};
writeFileSync(ruta('analisis_quorum.json'), JSON.stringify(salida, null, 2) + '\n');
console.log(JSON.stringify(salida, null, 2));
