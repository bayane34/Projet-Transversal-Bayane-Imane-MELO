"""Build the offline catalogue from official editions. Run from any directory."""
import json
import time
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

OUT = Path(__file__).with_name("musicbrainz.json")
ARTISTS = """Radiohead|Daft Punk|Björk|Massive Attack|Portishead|Air|Phoenix|Justice|Stromae|Angèle|Orelsan|MC Solaar|IAM|Nina Simone|Miles Davis|John Coltrane|Herbie Hancock|Stevie Wonder|Marvin Gaye|Aretha Franklin|Prince|David Bowie|Kate Bush|Fleetwood Mac|The Cure|Depeche Mode|New Order|Gorillaz|Blur|Oasis|Muse|Coldplay|Arctic Monkeys|The Strokes|Interpol|The National|Arcade Fire|Beck|Fiona Apple|Alicia Keys|Lauryn Hill|Outkast|Kendrick Lamar|Nas|A Tribe Called Quest|The Roots|Beyoncé|Sade|Erykah Badu|Moby|R.E.M.|The Beatles|Pink Floyd|Queen|The Clash|U2|PJ Harvey|Tori Amos|The Doors|Roxy Music""".split("|")
last = 0

def fetch(path, **params):
    global last
    url = "https://musicbrainz.org/ws/2/" + path + "?" + urlencode(dict(params, fmt="json"))
    for attempt in range(5):
        time.sleep(max(0, last + 1.15 - time.monotonic()))
        last = time.monotonic()
        try:
            with urlopen(Request(url, headers={"User-Agent": "MELO-course/1.0 (educational music catalog)"}), timeout=30) as response:
                return json.load(response)
        except (HTTPError, URLError, TimeoutError) as err:
            if attempt == 4 or isinstance(err, HTTPError) and err.code not in (429, 500, 502, 503, 504):
                raise
            delay = getattr(err, "headers", {}).get("Retry-After", "0")
            time.sleep(max(int(delay) if delay.isdigit() else 60, 2 ** attempt))

def snapshots():
    for path in (OUT, OUT.with_name("rap-fr.json")):
        if path.exists():
            yield from json.loads(path.read_text(encoding="utf-8"))

def collect(name, countries=None):
    query = 'artist:"' + name + '"'
    if countries:
        query += ' AND (' + ' OR '.join('country:' + country for country in countries) + ')'
    artists = fetch("artist/", query=query, limit=10)["artists"]
    artist = next((a for a in artists if a["name"].casefold() == name.casefold()
                   and (not countries or a.get("country") in countries)), None)
    if not artist:
        return
    groups = fetch("release-group/", artist=artist["id"], type="album", limit=100)["release-groups"]
    albums = []
    for group in sorted(groups, key=lambda g: g.get("first-release-date") or "9999"):
        if group.get("secondary-types") or group["primary-type"] != "Album":
            continue
        editions = fetch("release/", **{"release-group": group["id"], "status": "official", "inc": "recordings+media+artist-credits", "limit": 4})["releases"]
        for edition in sorted(editions, key=lambda r: r.get("date") or "9999"):
            tracks = [t for medium in edition["media"] for t in medium.get("tracks", [])]
            if not tracks or not all(t.get("length") and t["length"] >= 1000 and len(t["title"]) <= 150 for t in tracks):
                continue
            if len(edition["title"]) > 150 or len(edition["artist-credit"]) != 1 or edition["artist-credit"][0]["artist"]["id"] != artist["id"]:
                continue
            albums.append(dict(id=edition["id"], group=group["id"], title=edition["title"], date=edition.get("date"), cover=bool(edition.get("cover-art-archive", {}).get("front")), tracks=[dict(id=t["id"], title=t["title"], seconds=round(t["length"]/1000)) for t in tracks]))
            break
        if len(albums) >= 3:
            break
    if albums:
        return dict(id=artist["id"], name=artist["name"], country=artist.get("country"), albums=albums)

if __name__ == "__main__":
    data = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else []
    for name in ARTISTS:
        if len(data) >= 50 and sum(len(a["albums"]) for a in data) >= 150 and sum(len(r["tracks"]) for a in data for r in a["albums"]) >= 1500:
            break
        if any(a["name"].casefold() == name.casefold() for a in data):
            continue
        artist = collect(name)
        if artist:
            data.append(artist)
            tmp = OUT.with_suffix(".tmp")
            tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
            tmp.replace(OUT)
            print(len(data), name, flush=True)
