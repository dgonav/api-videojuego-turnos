import express from "express";
import usuarios from "./rutas/usuarios.js";
import personajes from "./rutas/personajes.js";
import partidas from "./rutas/partidas.js";

const app = express();
app.use(express.json());

// Todas las rutas empiezan por /api
app.use("/api", usuarios);
app.use("/api", personajes);
app.use("/api", partidas);

const port = process.env.PORT ?? 3000;
app.listen(port, () => console.log(`API del videojuego en http://localhost:${port}/api`));
