"""Read-only RSS discovery. Only trusted configuration sets outbound URLs."""
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta
from math import ceil
from email.utils import parsedate_to_datetime
from hashlib import sha256
from pathlib import Path
from urllib.parse import quote, urlsplit
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[2]
MSK = ZoneInfo("Europe/Moscow")
TOPIC = re.compile(r"сленг|молод[её]жн\w* слов|\bмем(?:ы|а|ов|ом|ами|е|у)?\b|зумер|жаргон|брейнрот|слов[оа] года|что знач(ит|ат)|подростк\w* говор", re.I)
QUERIES = {
    "news": 'сленг OR "подростковые выражения" OR "молодёжный сленг"',
    "memes": 'мем OR "брейнрот" OR "слова зумеров"',
    "editors": '(site:n-e-n.ru OR site:mel.fm OR site:gramota.ru OR site:mlg.ru OR site:t-j.ru) (сленг OR мемы OR "слова года")',
}

def feeds(days):
    yield "tj", "https://t-j.ru/feed/"
    for name, query in QUERIES.items():
        yield name, "https://news.google.com/rss/search?q=" + quote(query + f" when:{days}d") + "&hl=ru&gl=RU&ceid=RU:ru"

def download(url):
    with urlopen(Request(url, headers={"User-Agent": "NEN-Slang-Watch/1.0"}), timeout=18) as res:
        data = res.read(4_000_001)
        if len(data) > 4_000_000 or b"<!DOCTYPE" in data.upper():
            raise ValueError("unexpected RSS body")
        return data

def normalize(s):
    return " ".join(re.findall(r"[^\W_]+", s.casefold().replace("ё","е")))

def items(data, start, now, names):
    channel = ET.fromstring(data).find("channel")
    if channel is None:
        raise ValueError("missing RSS channel")
    valid = 0
    for item in channel.findall("item"):
        title = " ".join((item.findtext("title") or "").split())[:400]
        url = (item.findtext("link") or "").strip().split("#")[0]
        try:
            date = parsedate_to_datetime(item.findtext("pubDate") or "")
            link = urlsplit(url)
            if not title or link.scheme != "https" or not link.hostname or link.username or not date.tzinfo:
                continue
        except (ValueError, TypeError, IndexError):
            continue
        valid += 1
        if not start <= date <= now or not TOPIC.search(title):
            continue
        text = " " + normalize(title) + " "
        matched = sorted({slug for name, slug in names if " " + name + " " in text})
        yield dict(title=title, url=url, published=date.astimezone(MSK).isoformat(),
                   publisher=(item.findtext("source") or link.hostname)[:160], possibleMatches=matched)
    if channel.findall("item") and not valid:
        raise ValueError("no valid dated items")

def scan(now, state, catalog, fetch=download):
    names = [(normalize(s), c["slug"]) for c in catalog["concepts"]
             for s in [c["title"], *c.get("aliases", [])] if len(normalize(s)) >= 3]
    previous = state.get("checked", {})
    seen = {url: ts for url,ts in state.get("seen", {}).items()
            if datetime.fromisoformat(ts) >= now - timedelta(days=35)}
    checked = dict(previous)
    new, errors, counts = [], {}, {}
    for key, _ in feeds(7):
        last = datetime.fromisoformat(previous[key]) if key in previous else now
        if key in previous and last.date() == now.date():
            continue
        start = min(now, last) - timedelta(days=7)
        days = max(7, ceil((now - start).total_seconds() / 86400))
        try:
            rows = list(items(fetch(dict(feeds(days))[key]), start, now, names))
        except (OSError, ValueError, ET.ParseError) as err:
            errors[key] = str(err)[:180]
            continue
        counts[key] = len(rows)
        checked[key] = now.isoformat()
        for row in rows:
            # Google News adds " - Publisher" to syndicated headlines.
            suffix = " - " + row["publisher"] if key != "tj" else ""
            headline = normalize(row["title"].removesuffix(suffix))
            fingerprint = "title:" + sha256(headline.encode()).hexdigest()
            if row["url"] not in seen and fingerprint not in seen:
                new.append(dict(feed=key, **row))
            seen[row["url"]] = seen[fingerprint] = now.isoformat()
    report = dict(checkedAt=now.isoformat(), matches=counts, errors=errors,
                  candidates=sorted(new, key=lambda x:x["published"], reverse=True))
    return report, dict(checked=checked, seen=seen)

def save(path, data):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(path)

def main():
    directory = Path(os.environ.get("WATCH_DIR", ROOT/"var"/"watch"))
    directory.mkdir(parents=True, exist_ok=True)
    file = directory/"state.json"
    state = json.loads(file.read_text(encoding="utf-8")) if file.exists() else {}
    now = datetime.now(MSK)
    catalog = json.loads((ROOT/"data"/"catalog.json").read_text(encoding="utf-8"))
    report, state = scan(now, state, catalog)
    save(directory/now.strftime("report-%Y%m%d-%H%M%S.json"), report)
    save(file, state)
    print(f"{now.isoformat()} | New links: {len(report['candidates'])} | Feeds: {report['matches']} | Errors: {report['errors']}")
    return 1 if report["errors"] else 0

if __name__ == "__main__":
    sys.exit(main())
