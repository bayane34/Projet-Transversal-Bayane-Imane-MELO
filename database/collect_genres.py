"""Archive community genre assignments separately from CC0 release metadata."""
import json
from collect import OUT, fetch

GENRES = OUT.with_name("genres.json")
if __name__ == "__main__":
    genres = json.loads(GENRES.read_text(encoding="utf-8")) if GENRES.exists() else {}
    for artist in json.loads(OUT.read_text(encoding="utf-8")):
        wanted = {r["group"] for r in artist["albums"]}
        if wanted.issubset(genres):
            continue
        groups = fetch("release-group/", artist=artist["id"], type="album", inc="genres", limit=100)["release-groups"]
        for group in groups:
            if group["id"] in wanted:
                tags = sorted(group.get("genres", []), key=lambda tag: (-tag["count"], tag["name"]))
                genres[group["id"]] = next((t["name"] for t in tags if t["count"] > 0), None)
        temp = GENRES.with_suffix(".tmp")
        temp.write_text(json.dumps(genres, indent=1, ensure_ascii=False), encoding="utf-8")
        temp.replace(GENRES)
