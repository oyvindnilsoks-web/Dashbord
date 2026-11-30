"""Eksporterer innholdet i det trykte «Aktivitetshefte matematikk 7 – Tallknusere» til src/data/mattehefte.json,
så den digitale utgaven bruker nøyaktig de samme oppgavene, brettene og svarene som papirheftet.

Kjør:  python3 scripts/eksporter-mattehefte.py [sti/til/innhold.json]
Standard kilde: /home/claude/mattehefte/data/innhold.json (generatoren lager den og regner ut fasiten med kode).
Skriptet endrer ikke svarene. Det kontrollerer bare at strukturen er hel, før filen kopieres.
"""
import json
import sys
from pathlib import Path

KILDE = Path(sys.argv[1] if len(sys.argv) > 1 else "/home/claude/mattehefte/data/innhold.json")
MAAL = Path(__file__).resolve().parent.parent / "src" / "data" / "mattehefte.json"

d = json.loads(KILDE.read_text(encoding="utf-8"))
assert set(d) == {"meta", "sider"}, "uventede toppnøkler"
ider = [s["id"] for s in d["sider"]]
assert len(ider) == len(set(ider)), "doble side-id-er"
oppg = [t["id"] for s in d["sider"] for t in s["tasks"]]
assert len(oppg) == len(set(oppg)), "doble oppgave-id-er"
for s in d["sider"]:
    assert s["sec"] in {x["id"] for x in d["meta"]["seksjoner"]}, s["id"]
    for g in s["goals"] or []:
        assert g in {m["id"] for m in d["meta"]["maal"]}, (s["id"], g)

MAAL.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(f"{len(ider)} sider, {len(oppg)} oppgaver -> {MAAL} ({MAAL.stat().st_size // 1024} kB)")
