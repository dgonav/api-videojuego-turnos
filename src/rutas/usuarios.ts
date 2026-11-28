import { Router } from "express";
import { usuarios, partidas, contador, type Usuario } from "../datos.js";
import { cifrar, crearToken, requiereSesion } from "../auth.js";

const router = Router();

// Datos públicos del jugador (sin la contraseña) con sus estadísticas
function datosJugador(u: Usuario) {
  return { id: u.id, usuario: u.usuario, nombre: u.nombre, ...estadisticas(u.id) };
}

// Cuenta victorias y derrotas recorriendo las partidas finalizadas
function estadisticas(jugadorId: number) {
  const jugadas = partidas.filter(
    (p) => p.estado === "Finalizada" && (p.lado1.jugadorId === jugadorId || p.lado2?.jugadorId === jugadorId)
  );
  const victorias = jugadas.filter((p) => p.ganadorId === jugadorId).length;
  const derrotas = jugadas.filter((p) => p.perdedorId === jugadorId).length;
  return { partidasJugadas: jugadas.length, victorias, derrotas };
}

// POST /api/register -> Registrar usuario
router.post("/register", (req, res) => {
  const { usuario, nombre, contrasena } = req.body ?? {};

  if (!usuario || !nombre || !contrasena) {
    return res.status(400).json({ error: "usuario, nombre y contrasena son obligatorios" });
  }
  if (String(contrasena).length < 4) {
    return res.status(400).json({ error: "La contraseña debe tener al menos 4 caracteres" });
  }
  if (usuarios.some((u) => u.usuario === usuario)) {
    return res.status(409).json({ error: "Ese usuario ya existe" });
  }

  const nuevo: Usuario = { id: contador.usuario++, usuario, nombre, contrasena: cifrar(String(contrasena)) };
  usuarios.push(nuevo);
  res.status(201).json(datosJugador(nuevo));
});

// POST /api/login -> Iniciar sesión
router.post("/login", (req, res) => {
  const { usuario, contrasena } = req.body ?? {};
  const encontrado = usuarios.find((u) => u.usuario === usuario && u.contrasena === cifrar(String(contrasena)));

  if (!encontrado) {
    return res.status(401).json({ error: "Usuario o contraseña incorrectos" });
  }

  res.json({ token: crearToken(encontrado.id), jugador: datosJugador(encontrado) });
});

// GET /api/players -> Listar jugadores
router.get("/players", (_req, res) => {
  res.json(usuarios.map(datosJugador));
});

// GET /api/players/:id -> Consultar información del jugador
router.get("/players/:id", (req, res) => {
  const jugador = usuarios.find((u) => u.id === Number(req.params.id));
  if (!jugador) return res.status(404).json({ error: "Jugador no encontrado" });
  res.json(datosJugador(jugador));
});

// PUT /api/players/:id -> Actualizar perfil (solo el propio jugador)
router.put("/players/:id", requiereSesion, (req, res) => {
  const jugador = usuarios.find((u) => u.id === Number(req.params.id));
  if (!jugador) return res.status(404).json({ error: "Jugador no encontrado" });
  if (jugador.id !== res.locals.jugadorId) {
    return res.status(403).json({ error: "Solo puedes actualizar tu propio perfil" });
  }

  const { nombre, contrasena } = req.body ?? {};
  if (nombre !== undefined) {
    if (!nombre) return res.status(400).json({ error: "El nombre no puede estar vacío" });
    jugador.nombre = nombre;
  }
  if (contrasena !== undefined) {
    if (String(contrasena).length < 4) {
      return res.status(400).json({ error: "La contraseña debe tener al menos 4 caracteres" });
    }
    jugador.contrasena = cifrar(String(contrasena));
  }

  res.json(datosJugador(jugador));
});

// GET /api/players/:id/statistics -> Consultar estadísticas
router.get("/players/:id/statistics", (req, res) => {
  const jugador = usuarios.find((u) => u.id === Number(req.params.id));
  if (!jugador) return res.status(404).json({ error: "Jugador no encontrado" });
  res.json({ jugadorId: jugador.id, usuario: jugador.usuario, ...estadisticas(jugador.id) });
});

export default router;
