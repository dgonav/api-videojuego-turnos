import express from "express";
import cors from "cors";
import usuarios from "./rutas/usuarios.js";
import personajes from "./rutas/personajes.js";
import partidas from "./rutas/partidas.js";

const app = express();
app.use(cors());
app.use(express.json());

// Todas las rutas empiezan por /api
app.use("/api", usuarios);
app.use("/api", personajes);
app.use("/api", partidas);

// Ruta no encontrada
app.use((_req, res) => {
  res.status(404).json({ error: "Ruta no encontrada" });
});

// Errores, por ejemplo un JSON mal escrito en el body
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  res.status(400).json({ error: "La petición no es válida: " + err.message });
});

const port = process.env.PORT ?? 3000;
app.listen(port, () => console.log(`API del videojuego en http://localhost:${port}/api`));
