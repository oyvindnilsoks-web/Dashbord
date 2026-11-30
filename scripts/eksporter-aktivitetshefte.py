"""Eksporterer kryssord, ordjakter og «Colour by grammar» fra det trykte Aktivitetshefte 5 (EDITION=e)
til src/data/aktivitetshefte-puslespill.json, så den digitale utgaven får nøyaktig de samme rutenettene.

Kjør fra hefte-mappen (generatoren):  cd /home/claude/hefte && EDITION=e python3 <sti>/eksporter-aktivitetshefte.py
Skriptet kontrollerer at hvert ord i ordjaktene finnes nøyaktig én gang og at kryssordene bare inneholder ordene sine.
"""
import json, os, random, sys

assert os.environ.get("EDITION") == "e", "Kjør med EDITION=e"
sys.path.insert(0, os.getcwd())
import puzzles

LOGG = []
_ws, _cw = puzzles.wordsearch, puzzles.crossword


def ws(words, size, dirs, seed=1, **kw):
    g, placed = _ws(words, size, dirs, seed=seed, **kw)
    LOGG.append(("ws", words, g, placed))
    return g, placed


def cw(entries, seed=3, tries=300):
    r = _cw(entries, seed=seed, tries=tries)
    LOGG.append(("cw", entries, r))
    return r


puzzles.wordsearch, puzzles.crossword = ws, cw
import pages  # noqa: E402

PER_SIDE = {}
_add = pages.add


def add(slug, *a, **k):
    if LOGG:
        PER_SIDE[slug] = LOGG[:]
        LOGG.clear()
    return _add(slug, *a, **k)


pages.add = add
import p_talk, p_gram, p_read, p_world, p_write, p_fun, p_xmas, p_cross, p_xswap, p_bingo, p_ws, p_game, p_colour2, p_taskwords, p_extra, p_challenge  # noqa

ORDER = p_challenge.order(p_extra.ORDER)
REV = getattr(p_challenge, "REV", set())


def kryssord(r):
    out, cells, R, C, num = r
    ord_ = [{"nr": n, "ord": w, "hint": cl, "rad": rr, "kol": cc, "retning": "vannrett" if d == "A" else "loddrett"}
            for n, w, cl, rr, cc, d in sorted(out, key=lambda o: (o[5], o[0]))]
    # kontroll: hver rute stemmer med ordene, og bare ordene danner sammenhengende løp
    for o in ord_:
        dr, dc = (0, 1) if o["retning"] == "vannrett" else (1, 0)
        for i, ch in enumerate(o["ord"]):
            assert cells[(o["rad"] + dr * i, o["kol"] + dc * i)] == ch
    assert p_cross.runs_ok(cells, R, C, [o["ord"] for o in ord_])
    return {"rader": R, "kolonner": C, "ord": ord_}


def ordjakt(words, g, placed):
    n = len(g)
    ordliste = []
    for w in words:
        orig = w[::-1] if w[::-1] in REV and w not in REV else w
        assert puzzles.count(g, orig) == 1, orig
        ordliste.append({"ord": orig, "ruter": [list(c) for c in placed[w]] if w == orig else [list(c) for c in reversed(placed[w])]})
    return {"storrelse": n, "rutenett": ["".join(row) for row in g], "ord": ordliste}


ut = {"kryssord": {}, "ordjakt": {}}
for slug in ORDER:
    for item in PER_SIDE.get(slug, []):
        if item[0] == "cw":
            ut["kryssord"][slug] = kryssord(item[2])
        else:
            ut["ordjakt"][slug] = ordjakt(item[1], item[2], item[3])

# Colour by grammar: samme tilfeldige ordvalg som i p_extra.py
rnd = random.Random(21)
klasse = {"G": "noun", "B": "verb", "Y": "number", ".": "adjective"}
kilde = {"G": p_extra.NOUNS, "B": p_extra.VERBS, "Y": p_extra.NUMS, ".": p_extra.ADJS}
ruter = []
for row in p_extra.PIC:
    for ch in row:
        ruter.append({"ord": rnd.choice(kilde[ch]), "klasse": klasse[ch]})
ut["fargerute"] = {"kolonner": len(p_extra.PIC[0]), "ruter": ruter}

mal = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/dashbord/src/data/aktivitetshefte-puslespill.json"
json.dump(ut, open(mal, "w"), ensure_ascii=False, indent=1)
print("kryssord:", list(ut["kryssord"]), "ordjakt:", list(ut["ordjakt"]))
