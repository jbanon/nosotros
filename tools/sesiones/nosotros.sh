#!/bin/bash
# Arranca (si no están ya) las cinco sesiones de Claude Code de Nosotros, con control remoto y conservando su contexto:
#   Nosotros-Arq    (~/proyectos, retoma su conversación por id)
#   Nosotros-Opus   (~/proyectos/love-opus, --continue)
#   Nosotros-Sonnet (~/proyectos/love-sonnet, --continue)
#   Nosotros-Fable  (~/proyectos/love-fable, --continue)
#   Nosotros-Atlas  (~/proyectos/love-atlas, --continue)
# Idempotente: si la sesión tmux ya existe, no la toca. Se lanza a mano o al encender (crontab @reboot).
# Roles y reglas: .arq/programadores.md
set -uo pipefail

CLAUDE="$HOME/.local/bin/claude"
BASE="$HOME/proyectos"
ARQ_ID="dc3bf286-6a09-4d53-becf-01001a0dd6d4"   # conversación de Nosotros-Arq (la que montó todo esto)

prompt_prog() {
  echo "Eres $1, programador de la app Nosotros. Lee CLAUDE.md y .arq/programadores.md (tu rol, tu worktree, tu puerto y las reglas). Contesta en una línea que estás listo y espera instrucciones de Javi o de Nosotros-Arq."
}

# lanzar <tmux> <nombre> <dir> <modelo|-> <resume-id|-> [alias tmux que también cuenta como «ya está»]
lanzar() {
  local t=$1 n=$2 d=$3 m=$4 id=$5 alias=${6:-}
  if tmux has-session -t "=$t" 2>/dev/null || { [ -n "$alias" ] && tmux has-session -t "=$alias" 2>/dev/null; }; then
    echo "$n: ya está"; return
  fi
  local hist="$HOME/.claude/projects/$(echo "$d" | sed 's#[/.]#-#g')"
  local args="--remote-control $n -n $n --permission-mode auto"
  [ "$m" != "-" ] && args="$args --model $m"
  if [ "$id" != "-" ] && [ -f "$hist/$id.jsonl" ]; then
    args="$args --resume $id"
  elif compgen -G "$hist/*.jsonl" > /dev/null; then
    args="$args --continue"
  else
    args="$args \"$(prompt_prog "$n")\""
  fi
  tmux new-session -d -s "$t" -c "$d"
  tmux send-keys -t "$t" "$CLAUDE $args" Enter
  echo "$n: arrancada ($args)" | cut -c1-160
}

lanzar nosotros-arq    Nosotros-Arq    "$BASE"             -      "$ARQ_ID" programador
lanzar nosotros-opus   Nosotros-Opus   "$BASE/love-opus"   opus   -
lanzar nosotros-sonnet Nosotros-Sonnet "$BASE/love-sonnet" sonnet -
lanzar nosotros-fable  Nosotros-Fable  "$BASE/love-fable"  fable  -
lanzar nosotros-atlas  Nosotros-Atlas  "$BASE/love-atlas"  fable  -
