import json, re, sys, glob, os
D = "/home/persyadmin/proyectos/love/Seed/pensar"
PROHIBIDAS = r"\b(cursos?|clases?|lecci[oó]n(es)?|estudi\w*|ex[aá]men(es)?|profes?(or|ora|es|oras)?|deberes|temas?|aprend\w*|explica\w*|tests?|cuestionarios?|cole|colegio|instituto|recreo|alumn\w*|maestr\w*|asignaturas?|tareas?|ejercicios?|nota|notas|apuntes|pizarra|pupitre|aula|academ\w*|escuela|escolar|evaluar|evaluaci[oó]n|suspend\w*|aprobar|aprobado|repasar|repaso)\b"
FILOS = r"(filosof|s[oó]crates|plat[oó]n|herácli|heracli|descartes|sartre|foot|rawls|danto|epicuro|kant|mill\b|bentham|hobbes|rousseau|locke|hume|tolst|nozick|arist[oó]teles|epicteto|s[eé]neca|marco aurelio|teseo|caverna|cogito|nietzsche|di[oó]genes)"
QS = {"javi","raquel","naia","marcos","elsa","miranda","aroa","briska"}
ganadas = set(); todas = set(); errores = []
def texto(o):
    if isinstance(o, dict): return " ".join(texto(v) for v in o.values())
    if isinstance(o, list): return " ".join(texto(v) for v in o)
    return str(o) if isinstance(o, str) else ""
for n in range(1, 9):
    f = f"{D}/t{n}.json"
    if not os.path.exists(f): continue
    t = json.load(open(f))
    tx = texto(t)
    for m in re.finditer(PROHIBIDAS, tx, re.I): errores.append(f"t{n}: prohibida «{m.group(0)}» …{tx[max(0,m.start()-40):m.end()+30]}…")
    for m in re.finditer(FILOS, tx, re.I): errores.append(f"t{n}: filosofo/filosofia «{m.group(0)}» …{tx[max(0,m.start()-40):m.end()+30]}…")
    if t.get("temporada") != n: errores.append(f"t{n}: temporada={t.get('temporada')}")
    assert len(t["marrones"]) == 4, f"t{n}: {len(t['marrones'])} marrones"
    for mar in t["marrones"]:
        mid = mar["id"]
        cids = [c["id"] for c in mar["cartas"]]
        for c in cids:
            if c in todas: errores.append(f"t{n}/{mid}: carta repetida {c}")
            todas.add(c)
        if not (3 <= len(cids) <= 5): errores.append(f"t{n}/{mid}: {len(cids)} cartas")
        otorgadas = set(); tipos = []
        for p in mar["pasos"]:
            tipos.append(p["tipo"])
            if p["tipo"] == "pillar":
                for l in p["lineas"]:
                    if "q" in l and l["q"] not in QS: errores.append(f"t{n}/{mid}: q raro {l['q']}")
                    if "carta" in l:
                        if l["carta"] not in cids: errores.append(f"t{n}/{mid}: pillar da carta desconocida {l['carta']}")
                        otorgadas.add(l["carta"])
            elif p["tipo"] == "grupo":
                for ms in p["mensajes"]:
                    if ms["q"] not in QS: errores.append(f"t{n}/{mid}: q raro {ms['q']}")
                    ok = ms["ok"]
                    if ok != "legal" and ok not in ganadas and ok not in otorgadas: errores.append(f"t{n}/{mid}: grupo ok={ok} no ganada")
                    for k in ("pista","por"):
                        if k not in ms: errores.append(f"t{n}/{mid}: grupo sin {k}")
            elif p["tipo"] == "rafaga":
                for fr in p["frases"]:
                    if fr["ok"] not in ("verdad","trola","depende"): errores.append(f"t{n}/{mid}: rafaga ok={fr['ok']}")
                    if "por" not in fr: errores.append(f"t{n}/{mid}: rafaga sin por")
            elif p["tipo"] == "dilema":
                for parte in (p, p["giro"]):
                    ids = [o["id"] for o in parte["opciones"]]
                    if not (2 <= len(ids) <= 4) or len(set(ids)) != len(ids): errores.append(f"t{n}/{mid}: dilema opciones {ids}")
                    for o in parte["opciones"]:
                        if "replica" not in o: errores.append(f"t{n}/{mid}: opcion sin replica")
            elif p["tipo"] == "escala":
                for k in ("pregunta","extremos","pasos","por"):
                    if k not in p: errores.append(f"t{n}/{mid}: escala sin {k}")
            else: errores.append(f"t{n}/{mid}: tipo raro {p['tipo']}")
        if set(cids) != otorgadas: errores.append(f"t{n}/{mid}: cartas no otorgadas en pillar: {set(cids)^otorgadas}")
        ganadas |= set(cids)
        for k in ("titulo","emoji","teaser","narra","liante","papel","lia_jueces"):
            if k not in mar: errores.append(f"t{n}/{mid}: falta {k}")
        for k in ("apertura","objetivo","concede","deja_pensando","evitar"):
            if k not in mar["liante"]: errores.append(f"t{n}/{mid}: liante sin {k}")
        if set(mar["lia_jueces"]["rubrica"]) != {"1","2","3"}: errores.append(f"t{n}/{mid}: rubrica")
        print(f"t{n}/{mid}: cartas={len(cids)} pasos={tipos}")
    for k in ("titulo","subtitulo","emoji","disfrazado","ficha"): 
        if k not in t: errores.append(f"t{n}: falta {k}")
    for k in ("titulo","idea","claves","pregunta_cena"):
        if k not in t["ficha"]: errores.append(f"t{n}: ficha sin {k}")
    if len(t["disfrazado"].get("pistas",[])) < 3: errores.append(f"t{n}: pocas pistas")
ff = f"{D}/final.json"
if os.path.exists(ff):
    fj = json.load(open(ff)); tx = texto(fj).replace("has aprendido filosofía", "has ... filosofía")
    for m in re.finditer(PROHIBIDAS, tx, re.I): errores.append(f"final: prohibida «{m.group(0)}» …{tx[max(0,m.start()-40):m.end()+30]}…")
g = f"{D}/guia.md"
if os.path.exists(g):
    tx = open(g).read()
print(f"cartas totales: {len(todas)}")
print("\n".join(errores) if errores else "SIN ERRORES")
sys.exit(1 if errores else 0)
