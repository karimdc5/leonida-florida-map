"""Build public/data/landmarks.json (verified Florida pairs) and florida.json (outline).
Inputs: GTADB landmarks.json (CC BY 4.0) path as argv[1], Natural Earth Florida GeoJSON (public domain) as argv[2].
Record layout in GTADB: [gameName, [x_m,y_m], _, realAddress, [lat,lng], _, tags, _, _]."""
import json, re, sys
EXCL = {"unconfirmed","//todo","//may-not-exist","//doesnt_exist","//doesnt-exist?","fictional","cancelled",
        "//address-ambiguous","//todo_not_here?","//make-more-specific-later","//fixme-duplicate?"}
BAD = ("duplicate","possibly","not_here","doesnt","may-not")
AREA = re.compile(r"\b(river|lake|canal|inlet|keys?|bridge|tunnel|causeway|interchange|docks?|berth|pier|marina|viaduct|tennis courts?|construction site)\b", re.I)
def street(a): return bool(re.search(r"\b\d{1,6}[A-Za-z]?\s+[A-Za-z0-9]", a))
src = json.load(open(sys.argv[1]))
out = []
for k, v in src.items():
    name, addr, tags = (v[0] or "").strip(), (v[3] or "").strip(), [t.lower() for t in v[6]]
    try: x, y = float(v[1][0]), float(v[1][1]); lat, lng = float(v[4][0]), float(v[4][1])
    except Exception: continue
    if not (24.3 <= lat <= 31.2 and -87.8 <= lng <= -79.8): continue
    if not addr or addr == "?" or not re.search(r"\bFL\b|Florida", addr, re.I): continue
    if name.startswith("?") or any(t in EXCL or any(b in t for b in BAD) for t in tags): continue
    parts = [p.strip() for p in name.split(",")]
    first = addr.split(",")[0].strip()
    real = first if not re.match(r"^\d", first) and not re.match(r"^[A-Z0-9]{4,}\+", first) else ""
    area = "natural" in tags or bool(AREA.search(name + " " + addr)) and not street(addr)
    out.append({"id": k, "game": parts[0], "gameArea": ", ".join(parts[1:]), "region": parts[-1] if len(parts) > 1 else "Leonida",
                "x": round(x, 1), "y": round(y, 1), "real": real, "address": addr,
                "lat": round(lat, 6), "lng": round(lng, 6), "level": "area" if area else "building"})
json.dump(out, open("public/data/landmarks.json", "w"), ensure_ascii=False, separators=(",", ":"))
fl = json.load(open(sys.argv[2]))
def rnd(c): return [round(c[0], 4), round(c[1], 4)] if isinstance(c[0], float) else [rnd(i) for i in c]
fl["geometry"]["coordinates"] = rnd(fl["geometry"]["coordinates"])
json.dump(fl, open("public/data/florida.json", "w"), separators=(",", ":"))
print(len(out), "pairs;", sum(r["level"] == "building" for r in out), "building-level")
