import { atributosPorClase, type Clase, type Combatiente, type Lado, type Partida, type Personaje } from "./datos.js";

export const acciones = ["atacar", "defender", "habilidad", "curar"];
export const MAX_HABILIDADES = 2; // usos de la habilidad especial por personaje

// Copia un personaje para usarlo dentro de una partida
export function crearCombatiente(p: Personaje): Combatiente {
  return {
    personajeId: p.id,
    nombre: p.nombre,
    clase: p.clase,
    vidaMaxima: p.vida,
    vida: p.vida,
    ataque: p.ataque,
    defensa: p.defensa,
    velocidad: p.velocidad,
    derrotado: false,
    defendiendo: false,
    habilidadesUsadas: 0,
  };
}

// Crea el equipo enemigo controlado por el sistema (mismo tamaño que el del jugador)
export function equipoSistema(cantidad: number): Combatiente[] {
  const clases: Clase[] = ["guerrero", "mago", "arquero"];
  const equipo: Combatiente[] = [];
  for (let i = 0; i < cantidad; i++) {
    const clase = clases[i % 3];
    const base = atributosPorClase[clase];
    equipo.push(
      crearCombatiente({ id: 0, jugadorId: 0, nombre: `Enemigo ${i + 1}`, clase, nivel: 1, ...base })
    );
  }
  return equipo;
}

// Lado que tiene el turno y lado rival
// (el signo ! le indica a TypeScript que el lado2 ya existe porque la partida está en curso)
export function ladoActual(partida: Partida): Lado {
  return partida.turnoDe === "lado1" ? partida.lado1 : partida.lado2!;
}

export function ladoRival(partida: Partida): Lado {
  return partida.turnoDe === "lado1" ? partida.lado2! : partida.lado1;
}

// Primer personaje del equipo que no está derrotado
export function activo(lado: Lado) {
  return lado.equipo.find((c) => !c.derrotado);
}

// Empieza el lado cuyo primer personaje tenga más velocidad
export function iniciarCombate(partida: Partida) {
  const v1 = partida.lado1.equipo[0].velocidad;
  const v2 = partida.lado2!.equipo[0].velocidad;
  partida.estado = "En curso";
  partida.turno = 1;
  partida.turnoDe = v2 > v1 ? "lado2" : "lado1";
}

// Aplica una acción del personaje que juega sobre el primer rival vivo.
// Devuelve un mensaje de error si la acción no se puede hacer.
export function ejecutarAccion(partida: Partida, accion: string, actor: Combatiente): string | null {
  const propio = ladoActual(partida);
  const rival = ladoRival(partida);
  const objetivo = activo(rival)!;

  // La defensa solo dura hasta la siguiente acción del personaje
  actor.defendiendo = false;

  let valor = 0;
  let mensaje = "";

  if (accion === "atacar") {
    valor = Math.max(1, actor.ataque - objetivo.defensa);
    if (objetivo.defendiendo) valor = Math.ceil(valor / 2);
    objetivo.vida -= valor;
    mensaje = `${actor.nombre} atacó a ${objetivo.nombre} y le quitó ${valor} de vida`;
  } else if (accion === "defender") {
    actor.defendiendo = true;
    mensaje = `${actor.nombre} se defiende: recibirá la mitad del daño`;
  } else if (accion === "habilidad") {
    if (actor.habilidadesUsadas >= MAX_HABILIDADES) {
      return `${actor.nombre} ya usó su habilidad especial ${MAX_HABILIDADES} veces`;
    }
    actor.habilidadesUsadas++;
    // La habilidad especial ignora la defensa y hace 1.5 veces el ataque
    valor = Math.round(actor.ataque * 1.5);
    if (objetivo.defendiendo) valor = Math.ceil(valor / 2);
    objetivo.vida -= valor;
    mensaje = `${actor.nombre} usó su habilidad especial contra ${objetivo.nombre} y le quitó ${valor} de vida`;
  } else if (accion === "curar") {
    const antes = actor.vida;
    // Recupera el 25% de la vida máxima, sin pasarse del máximo
    actor.vida = Math.min(actor.vidaMaxima, actor.vida + Math.round(actor.vidaMaxima * 0.25));
    valor = actor.vida - antes;
    mensaje = `${actor.nombre} recuperó ${valor} de vida`;
  }

  // Si la vida llega a cero, el personaje queda derrotado
  if (objetivo.vida <= 0) {
    objetivo.vida = 0;
    objetivo.derrotado = true;
    mensaje += `. ${objetivo.nombre} fue derrotado`;
  }

  partida.historial.push({
    turno: partida.turno,
    jugador: propio.nombre,
    personaje: actor.nombre,
    accion,
    objetivo: accion === "atacar" || accion === "habilidad" ? objetivo.nombre : null,
    valor,
    mensaje,
  });

  // Si todo el equipo rival está derrotado, termina la partida
  if (!activo(rival)) {
    finalizar(partida, propio, rival);
    return null;
  }

  // Cambia el turno
  partida.turnoDe = partida.turnoDe === "lado1" ? "lado2" : "lado1";
  partida.turno++;
  return null;
}

// Marca la partida como finalizada y guarda ganador y perdedor
export function finalizar(partida: Partida, ganador: Lado, perdedor: Lado) {
  partida.estado = "Finalizada";
  partida.turnoDe = null;
  partida.ganador = ganador.nombre;
  partida.ganadorId = ganador.jugadorId;
  partida.perdedorId = perdedor.jugadorId;
}

// Turno del sistema: usa su habilidad especial mientras pueda y luego ataca
export function turnoSistema(partida: Partida) {
  const actor = activo(ladoActual(partida))!;
  const accion = actor.habilidadesUsadas < MAX_HABILIDADES ? "habilidad" : "atacar";
  ejecutarAccion(partida, accion, actor);
}
