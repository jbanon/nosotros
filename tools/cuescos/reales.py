# Pedos reales (Javier, 2026-12-17): normaliza los descargados a ~-11 LUFS, sin clipping. Uso: python3 -I reales.py DIR_DESCARGAS DIR_SALIDA
# Fuentes y licencias: Seed/cuescos/LICENCIAS.md. Los nombres de DIR_DESCARGAS son los de la tabla M.
import subprocess,sys
M={"clasico":"mk2890","timido":"mk2889","trompetilla":"mk3043","croqueta":"mk3052","pato":"sb-rasp","globo":"mk3051","hipo":"mk3041","pregunta":"mk3055","moto":"mk3054","zapatilla":"mk2891","tuba":"mk3050","portazo":"mk3056","terremoto":"mk3053","eterno":"sb-bean"}
def meas(f):
    o=subprocess.run(["ffmpeg","-nostats","-i",f,"-af","ebur128=peak=true","-f","null","-"],capture_output=True,text=True).stderr.splitlines()
    return float([l for l in o if l.strip().startswith("I:")][-1].split()[1]), float([l for l in o if l.strip().startswith("Peak:")][-1].split()[1])
for k,v in M.items():
    base="silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.01,highpass=f=60,acompressor=threshold=0.025:ratio=10:attack=4:release=90:makeup=1"
    subprocess.run(["ffmpeg","-y","-v","error","-i",f"{sys.argv[1]}/{v}.mp3","-ac","1","-af",base,"-ar","44100",f"{sys.argv[2]}/_t.wav"],check=True)
    I,_=meas(f"{sys.argv[2]}/_t.wav"); g=min(-10-I, 34)
    for _ in range(5):
        subprocess.run(["ffmpeg","-y","-v","error","-i",f"{sys.argv[2]}/_t.wav","-af",f"volume={g}dB,alimiter=limit=0.8:attack=1:release=30:level=false","-b:a","96k",f"{sys.argv[2]}/r-{k}.mp3"],check=True)
        I2,P=meas(f"{sys.argv[2]}/r-{k}.mp3")
        if abs(I2+10)<0.7: break
        g+= -10-I2
    print(f"{k:12} <- {v:8} LUFS={I2} TP={P}")
