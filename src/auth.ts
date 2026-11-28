import crypto from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { sesiones } from "./datos.js";

// Cifra la contraseña para no guardarla en texto plano
export function cifrar(contrasena: string): string {
  return crypto.createHash("sha256").update(contrasena).digest("hex");
}

// Crea un token de sesión para el jugador
export function crearToken(jugadorId: number): string {
  const token = crypto.randomUUID();
  sesiones.set(token, jugadorId);
  return token;
}

// Middleware: revisa que la petición traiga un token válido
// Header esperado -> Authorization: Bearer <token>
export function requiereSesion(req: Request, res: Response, next: NextFunction) {
  const token = (req.headers.authorization ?? "").replace("Bearer ", "");
  const jugadorId = sesiones.get(token);

  if (!jugadorId) {
    return res.status(401).json({ error: "Debes iniciar sesión" });
  }

  res.locals.jugadorId = jugadorId;
  next();
}
