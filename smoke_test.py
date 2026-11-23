"""Check deployable asset references and the manuscript tables without dependencies."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse, unquote
import json

ROOT = Path(__file__).resolve().parent


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths, self.anchors, self.ids = set(), set(), set()
        self.videos = 0
        self.project_embeds, self.youtube_links = [], []
        self.tables = {}
        self.table = self.row = self.cell = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            assert attrs["id"] not in self.ids, f'Duplicate id: {attrs["id"]}'
            self.ids.add(attrs["id"])
        for name in ("href", "src", "poster"):
            value = attrs.get(name, "")
            parsed = urlparse(value)
            if value.startswith("#"):
                self.anchors.add(value[1:])
            elif value and not parsed.scheme and not parsed.netloc:
                self.paths.add(unquote(parsed.path))
        if tag == "img":
            assert attrs.get("alt"), "Missing image description"
        if tag == "video":
            self.videos += 1
            assert attrs.get("poster") and attrs.get("aria-label")
            assert attrs.get("preload") == "none", "Avoid eager video downloads"
        if tag == "iframe" and attrs.get("class") == "project-video":
            assert attrs.get("title") and attrs.get("loading") == "lazy"
            assert "allowfullscreen" in attrs
            self.project_embeds.append(attrs.get("src"))
        if tag == "a" and urlparse(attrs.get("href", "")).netloc == "youtu.be":
            self.youtube_links.append(attrs.get("href"))
        if tag == "table":
            self.table = attrs["id"]
            self.tables[self.table] = []
        if tag == "tr" and self.table:
            self.row = []
        if tag in ("td", "th") and self.row is not None:
            self.cell = ""

    def handle_data(self, data):
        if self.cell is not None:
            self.cell += data

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None:
            self.row.append(self.cell.strip())
            self.cell = None
        if tag == "tr" and self.row is not None:
            self.tables[self.table].append(self.row)
            self.row = None
        if tag == "table":
            self.table = None


html = (ROOT / "index.html").read_text(encoding="utf-8")
page = Page()
page.feed(html)
assert "CHOREO: From Single Skill to Continuous Humanoid Execution" in html
assert not page.anchors - page.ids, f"Missing anchors: {page.anchors - page.ids}"
missing = [path for path in page.paths if not (ROOT / path).is_file()]
assert not missing, f"Missing assets: {missing}"
assert page.videos == 26, f"Unexpected video count: {page.videos}"
assert page.project_embeds == ["https://www.youtube.com/embed/zYZVSaoffI4"]
assert page.youtube_links == ["https://youtu.be/zYZVSaoffI4"]

results = json.loads((ROOT / "static/data/results.json").read_text())
for table_id, source, columns in (
    ("assignment-results", "tracker_assignment", [0, 1, 2, 3, 4, 5, 11]),
    ("composition-results", "motion_composition", [0, 1, 2, 3, 4, 5, 7]),
    ("execution-metrics", "motion_composition", [0, 6, 8, 9, 10, 11]),
    ("reference-results", "reference_transitions", [0, 1, 2, 3, 4]),
):
    expected = [[row[i] for i in columns] for row in results[source]["rows"]]
    assert page.tables[table_id][1:] == expected, f"Data mismatch: {table_id}"

# Confirm every video can start before the full file downloads.
for path in page.paths:
    if not path.endswith(".mp4"):
        continue
    boxes = []
    with (ROOT / path).open("rb") as stream:
        length = (ROOT / path).stat().st_size
        while stream.tell() < length:
            start = stream.tell()
            header = stream.read(8)
            assert len(header) == 8, f"Truncated MP4: {path}"
            size, kind = int.from_bytes(header[:4], "big"), header[4:]
            if size == 1:
                size = int.from_bytes(stream.read(8), "big")
            if size == 0:
                size = length - start
            assert size >= 8 and start + size <= length, f"Invalid MP4: {path}"
            boxes.append(kind)
            stream.seek(start + size)
    assert b"moov" in boxes and b"mdat" in boxes, path
    assert boxes.index(b"moov") < boxes.index(b"mdat"), f"Not fast-start: {path}"

print(f"OK: {len(page.paths)} local assets, {len(page.anchors)} anchors, "
      f"{page.videos} fast-start videos, and 4 source-matched tables")
