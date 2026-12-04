"""Archive factual artist details supplied by MusicBrainz."""
import json
from collect import OUT, fetch

DETAILS = OUT.with_name("artists.json")
if __name__ == "__main__":
    details = json.loads(DETAILS.read_text(encoding="utf-8")) if DETAILS.exists() else {}
    for artist in json.loads(OUT.read_text(encoding="utf-8")):
        key = artist["id"]
        if key in details:
            continue
        source = fetch("artist/" + key)
        details[key] = {
            "type": source.get("type"),
            "begin": source.get("life-span", {}).get("begin"),
            "beginArea": (source.get("begin-area") or {}).get("name"),
        }
        temp = DETAILS.with_suffix(".tmp")
        temp.write_text(json.dumps(details, indent=1, ensure_ascii=False), encoding="utf-8")
        temp.replace(DETAILS)
