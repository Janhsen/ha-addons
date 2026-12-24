#!/usr/bin/env python3
"""Render the app icons and logos from the SVG glyphs in this folder.

Usage: python3 artwork/build.py   (needs rsvg-convert and the font Inter)
Each <app>.svg is a 128x128 icon. It becomes <app>/icon.png (128x128) and,
together with the name, <app>/logo.png (250x100).
"""
import pathlib
import re
import subprocess

HERE = pathlib.Path(__file__).resolve().parent
LOGO_TEXT = {
    # The icons of garmin-relay also belong into the source repository of that app.
    "garmin-relay": ("inReach", "Relay", "#ec6430"),
    "recorder-db-mcp": ("Recorder", "DB MCP", "#2f7df0"),
    "mcp-memory-service": ("Memory", "MCP Service", "#8f64ef"),
    "openwa": ("OpenWA", "Gateway", "#19ab62"),
}


def render(svg: str, target: pathlib.Path, width: int) -> None:
    subprocess.run(
        ["rsvg-convert", "-w", str(width), "-o", str(target)],
        input=svg.encode(), check=True,
    )


for app, (title, subtitle, colour) in LOGO_TEXT.items():
    icon = (HERE / f"{app}.svg").read_text()
    glyph = re.sub(r"^.*?<svg[^>]*>|</svg>\s*$", "", icon, flags=re.S)
    render(icon, HERE.parent / app / "icon.png", 128)
    logo = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 100">
<g transform="translate(6 7) scale(.672)">{glyph}</g>
<g font-family="Inter"><text x="106" y="45" font-size="25" font-weight="700" fill="{colour}">{title}</text>
<text x="106" y="71" font-size="18" fill="#8a8f98">{subtitle}</text></g></svg>"""
    render(logo, HERE.parent / app / "logo.png", 250)
