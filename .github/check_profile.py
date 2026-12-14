"""Check the profile locally without sending requests to contact providers."""
from pathlib import Path
import re

text = Path("README.md").read_text(encoding="utf-8")
if not text.startswith("# Nicolas Braine\n"):
    raise SystemExit("Check the name in the introduction")
for label, destination in {
    "Email": "mailto:brainenicolas@gmail.com",
    "LinkedIn": "https://www.linkedin.com/in/nicolas-braine-1a683021b/",
}.items():
    links = re.findall(r"\[" + label + r"\]\(([^)]+)\)", text)
    if links != [destination]:
        raise SystemExit(f"Review the {label} link")
