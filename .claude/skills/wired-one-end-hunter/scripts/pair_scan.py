r"""Find channels wired on one end: keys that are produced but never consumed outside tests, or consumed but never produced.

usage:
  uv run --no-project python -I -X utf8 pair_scan.py --root <repo> --preset godot-signals [--src "**/*.gd" --src "**/*.tscn"] [--tests tests/]
  uv run --no-project python -I -X utf8 pair_scan.py --root <repo> --produce 'emit\(\s*["\x27]([\w:.-]+)' --consume '\.on\(\s*["\x27]([\w:.-]+)' --src "src/**/*.ts" --tests "**/*.test.ts"
  [--declare REGEX] [--allow allowlist.txt] [--json] [--skip-dir NAME] [--include-dir NAME]

Each REGEX's first non-empty capture group is the channel key. Several --produce/--consume/--declare may be given.
Globs: "**/" means any number of folders (also none), "*" stays inside one folder; a glob with a "/" must match the whole
relative path, a glob without one matches the file name anywhere; "\" counts as "/". --tests: a value without glob
characters is a folder name matched at any depth ("tests" and "tests/" both mean pkg/tests/x.ts too) or one exact file path.
--skip-dir adds a folder name to the skipped ones (SKIP_DIRS below); --include-dir scans one of them after all (addons: Godot plugins).
Binary files (images, audio, archives, fonts) are never read.
A hit inside a --tests path counts separately: a key whose only consumer (or producer) is a test is reported as
TEST-ONLY, because a test that joins the group or connects the signal itself proves nothing about real play.
Output is a HEURISTIC list: data-driven dispatch (keys built at runtime, reflection, config files) produces
false positives, and every row must be confirmed by reading the code before anything is wired or deleted.
A match whose line starts with a comment marker (// or #, by file extension) is skipped. Commented-out code after live
code on one line and inside block comments still counts, so a row can be missing (false negative).
CONSUMED-NOT-DECLARED (with --declare): consumed, but no scanned file declares the name (an engine or library signal).
Allowlist: one key per line (# comments) = known one-ended today; listed keys are reported as ALLOWED.
Exit code: 0 (it is a finder, not a gate); with --gate, exit 1 when any non-allowlisted row exists; 2 with one line on
stderr when --root is not a folder, no file matches --src (a scan of nothing), or the --allow file does not exist.
"""
import argparse
import bisect
import functools
import json
import os
import re
import sys

# a whole quoted name: cutting it at "/" or "-" would pair unrelated channels
KEY = r"[\"'`]([^\"'`\n]+)[\"'`]"
TYPE_ARGUMENTS = r"\s*(?:<[^()\n]*>)?\(\s*"  # emit<Payload>(
LINE_COMMENTS = {".gd": "#", ".py": "#", ".js": "//", ".jsx": "//", ".ts": "//", ".tsx": "//", ".mjs": "//", ".cjs": "//",
                 ".mts": "//", ".cts": "//"}
PRESETS = {
    "godot-signals": {
        "src": ["**/*.gd", "**/*.tscn"],
        "declare": [r"^\s*signal\s+(\w+)"],
        "produce": [r"\b(\w+)\.emit\(", r"emit_signal\(\s*[\"'&]+(\w+)"],
        "consume": [r"\b(\w+)\.connect\(", r"\bconnect\(\s*[\"'&]+(\w+)",
                    r"\bawait\s+(?:\w+(?:\([^()\n]*\))?\.)*(\w+)(?![\w.(])", r"\[connection signal=\"(\w+)\""],
    },
    "godot-groups": {
        "src": ["**/*.gd", "**/*.tscn"],
        "produce": [r"add_to_group\(\s*&?" + KEY, r"groups=\[([^\]]+)\]"],
        "consume": [r"(?:get_nodes_in_group|get_first_node_in_group|is_in_group|call_group|has_group)\(\s*&?" + KEY],
    },
    "js-events": {
        "src": ["**/*." + extension for extension in ("ts", "tsx", "js", "jsx", "mjs", "cjs", "mts", "cts")],
        "produce": [r"\.emit" + TYPE_ARGUMENTS + KEY, r"dispatchEvent\(\s*new\s+\w*Event" + TYPE_ARGUMENTS + KEY],
        "consume": [r"\.(?:on|once|addListener)" + TYPE_ARGUMENTS + KEY, r"addEventListener" + TYPE_ARGUMENTS + KEY],
    },
}
SKIP_DIRS = {".git", "node_modules", ".godot", ".next", "out", "dist", "build", ".claude", "addons"}
BINARY_EXTENSIONS = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".bmp", ".svg", ".wav", ".ogg", ".mp3", ".mp4",
                     ".webm", ".zip", ".7z", ".gz", ".tar", ".pck", ".dll", ".exe", ".so", ".woff", ".woff2", ".ttf", ".otf",
                     ".pdf", ".import", ".res", ".glb", ".fbx"}
