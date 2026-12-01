"""Eksporterer innholdet i det trykte «Aktivitetshefte matematikk 7 – Tallknusere» til src/data/mattehefte.json,
så den digitale utgaven bruker nøyaktig de samme oppgavene, brettene og svarene som papirheftet.

Kjør:  python3 scripts/eksporter-mattehefte.py [sti/til/innhold.json]
Standard kilde: /home/claude/mattehefte/data/innhold.json (generatoren lager den og regner ut fasiten med kode).
Skriptet endrer ikke svarene. Det kontrollerer bare at strukturen er hel, før filen kopieres.
Finn-feil-oppgavene (`finddiff`) lagrer bare endringene (`diffs`). Grunnscenen (`gen3.scene_base()` og fargene) ligger i generatoren,
så den eksporteres også, til src/data/mattehefte-scene.json.
"""
import json
import sys
from pathlib import Path

KILDE = Path(sys.argv[1] if len(sys.argv) > 1 else "/home/claude/mattehefte/data/innhold.json")
DATA = Path(__file__).resolve().parent.parent / "src" / "data"
MAAL = DATA / "mattehefte.json"
SCENE = DATA / "mattehefte-scene.json"

d = json.loads(KILDE.read_text(encoding="utf-8"))
assert set(d) == {"meta", "sider"}, "uventede toppnøkler"
ider = [s["id"] for s in d["sider"]]
oppg = [t["id"] for s in d["sider"] for t in s["tasks"]]
# Side-id og oppgave-id må være unike (svarene lagres på oppgave-id).
for navn, liste in (("side-id", ider), ("oppgave-id", oppg)):
    dobbelt = sorted({x for x in liste if liste.count(x) > 1})
    assert not dobbelt, f"doble {navn}-er i kilden: {', '.join(dobbelt)}"
for s in d["sider"]:
    assert s["sec"] in {x["id"] for x in d["meta"]["seksjoner"]}, s["id"]
    for g in s["goals"] or []:
        assert g in {m["id"] for m in d["meta"]["maal"]}, (s["id"], g)

MAAL.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(f"{len(ider)} sider, {len(oppg)} oppgaver -> {MAAL} ({MAAL.stat().st_size // 1024} kB)")

# Grunnscenen til «Finn de fem feilene». Generatoren ligger ved siden av innhold.json (data/ -> ..).
gen = KILDE.resolve().parent.parent
if (gen / "gen3.py").exists():
    sys.path.insert(0, str(gen))
    import gen3  # noqa: E402

    scene = {"farger": gen3.COL, "elementer": gen3.scene_base()}
    SCENE.write_text(json.dumps(scene, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"scene: {len(scene['elementer'])} elementer -> {SCENE}")
elif not SCENE.exists():
    sys.exit("fant ikke gen3.py, og src/data/mattehefte-scene.json mangler")
