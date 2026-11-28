// Los datos se guardan en la memoria del servidor (arrays).
// Si se reinicia el servidor, los datos se borran.

export type Clase = "guerrero" | "mago" | "arquero";

export type Usuario = {
  id: number;
  usuario: string;
  nombre: string;
  contrasena: string; // se guarda cifrada (hash)
};

export type Personaje = {
  id: number;
  jugadorId: number;
  nombre: string;
  clase: Clase;
  nivel: number;
  vida: number;
  ataque: number;
  defensa: number;
  velocidad: number;
};

// Copia de un personaje dentro de una partida
export type Combatiente = {
  personajeId: number;
  nombre: string;
  clase: Clase;
  vidaMaxima: number;
  vida: number;
  ataque: number;
  defensa: number;
  velocidad: number;
  derrotado: boolean;
  defendiendo: boolean;
  habilidadesUsadas: number;
};

// Cada partida tiene dos lados. jugadorId = null significa que lo controla el sistema.
export type Lado = {
  jugadorId: number | null;
  nombre: string;
  equipo: Combatiente[];
};

export type Estado = "Pendiente" | "En curso" | "Finalizada" | "Cancelada";

export type RegistroHistorial = {
  turno: number;
  jugador: string;
  personaje: string;
  accion: string;
  objetivo: string | null;
  valor: number;
  mensaje: string;
};

export type Partida = {
  id: number;
  estado: Estado;
  creadorId: number;
  invitadoId: number | null;
  contraSistema: boolean;
  lado1: Lado;
  lado2: Lado | null;
  turnoDe: "lado1" | "lado2" | null;
  turno: number;
  ganador: string | null;
  ganadorId: number | null; // null si nadie ha ganado o si ganó el sistema
  perdedorId: number | null;
  historial: RegistroHistorial[];
};

export const usuarios: Usuario[] = [];
export const personajes: Personaje[] = [];
export const partidas: Partida[] = [];

// Sesiones activas: token -> id del jugador
export const sesiones = new Map<string, number>();

// Contadores para los id
export const contador = { usuario: 1, personaje: 1, partida: 1 };

// Atributos iniciales según la clase
export const atributosPorClase: Record<Clase, { vida: number; ataque: number; defensa: number; velocidad: number }> = {
  guerrero: { vida: 120, ataque: 15, defensa: 10, velocidad: 5 },
  mago: { vida: 90, ataque: 20, defensa: 5, velocidad: 7 },
  arquero: { vida: 100, ataque: 17, defensa: 7, velocidad: 10 },
};
