#!/bin/bash
# La música del episodio 25 (España): tres guitarras de Wikimedia Commons, cortadas a la medida de las escenas (los tiempos son los
# de ESCENAS25 en src/Corto25.jsx). Uso: ./musica25.sh carpeta [familia]   (la carpeta tiene recuerdos.ogg, capricho.ogg y
# danza5.ogg; de dónde salen, en Seed/mundo/espana/CREDITOS.md). Con «familia» hace musica25f.m4a, 6 s más larga (la escena apagada).
set -e
cd "$1"; MAS=0; SAL=musica25.m4a; [ "$2" = familia ] && { MAS=6; SAL=musica25f.m4a; }
for p in recuerdos capricho danza5; do [ -f n-$p.wav ] || ffmpeg -nostdin -v error -y -i $p.ogg -vn -af "loudnorm=I=-16:TP=-1.5:LRA=11" -ar 44100 -ac 2 n-$p.wav </dev/null; done
seg() { ffmpeg -nostdin -v error -y -ss $2 -t $3 -i $1 -vn -af "afade=t=in:d=$4,afade=t=out:st=$(echo "$3 - $5" | bc):d=$5" $6 </dev/null; }
seg n-recuerdos.wav 2 8.0 0.3 0.25 a1.wav                                    # la leyenda (8 s)
ffmpeg -nostdin -v error -y -f lavfi -i anullsrc=r=44100:cl=stereo -t 0.5 a2.wav </dev/null   # el corte en seco de la verdad
seg n-capricho.wav 60 13.5 0.05 0.25 a3.wav                                  # la verdad y la maestra
seg n-danza5.wav 1 27.7 0.05 0.25 a4.wav                                     # el entrenamiento
T=$(echo "48 + $MAS" | bc)
seg n-recuerdos.wav 20 $T 0.3 4 a5.wav                                       # el camino, el sello, el remate y los créditos, de un tirón
printf "file a1.wav\nfile a2.wav\nfile a3.wav\nfile a4.wav\nfile a5.wav\n" > lista.txt
ffmpeg -nostdin -v error -y -f concat -i lista.txt -ar 44100 -c:a aac -b:a 128k $SAL </dev/null
echo "$SAL: $(ffprobe -v error -show_entries format=duration -of csv=p=0 $SAL) s → copiar a public/"
