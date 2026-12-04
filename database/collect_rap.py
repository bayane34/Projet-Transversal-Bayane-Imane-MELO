"""Sélection éditoriale de rap français, éditions et pistes issues de MusicBrainz."""
import json
from urllib.error import URLError
from collect import OUT, collect

NAMES = json.loads((OUT.parents[1] / "frontend/src/app/rap-fr.json").read_text(encoding="utf-8"))
if __name__ == "__main__":
    file = OUT.with_name("rap-fr.json")
    data = json.loads(file.read_text(encoding="utf-8")) if file.exists() else []
    previous = {a["name"]: a for a in json.loads(OUT.read_text(encoding="utf-8"))}
    for name in NAMES:
        if any(a["name"].casefold() == name.casefold() for a in data):
            continue
        try:
            artist = previous.get(name) or collect(name, ("FR", "BE"))
        except (URLError, TimeoutError) as error:
            print(f"{name}: source indisponible ({error}); reprise au prochain lancement", flush=True)
            continue
        if artist and artist["country"] in ("FR","BE"):
            data.append(artist)
            tmp=file.with_suffix(".tmp")
            tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1),encoding="utf-8")
            tmp.replace(file)
            print(name, artist["albums"][0]["title"],flush=True)
