#!/bin/bash
# Prueba del torneo de la vuelta a casa (España) sin ganar los 24 juegos. SOLO EN LOCAL: usa un handler que en producción da 404.
#   tools/mundo/torneo-prueba.sh http://localhost:5103 galletas.jar 5        → sella las 5 primeras casillas que falten a quien es la sesión
#   tools/mundo/torneo-prueba.sh http://localhost:5103 galletas.jar 3 I-PruebaX → sella 3 a ese usuario de pruebas (para ver la tabla con dos); solo valen los «I-Prueba…»
# El servidor tiene que estar arrancado con MUNDO_ABIERTO=1. Imprime cada casilla sellada: cuántas lleva, si supera la prueba y las Briskas.
U=$1; J=$2; N=${3:-1}; Q=${4:+&u=$4}
T=$(curl -s -b "$J" -c "$J" "$U/Mundo/Espana/Torneo" | grep -o 'name="__RequestVerificationToken"[^>]*value="[^"]*"' | head -1 | sed 's/.*value="//; s/"$//')
[ -z "$T" ] && { echo "No hay página del torneo: ¿servidor arrancado con MUNDO_ABIERTO=1 y sesión válida?"; exit 1; }
curl -s -b "$J" -X POST "$U/Mundo/Espana/Torneo?handler=Sembrar&n=$N$Q" -H "RequestVerificationToken: $T" | sed 's/},{/},\n{/g'; echo
