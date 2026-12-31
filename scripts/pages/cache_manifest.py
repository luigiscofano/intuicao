"""Gera a lista offline exatamente com o filtro do pacote público."""

from hashlib import sha256
from argparse import ArgumentParser
import json
from package import SOURCE, is_public


def generate():
    files = sorted(
        p.relative_to(SOURCE).as_posix()
        for p in SOURCE.rglob("*")
        if p.is_file()
        and is_public(p.relative_to(SOURCE))
        and p.name not in ("app-cache-list.js", "sw.js")
    )
    digest = sha256((SOURCE / "sw.js").read_bytes())
    for name in files:
        digest.update(name.encode())
        digest.update((SOURCE / name).read_bytes())
    return (
        "self.APP_CACHE_VERSION="
        + json.dumps(digest.hexdigest()[:16])
        + ";\n"
        + "self.APP_FILES="
        + json.dumps(files, ensure_ascii=False)
        + ";\n"
    )


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    target = SOURCE / "app-cache-list.js"
    generated = generate()
    if args.check:
        if not target.is_file() or target.read_text() != generated:
            raise SystemExit(
                "Inventário offline desatualizado. Execute python3 scripts/pages/cache_manifest.py"
            )
    else:
        target.write_text(generated)
    print("Inventário offline verificado.")
