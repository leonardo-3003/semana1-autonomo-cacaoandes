/** Complete únicamente estas seis funciones apoyándose en el laboratorio guiado.
 * Se conservan los parámetros y los tipos de retorno indicados en docs/CONTRATO.md.
 * Las herramientas criptográficas están implementadas en core.mjs.
 */
import {
  verificarFirma, examinarVotos, verificarPrueba, inspeccionarCadena,
  restaurarClave, huella, firmar,
} from './core.mjs';
import { createPublicKey } from 'node:crypto';

const CAMPOS = ['cantidad', 'emisor', 'fecha', 'id', 'lote', 'tipo'];
const TIPOS = ['REGISTRO', 'DESPACHO', 'RECEPCION'];
const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const QUORUM_VOTOS = 3;
const QUORUM_ORGANIZACIONES = 3;
const texto = valor => typeof valor === 'string' && valor.trim() !== '';

// Devuelva boolean. Compruebe campos, tipos, fecha, cantidad y emisor.
export function validarEvento(evento, organizaciones) {
  if (!evento || typeof evento !== 'object' || Array.isArray(evento)) return false;
  const claves = Object.keys(evento).sort();
  if (claves.length !== CAMPOS.length || claves.some((clave, i) => clave !== CAMPOS[i])) return false;
  if (!texto(evento.id) || !texto(evento.lote) || !texto(evento.emisor)) return false;
  if (!Array.isArray(organizaciones) || !organizaciones.includes(evento.emisor)) return false;
  if (!TIPOS.includes(evento.tipo)) return false;
  if (!Number.isSafeInteger(evento.cantidad) || evento.cantidad <= 0) return false;
  if (typeof evento.fecha !== 'string' || !FORMATO_FECHA.test(evento.fecha)) return false;
  // Date desborda fechas imposibles (30 de febrero -> 2 de marzo): la ida y vuelta las detecta.
  const fecha = new Date(evento.fecha);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString() === evento.fecha;
}

// Devuelva boolean. Verifique contra la clave autorizada y el dominio EVENTO:red.
export function verificarAutoria(tx, actores, red) {
  const emisor = tx?.evento?.emisor;
  // La clave sale del registro autorizado, nunca del mensaje recibido.
  if (typeof emisor !== 'string' || !actores || !Object.hasOwn(actores, emisor)) return false;
  return verificarFirma(tx.evento, tx.firma, actores[emisor].publica, `EVENTO:${red}`);
}

// Devuelva objeto con aceptado, votosValidos, organizaciones y errores. Aplique la política 3 votos y 3 organizaciones.
export function evaluarQuorum(votos, validadores, hashBloque, red) {
  const { votosValidos, organizaciones, errores } = examinarVotos(votos, validadores, hashBloque, red);
  const aceptado = votosValidos >= QUORUM_VOTOS && organizaciones >= QUORUM_ORGANIZACIONES && errores.length === 0;
  return { aceptado, votosValidos, organizaciones, errores };
}

// Devuelva boolean. Compruebe la transacción contra la raíz recibida.
export function verificarInclusion(tx, prueba, raiz) {
  // La raíz es una entrada de confianza: no se recalcula a partir del bloque.
  return verificarPrueba(tx, prueba, raiz);
}

// Devuelva objeto con ok y errores. Reutilice inspeccionarCadena con sus tres reglas.
export function validarCadena(cadena, contexto, checkpoint = null) {
  return inspeccionarCadena(cadena, contexto, { validarEvento, verificarAutoria, evaluarQuorum }, checkpoint);
}

// Devuelva boolean. Restaure, compare identidad y pruebe una firma de desafío. Los errores deben devolver false.
export function recuperarCapacidad(respaldo, contrasena, huellaEsperada, desafio) {
  try {
    const privada = restaurarClave(respaldo, contrasena);
    if (huella(privada) !== huellaEsperada) return false;
    const dominio = 'RECUPERACION:AULA-S1';
    const firma = firmar(desafio, privada, dominio);
    return verificarFirma(desafio, firma, createPublicKey(privada), dominio);
  } catch {
    return false;
  }
}
