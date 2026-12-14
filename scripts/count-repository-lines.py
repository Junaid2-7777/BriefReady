import argparse
import io
import json
import subprocess
import tarfile
from pathlib import PurePosixPath


SOURCE_EXTENSIONS = sorted({
    ".cjs", ".css", ".go", ".html", ".js", ".jsx", ".mjs", ".ps1", ".py",
    ".rs", ".scss", ".sh", ".sql", ".svelte", ".ts", ".tsx", ".vue",
})


def count_lines(revision):
    archive = subprocess.check_output(["git", "archive", "--format=tar", revision])
    text_lines = source_lines = text_files = source_files = 0
    with tarfile.open(fileobj=io.BytesIO(archive), mode="r:") as snapshot:
        for member in snapshot:
            if not member.isfile():
                continue
            raw = snapshot.extractfile(member).read()
            if b"\0" in raw:
                continue
            try:
                text = raw.decode("utf-8-sig")
            except UnicodeDecodeError:
                continue
            lines = text.count("\n") + int(bool(text) and not text.endswith("\n"))
            text_lines += lines
            text_files += 1
            if PurePosixPath(member.name).suffix.lower() in SOURCE_EXTENSIONS:
                source_lines += lines
                source_files += 1
    return {
        "revision": revision,
        "trackedTextLines": text_lines,
        "trackedTextFiles": text_files,
        "sourceAndScriptLines": source_lines,
        "sourceAndScriptFiles": source_files,
        "sourceExtensions": SOURCE_EXTENSIONS,
        "method": "Physical lines in regular UTF-8 text files from git archive. Counts blank lines, comments and the last line without a newline. The source and script count uses the listed extensions.",
        "reproduce": f"python scripts/count-repository-lines.py {revision}",
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Count tracked text and source lines at a Git revision.")
    parser.add_argument("revision", nargs="?", default="HEAD")
    args = parser.parse_args()
    revision = subprocess.check_output(
        ["git", "rev-parse", "--verify", "--end-of-options", f"{args.revision}^{{commit}}"],
        text=True,
    ).strip()
    print(json.dumps(count_lines(revision), indent=2))
