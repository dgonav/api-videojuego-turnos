import { Router } from "express";
import { personajes, contador, atributosPorClase, type Clase, type Personaje } from "../datos.js";
import { requiereSesion } from "../auth.js";

const router = Router();

const clases = ["guerrero", "mago", "arquero"];
// Atributos que deben ser números enteros mayores que 0
const numericos = ["nivel", "vida", "ataque", "defensa", "velocidad"] as const;

function esEnteroPositivo(valor: number) {
  return Number.isInteger(valor) && Number(valor) > 0;
}

// Revisa los atributos numéricos que vengan en el body
function validarAtributos(body: any) {
  for (const campo of numericos) {
    if (body[campo] !== undefined && !esEnteroPositivo(body[campo])) {
      return `${campo} debe ser un número entero mayor que 0`;
    }
  }
  return null;
}

// GET /api/characters -> Consultar personajes (opcional: ?jugadorId=1)
router.get("/characters", (req, res) => {
  const jugadorId = req.query.jugadorId;
  const lista = jugadorId ? personajes.filter((p) => p.jugadorId === Number(jugadorId)) : personajes;
  res.json(lista);
});

// GET /api/characters/:id -> Consultar un personaje
router.get("/characters/:id", (req, res) => {
  const personaje = personajes.find((p) => p.id === Number(req.params.id));
  if (!personaje) return res.status(404).json({ error: "Personaje no encontrado" });
  res.json(personaje);
});

// POST /api/characters -> Crear personaje
router.post("/characters", requiereSesion, (req, res) => {
  const body = req.body ?? {};
  const clase = String(body.clase ?? "").toLowerCase();

  if (!body.nombre) return res.status(400).json({ error: "El nombre es obligatorio" });
  if (!clases.includes(clase)) {
    return res.status(400).json({ error: "La clase debe ser guerrero, mago o arquero" });
  }
  const error = validarAtributos(body);
  if (error) return res.status(400).json({ error });

  // Si no se envían los atributos, se usan los de la clase
  const base = atributosPorClase[clase as Clase];
  const nuevo: Personaje = {
    id: contador.personaje++,
    jugadorId: res.locals.jugadorId,
    nombre: body.nombre,
    clase: clase as Clase,
    nivel: body.nivel ?? 1,
    vida: body.vida ?? base.vida,
    ataque: body.ataque ?? base.ataque,
    defensa: body.defensa ?? base.defensa,
    velocidad: body.velocidad ?? base.velocidad,
  };
  personajes.push(nuevo);
  res.status(201).json(nuevo);
});

// PUT /api/characters/:id -> Actualizar personaje (solo su dueño)
router.put("/characters/:id", requiereSesion, (req, res) => {
  const personaje = personajes.find((p) => p.id === Number(req.params.id));
  if (!personaje) return res.status(404).json({ error: "Personaje no encontrado" });
  if (personaje.jugadorId !== res.locals.jugadorId) {
    return res.status(403).json({ error: "Este personaje no es tuyo" });
  }

  const body = req.body ?? {};
  if (body.clase !== undefined && !clases.includes(String(body.clase).toLowerCase())) {
    return res.status(400).json({ error: "La clase debe ser guerrero, mago o arquero" });
  }
  if (body.nombre !== undefined && !body.nombre) {
    return res.status(400).json({ error: "El nombre no puede estar vacío" });
  }
  const error = validarAtributos(body);
  if (error) return res.status(400).json({ error });

  if (body.nombre !== undefined) personaje.nombre = body.nombre;
  if (body.clase !== undefined) personaje.clase = String(body.clase).toLowerCase() as Clase;
  for (const campo of numericos) {
    if (body[campo] !== undefined) personaje[campo] = body[campo];
  }

  res.json(personaje);
});

// DELETE /api/characters/:id -> Eliminar personaje (solo su dueño)
router.delete("/characters/:id", requiereSesion, (req, res) => {
  const indice = personajes.findIndex((p) => p.id === Number(req.params.id));
  if (indice === -1) return res.status(404).json({ error: "Personaje no encontrado" });
  if (personajes[indice].jugadorId !== res.locals.jugadorId) {
    return res.status(403).json({ error: "Este personaje no es tuyo" });
  }

  personajes.splice(indice, 1);
  res.status(204).send();
});

export default router;
