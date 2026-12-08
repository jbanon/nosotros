# Simulador de La Ruta de Briska

Juega miles de partidas con bots usando el **mismo motor** que el servidor (`Services/RutaMotor.cs`, incluido por
referencia en `Sim.csproj`) y los datos de `Seed/ruta.json`. Sirve para ajustar reglas midiendo **minutos**, no turnos.

```bash
export PATH=$HOME/.dotnet:$PATH DOTNET_ROOT=$HOME/.dotnet
cd tools/ruta && dotnet run -c Release -- partidas=2000            # 2000 partidas por tamaño de mesa (2, 3 y 4)
dotnet run -c Release -- partidas=500 bots=mixto                      # el asiento 1 es un bot al azar y el resto golosos
dotnet run -c Release -- meta=8 recursosInicio=1 costeCasa=1,1,0,0,2  # prueba reglas sin tocar el JSON
dotnet run -c Release -- meta2=10 campamentosInicio2=2                # sufijo 2: solo las reglas de dos jugadores
```

- Ajustes = campos de `RutaDatos.Reglas` en minúscula inicial (`meta`, `puntosMision`, `dadosBarrio`, `marcos=nuevo|mision|dado`,
  `javi=siempre|consuelo`, `elsa=banco|siete`, `naiaUsos`, `mirandaSendas`, `primeroExtra`…). Los costes van en el orden
  croquetas,huesos,lana,palos,pelotas.
- **Modelo de tiempo** (Javier, 2026-12-08): 8 s por campamento colocado; por turno 5 s de tirada + 25 s de decisión,
  +40 s si hubo ronda de comercio entre jugadores, +20 s por misión completada (leer la historia).
- Bots: **goloso** (misión > casa > campamento > senda hacia la misión más cercana > comercio con jugadores y Briska > pasar;
  lleva a Briska al campamento del que va ganando) y **azar con sentido** (acciones legales al azar). Lo que sale: minutos
  (media, p10/p50/p90), rondas, victorias por asiento y personaje, bloqueos (partidas sin fin), misiones, ofertas y tratos.
- Los resultados que fijaron las reglas están en `.arq/decisiones.md` («La Ruta de Briska»).