GLOB_CHARS = "*?["


@functools.lru_cache(maxsize=None)
def glob_regex(glob):
    """'**/' = any folders (or none), '**' = anything, '*' and '?' stay inside one folder, '[abc]' / '[!abc]' = one of a class."""
    out, i = "", 0
    while i < len(glob):
        if glob.startswith("**/", i):
            out += "(?:.*/)?"
            i += 3
        elif glob.startswith("**", i):
            out += ".*"
            i += 2
        elif glob[i] == "*":
            out += "[^/]*"
            i += 1
        elif glob[i] == "?":
            out += "[^/]"
            i += 1
        elif glob[i] == "[" and glob.find("]", i + 2) != -1:
            close = glob.find("]", i + 2)
            members = glob[i + 1:close]
            negate = members.startswith("!")
            out += "[" + ("^" if negate else "") + members[1 if negate else 0:].replace("\\", "\\\\") + "]"
            i = close + 1
        else:
            out += re.escape(glob[i])
            i += 1
    # Windows file names compare without regard to case
    return re.compile(out + r"\Z", re.IGNORECASE if os.name == "nt" else 0)


def glob_match(rel, glob):
    # a glob with a folder part must match the whole relative path; a bare name pattern matches the file name anywhere
    target = rel if "/" in glob else rel.rsplit("/", 1)[-1]
    return glob_regex(glob).match(target) is not None


def fold_name(name):
    """Folder names compare without regard to case on Windows, as its file system does."""
    return name.lower() if os.name == "nt" else name


def walk(root, globs, skip_dirs):
    matchers = [(("/" in g), glob_regex(g)) for g in globs]
    for d, dirs, files in os.walk(root):
        dirs[:] = sorted(x for x in dirs if fold_name(x) not in skip_dirs)
        for f in sorted(files):
            if os.path.splitext(f)[1].lower() in BINARY_EXTENSIONS:
                continue
            rel = os.path.relpath(os.path.join(d, f), root).replace("\\", "/")
            if any(rx.match(rel if has_folder else f) for has_folder, rx in matchers):
                yield rel


def keys_of(match):
    for g in match.groups():
        if g:
            # groups=["a", "b"] in .tscn yields several keys
            if match.group(0).startswith("groups=["):
                return re.findall(r'"([^"\n]+)"', g)
            return [] if "${" in g else [g]  # a template string is a key built at runtime
    return []


