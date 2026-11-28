# API para videojuego basado en turnos

API REST hecha con Node.js, Express y TypeScript para gestionar jugadores, personajes, partidas y combates por turnos. Los datos se guardan en la memoria del servidor.

## Entregables

- Explicación (PDF): [entregables/Actividad_20_API_Videojuego_Turnos.pdf](entregables/Actividad_20_API_Videojuego_Turnos.pdf)

## Requisitos

- Node.js 20 o superior

## Cómo ejecutar el proyecto

1. Clonar el repositorio:
   ```bash
   git clone https://github.com/dgonav/api-videojuego-turnos.git
   cd api-videojuego-turnos
   ```
2. Instalar las dependencias:
   ```bash
   npm install
   ```
3. Iniciar el servidor:
   ```bash
   npm run dev
   ```
4. La API queda en `http://localhost:3000/api`.

En el archivo `pruebas.http` hay una petición de ejemplo para cada endpoint. Se pueden ejecutar desde VS Code con la extensión REST Client, o con Postman.

## Endpoints

| Método | Endpoint | Funcionalidad |
|---|---|---|
| POST | /api/register | Registrar usuario |
| POST | /api/login | Iniciar sesión |
| GET | /api/players | Listar jugadores |
| GET | /api/players/{id} | Consultar información del jugador |
| PUT | /api/players/{id} | Actualizar perfil |
| GET | /api/players/{id}/statistics | Consultar estadísticas |
| GET | /api/characters | Consultar personajes |
| GET | /api/characters/{id} | Consultar un personaje |
| POST | /api/characters | Crear personaje |
| PUT | /api/characters/{id} | Actualizar personaje |
| DELETE | /api/characters/{id} | Eliminar personaje |
| POST | /api/games | Crear partida |
| GET | /api/games | Listar partidas (`?estado=Pendiente` para ver las disponibles) |
| GET | /api/games/{id} | Consultar partida |
| POST | /api/games/{id}/join | Unirse a partida |
| POST | /api/games/{id}/actions | Ejecutar acción |
| GET | /api/games/{id}/history | Consultar historial |
| POST | /api/games/{id}/finish | Finalizar partida |

Las rutas que crean o modifican datos necesitan el token del login en el encabezado `Authorization: Bearer <token>`.

## Estructura

```
src/
  index.ts             -> servidor Express
  datos.ts             -> tipos y arrays donde se guardan los datos
  auth.ts              -> contraseñas cifradas, tokens y validación de sesión
  combate.ts           -> reglas del combate por turnos
  rutas/
    usuarios.ts        -> registro, login, jugadores y estadísticas
    personajes.ts      -> CRUD de personajes
    partidas.ts        -> partidas, acciones e historial
```
