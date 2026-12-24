#!/usr/bin/env python3
"""Check that icons and documentation of every app are complete (standard library only)."""
import pathlib
import re
import struct
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
errors = []
root_readme = (ROOT / "README.md").read_text()

for config in sorted(ROOT.glob("*/config.yaml")):
    app = config.parent
    for name in ("icon.png", "logo.png", "README.md", "DOCS.md", "CHANGELOG.md"):
        if not (app / name).is_file():
            errors.append(f"{app.name}/{name} is missing")
    icon = app / "icon.png"
    if icon.is_file() and struct.unpack(">II", icon.read_bytes()[16:24]) != (128, 128):
        errors.append(f"{app.name}/icon.png is not 128x128")
    if f"{app.name}/icon.png" not in root_readme:
        errors.append(f"README.md does not list {app.name}")
    text = config.read_text()
    schema = re.search(r"^schema:\n((?:[ #].*\n?|\n)+)", text, re.M)
    docs = (app / "DOCS.md").read_text() if (app / "DOCS.md").is_file() else ""
    for option in re.findall(r"^  (\w+):", schema.group(1) if schema else "", re.M):
        if f"`{option}`" not in docs:
            errors.append(f"{app.name}/DOCS.md does not describe the option {option}")
    version = re.search(r'^version: "?([^"\n]+)', text, re.M).group(1)
    changelog = (app / "CHANGELOG.md").read_text() if (app / "CHANGELOG.md").is_file() else ""
    if f"## {version}\n" not in changelog:
        errors.append(f"{app.name}/CHANGELOG.md has no section for {version}")

print("\n".join(errors) or "Icons and documentation are complete.")
sys.exit(bool(errors))
