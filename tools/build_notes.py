"""A fejezeteket egy fájlba fűzi a PDF-hez. Használat: python3 tools/build_notes.py <ki.md>
A fejezetek közti hivatkozásból belső ugrás lesz, a mintákra és a szerverre mutató a repóra visz,
annak a kiadásnak a címkéjére, amelyik a CHANGELOG.md-ben a legfelső."""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILES = sorted(ROOT.glob("[0-9][0-9]-*.md"))
REPO = "https://github.com/JuhaszZoltan/AngularBasics2027"
VERSION = re.search(r"(?m)^## \[(\d+\.\d+\.\d+)\]", (ROOT / "CHANGELOG.md").read_text(encoding="utf-8"))[1]
NUMBER = {path.name: int(path.name[:2]) for path in FILES}


def outside_code(text, change):
    """A változtatást csak a kódblokkokon kívülre alkalmazza."""
    pieces = re.split(r"(?ms)^(```.*?^```$)", text)
    return "".join(p if p.startswith("```") else change(p) for p in pieces)


def slug(title):
    """A címsor horgonya, ahogy a GitHub képzi."""
    return re.sub(r"[^\w\- ]", "", title.replace("`", "").lower()).replace(" ", "-")


def link(match, number):
    target = match[1]
    if re.match(r"https?:|img/", target):
        return match[0]
    if target.startswith("#"):
        return f"](#ch-{number}-{target[1:]})"
    if target in NUMBER:
        return f"](#ch-{NUMBER[target]})"
    path = ROOT / target.split("#")[0]
    if not path.exists():
        sys.exit(f"Nincs ilyen fájl ({number}. fejezet): {target}")
    return f"]({REPO}/{'tree' if path.is_dir() else 'blob'}/v{VERSION}/{target})"


chapters, rows = [], []
for path in FILES:
    text = path.read_text(encoding="utf-8").strip()
    number, title = re.match(r"# (\d+)\. (.*)", text).groups()
    # a képernyőképek vékony keretet kapnak
    text = re.sub(r"(?m)^(!\[.*\]\(img/\S+\.png\))$", r"\1{.shot}", text)

    def change(part):
        part = re.sub(r"(?m)^(#{2,3}) (.+)$", lambda m: f"{m[1]} {m[2]} {{#ch-{number}-{slug(m[2])}}}", part)
        return re.sub(r"\]\(([^)\s]+)\)", lambda m: link(m, number), part)

    text = outside_code(text, change)
    text = re.sub(r"\A(# .*)", rf"\1 {{#ch-{number}}}", text)
    chapters.append(text)
    rows.append(f"| {number}. | [{title}](#ch-{number}) |")

intro = (ROOT / "tools/intro.md").read_text(encoding="utf-8")
intro = re.sub(r"\]\(([^)\s]+)\)", lambda m: link(m, 0), intro)
intro = intro.replace("{{chapters}}", "| | Fejezet |\n|---|---|\n" + "\n".join(rows))
Path(sys.argv[1]).write_text(intro.strip() + "\n\n" + "\n\n".join(chapters) + "\n", encoding="utf-8")
