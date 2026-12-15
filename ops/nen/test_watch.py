import unittest
from datetime import datetime, timedelta
from watch import MSK, scan

NOW = datetime(2026, 12, 15, 9, tzinfo=MSK)
CAT = {"concepts": [{"title":"Газ", "slug":"gaz"}]}
def feed(url):
    tj = url.startswith("https://t-j.ru/")
    title = "Что значит газ" + ("" if tj else " - Т—Ж")
    return f"""<rss><channel><item><title>{title}</title><source>Т—Ж</source>
    <link>https://example.org/{int(tj)}</link><pubDate>Mon, 14 Dec 2026 10:00:00 GMT</pubDate>
    </item></channel></rss>""".encode()

class WatchTests(unittest.TestCase):
    def test_duplicates(self):
        report, state = scan(NOW, {}, CAT, feed)
        self.assertEqual(NOW.utcoffset().total_seconds(), 10800)
        self.assertEqual(len(report["candidates"]), 1)
        self.assertEqual(report["candidates"][0]["possibleMatches"], ["gaz"])
        self.assertFalse(scan(NOW, state, CAT, lambda url: self.fail("duplicate scan"))[0]["candidates"])
        self.assertFalse(scan(NOW + timedelta(days=1), state, CAT, feed)[0]["candidates"])

    def test_broken_feed_keeps_cursor(self):
        def partial(url):
            return b"<html/>" if url.startswith("https://t-j.ru/") else feed(url)
        report, state = scan(NOW, {}, CAT, partial)
        self.assertEqual(set(report["errors"]), {"tj"})
        self.assertNotIn("tj", state["checked"])
        self.assertEqual(len(report["candidates"]), 1)

    def test_future_old_and_insecure_links(self):
        for old, new in [(b"14 Dec", b"16 Dec"), (b"14 Dec", b"01 Dec"), (b"https:", b"http:")]:
            report, _ = scan(NOW, {}, CAT, lambda url: feed(url).replace(old, new))
            self.assertFalse(report["candidates"])
