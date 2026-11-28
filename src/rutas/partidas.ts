import { Router } from "express";
import { partidas, personajes, usuarios, contador, type Partida, type Lado } from "../datos.js";
import { requiereSesion } from "../auth.js";
import { acciones, activo, crearCombatiente, ejecutarAccion, equipoSistema, finalizar, iniciarCombate, ladoActual, turnoSistema } from "../combate.js";

const router = Router();

// Arma el equipo con los personajes del jugador (de 1 a 3, sin repetir)
// Devuelve el lado o un mensaje de error
function armarEquipo(jugadorId: number, ids: number[]): Lado | string {
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 3) {
    return "Debes enviar personajes: una lista de 1 a 3 ids de tus personajes";
  }
  if (new Set(ids).size !== ids.length) return "No puedes repetir personajes en el equipo";

  const equipo = [];
  for (const id of ids) {
    const personaje = personajes.find((p) => p.id === Number(id));
    if (!personaje) return `El personaje ${id} no existe`;
    if (personaje.jugadorId !== jugadorId) return `El personaje ${id} no es tuyo`;
    equipo.push(crearCombatiente(personaje));
  }

  const jugador = usuarios.find((u) => u.id === jugadorId);
  return { jugadorId, nombre: jugador?.usuario ?? "", equipo };
}

// Resumen para la lista de partidas
function resumen(p: Partida) {
  return {
    id: p.id,
    estado: p.estado,
    creador: p.lado1.nombre,
    oponente: p.lado2?.nombre ?? null,
    invitadoId: p.invitadoId,
    contraSistema: p.contraSistema,
    ganador: p.ganador,
  };
}

// Estado completo de la partida, con el nombre de quien tiene el turno
function detalle(p: Partida) {
  return { ...p, turnoJugador: p.turnoDe ? ladoActual(p).nombre : null };
}

// Busca la partida por su id
function buscar(id: any) {
  return partidas.find((p) => p.id === Number(id));
}

// POST /api/games -> Crear partida
// body: { personajes: [ids], oponenteId?: number, contraSistema?: boolean }
router.post("/games", requiereSesion, (req, res) => {
  const jugadorId: number = res.locals.jugadorId;
  const { personajes: ids, oponenteId, contraSistema } = req.body ?? {};

  const lado1 = armarEquipo(jugadorId, ids);
  if (typeof lado1 === "string") return res.status(400).json({ error: lado1 });

  if (oponenteId !== undefined) {
    if (oponenteId === jugadorId) return res.status(400).json({ error: "No puedes invitarte a ti mismo" });
    if (!usuarios.some((u) => u.id === oponenteId)) {
      return res.status(404).json({ error: "El oponente no existe" });
    }
  }

  const partida: Partida = {
    id: contador.partida++,
    estado: "Pendiente",
    creadorId: jugadorId,
    invitadoId: contraSistema ? null : oponenteId ?? null,
    contraSistema: Boolean(contraSistema),
    lado1,
    lado2: null,
    turnoDe: null,
    turno: 0,
    ganador: null,
    ganadorId: null,
    perdedorId: null,
    historial: [],
  };

  // Contra el sistema la partida empieza de una vez
  if (partida.contraSistema) {
    partida.lado2 = { jugadorId: null, nombre: "Sistema", equipo: equipoSistema(lado1.equipo.length) };
    iniciarCombate(partida);
    if (partida.turnoDe === "lado2") turnoSistema(partida);
  }

  partidas.push(partida);
  res.status(201).json(detalle(partida));
});

// GET /api/games -> Listar partidas (opcional: ?estado=Pendiente para ver las disponibles)
router.get("/games", (req, res) => {
  const estado = req.query.estado;
  const lista = estado ? partidas.filter((p) => p.estado === estado) : partidas;
  res.json(lista.map(resumen));
});

// GET /api/games/:id -> Consultar partida
router.get("/games/:id", (req, res) => {
  const partida = buscar(req.params.id);
  if (!partida) return res.status(404).json({ error: "Partida no encontrada" });
  res.json(detalle(partida));
});