def stop(message):
    print(f"pair_scan.py: {message}", file=sys.stderr)
    sys.exit(2)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--root", required=True)
    ap.add_argument("--preset", choices=sorted(PRESETS))
    ap.add_argument("--src", action="append", default=[])
    ap.add_argument("--tests", action="append", default=[], help="glob, folder name (any depth) or file path of test files")
    ap.add_argument("--skip-dir", action="append", default=[], help="folder name to skip as well")
    ap.add_argument("--include-dir", action="append", default=[], help="folder name to scan although it is skipped by default")
    ap.add_argument("--produce", action="append", default=[])
    ap.add_argument("--consume", action="append", default=[])
    ap.add_argument("--declare", action="append", default=[])
    ap.add_argument("--allow")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--gate", action="store_true")
    a = ap.parse_args()

    skip_dirs = {fold_name(x) for x in SKIP_DIRS | set(a.skip_dir)} - {fold_name(x) for x in a.include_dir}
    p = PRESETS.get(a.preset, {})
    src = [g.replace("\\", "/") for g in a.src] or p.get("src", ["**/*"])
    pats = {}
    for k in ("declare", "produce", "consume"):
        pats[k] = []
        for x in getattr(a, k) or p.get(k, []):
            try:
                pats[k].append(re.compile(x, re.M))
            except re.error as error:
                stop(f"bad --{k} regex {x!r}: {error}")
    if not pats["produce"] or not pats["consume"]:
        sys.exit("need --preset or both --produce and --consume")
    tests = [t.replace("\\", "/") for t in a.tests] or ["tests", "test", "**/*.test.*", "**/*.spec.*", "**/__tests__/**"]

    def is_test(rel):
        for t in tests:
            if any(c in t for c in GLOB_CHARS):
                if glob_match(rel, t):
                    return True
                continue
            folder = fold_name(t.strip("/"))
            if fold_name(rel) == folder or ("/" + folder + "/") in ("/" + fold_name(rel)):
                return True
        return False

    # A scan of nothing must never read as a clean one.
    if not os.path.isdir(a.root):
        stop(f"--root {a.root} is not a folder")
    if a.allow is not None and not os.path.isfile(a.allow):
        stop(f"--allow {a.allow} is not a file")

    scanned = 0
    hits = {}  # key -> role -> {"real": [...], "test": [...]}
    for rel in walk(a.root, src, skip_dirs):
        try:
            text = open(os.path.join(a.root, rel), encoding="utf-8", errors="replace").read()
        except OSError:
            continue
        scanned += 1
        side = "test" if is_test(rel) else "real"
        line_starts = [0] + [m.end() for m in re.finditer("\n", text)]  # one pass per file; bisect gives each match's line
        for role, rx_list in pats.items():
            for rx in rx_list:
                for m in rx.finditer(text):
                    # a pattern may begin with blank lines: the line of its first visible character counts
                    start = m.start() + len(m.group()) - len(m.group().lstrip())
                    line = bisect.bisect_right(line_starts, start)
                    comment = LINE_COMMENTS.get(os.path.splitext(rel)[1].lower())
                    if comment and text[line_starts[line - 1]:].lstrip(" \t").startswith(comment):
                        continue
                    for key in keys_of(m):
                        hits.setdefault(key, {}).setdefault(role, {"real": [], "test": []})[side].append(f"{rel}:{line}")

    if not scanned:
        stop(f"no file under {a.root} matches {', '.join(src)} (skipped folders: {', '.join(sorted(skip_dirs))})")

    allow = set()
    if a.allow:
        allow = {l.split("#")[0].strip() for l in open(a.allow, encoding="utf-8") if l.split("#")[0].strip()}

    rows = []
    for key in sorted(hits):
        h = hits[key]
        get = lambda role, side: h.get(role, {}).get(side, [])
        pr, pt = get("produce", "real"), get("produce", "test")
        cr, ct = get("consume", "real"), get("consume", "test")
        dr = get("declare", "real")
        if pats["declare"] and dr and not pr and not pt and not cr:
            kind = "DECLARED-ONLY"
        elif pr and not cr:
            kind = "TEST-ONLY-CONSUMER" if ct else "PRODUCED-NOT-CONSUMED"
        elif cr and not pr and pats["declare"] and not dr and not h.get("declare", {}).get("test"):
            kind = "CONSUMED-NOT-DECLARED"
        elif cr and not pr:
            kind = "TEST-ONLY-PRODUCER" if pt else "CONSUMED-NOT-PRODUCED"
        elif not pr and not cr and (pt or ct):
            kind = "TEST-ONLY"
        else:
            continue
        rows.append({"key": key, "kind": "ALLOWED" if key in allow else kind,
                     "where": (pr or cr or dr or pt or ct)[:3]})

    if a.json:
        print(json.dumps(rows, indent=1))
    else:
        for r in rows:
            print(f"{r['kind']:<24} {r['key']:<36} {', '.join(r['where'])}")
        counts = {}
        for r in rows:
            counts[r["kind"]] = counts.get(r["kind"], 0) + 1
        found = ", ".join(f"{k} {v}" for k, v in sorted(counts.items())) or "nothing one-ended found"
        print(f"summary: {found} ({scanned} file{'' if scanned == 1 else 's'} scanned)")
    if a.gate and any(r["kind"] != "ALLOWED" for r in rows):
        sys.exit(1)


if __name__ == "__main__":
    main()