// POST /api/games/:id/join -> Unirse a partida
// body: { personajes: [ids] }
router.post("/games/:id/join", requiereSesion, (req, res) => {
  const jugadorId: number = res.locals.jugadorId;
  const partida = buscar(req.params.id);
  if (!partida) return res.status(404).json({ error: "Partida no encontrada" });

  if (partida.estado !== "Pendiente") {
    return res.status(409).json({ error: "La partida no está disponible" });
  }
  if (partida.creadorId === jugadorId) {
    return res.status(400).json({ error: "No puedes unirte a tu propia partida" });
  }
  if (partida.invitadoId !== null && partida.invitadoId !== jugadorId) {
    return res.status(403).json({ error: "Esta partida es solo para el jugador invitado" });
  }

  const lado2 = armarEquipo(jugadorId, req.body?.personajes);
  if (typeof lado2 === "string") return res.status(400).json({ error: lado2 });

  partida.lado2 = lado2;
  iniciarCombate(partida);
  res.json(detalle(partida));
});

// POST /api/games/:id/actions -> Ejecutar acción
// body: { accion: "atacar" | "defender" | "habilidad" | "curar", personajeId?: number }
router.post("/games/:id/actions", requiereSesion, (req, res) => {
  const jugadorId: number = res.locals.jugadorId;
  const partida = buscar(req.params.id);
  if (!partida) return res.status(404).json({ error: "Partida no encontrada" });

  if (partida.estado !== "En curso") {
    return res.status(409).json({ error: "La partida no está en curso" });
  }

  // ¿En qué lado está el jugador?
  let miLado = null;
  if (partida.lado1.jugadorId === jugadorId) miLado = "lado1";
  if (partida.lado2?.jugadorId === jugadorId) miLado = "lado2";
  if (!miLado) return res.status(403).json({ error: "No participas en esta partida" });

  // Solo puede jugar el usuario cuyo turno esté activo (y solo una acción por turno)
  if (partida.turnoDe !== miLado) return res.status(403).json({ error: "No es tu turno" });

  const accion = String(req.body?.accion ?? "").toLowerCase();
  if (!acciones.includes(accion)) {
    return res.status(400).json({ error: "La acción debe ser atacar, defender, habilidad o curar" });
  }

  // Por defecto actúa el primer personaje vivo; también se puede escoger uno
  const lado = ladoActual(partida);
  let actor = activo(lado)!;
  if (req.body?.personajeId !== undefined) {
    const elegido = lado.equipo.find((c) => c.personajeId === Number(req.body.personajeId));
    if (!elegido) return res.status(400).json({ error: "Ese personaje no está en tu equipo" });
    if (elegido.derrotado) {
      return res.status(400).json({ error: `${elegido.nombre} está derrotado y no puede actuar` });
    }
    actor = elegido;
  }

  const error = ejecutarAccion(partida, accion, actor);
  if (error) return res.status(400).json({ error });

  // Si se juega contra el sistema, el sistema responde de una vez
  if (partida.estado === "En curso" && partida.contraSistema && partida.turnoDe === "lado2") {
    turnoSistema(partida);
  }

  res.json(detalle(partida));
});

// GET /api/games/:id/history -> Consultar historial
router.get("/games/:id/history", (req, res) => {
  const partida = buscar(req.params.id);
  if (!partida) return res.status(404).json({ error: "Partida no encontrada" });
  res.json(partida.historial);
});

// POST /api/games/:id/finish -> Finalizar partida
// Si está pendiente se cancela; si está en curso, el que la termina pierde (abandono)
router.post("/games/:id/finish", requiereSesion, (req, res) => {
  const jugadorId: number = res.locals.jugadorId;
  const partida = buscar(req.params.id);
  if (!partida) return res.status(404).json({ error: "Partida no encontrada" });

  const participa = partida.lado1.jugadorId === jugadorId || partida.lado2?.jugadorId === jugadorId;
  if (!participa) return res.status(403).json({ error: "No participas en esta partida" });

  if (partida.estado === "Pendiente") {
    partida.estado = "Cancelada";
  } else if (partida.estado === "En curso") {
    // Gana el otro jugador
    if (partida.lado1.jugadorId === jugadorId) {
      finalizar(partida, partida.lado2!, partida.lado1);
    } else {
      finalizar(partida, partida.lado1, partida.lado2!);
    }
  } else {
    return res.status(409).json({ error: `La partida ya está ${partida.estado.toLowerCase()}` });
  }

  res.json(detalle(partida));
});

export default router;
