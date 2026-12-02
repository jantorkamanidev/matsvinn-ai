from base64 import b64encode
import json
from pathlib import Path
import re
import sys


ROOT = Path(__file__).resolve().parents[1]
PACKAGES = ROOT / "node_modules" / "@tensorflow"
TFJS = PACKAGES / "tfjs" / "dist"
WASM = PACKAGES / "tfjs-backend-wasm" / "dist"


def b64(data):
    return b64encode(data).decode("ascii")


def read_model(folder):
    topology = json.loads((folder / "model.json").read_text(encoding="utf-8"))
    metadata = json.loads((folder / "metadata.json").read_text(encoding="utf-8"))
    groups = topology["weightsManifest"]
    weights = b"".join((folder / file).read_bytes() for group in groups for file in group["paths"])
    return {
        "labels": metadata["labels"],
        "topology": topology["modelTopology"],
        "specs": [spec for group in groups for spec in group["weights"]],
        "weights": b64(weights),
    }


def wrap_script(path):
    source = path.read_text(encoding="utf-8")
    source = re.sub(r"(?m)^\s*//# sourceMappingURL=.*$", "", source)
    return "<script>\n" + re.sub(r"</script", r"<\\/script", source, flags=re.IGNORECASE) + "\n</script>"


def build(output):
    examples = ROOT / "examples"
    records = json.loads((examples / "testfall.json").read_text(encoding="utf-8"))
    data = {
        "cases": [
            {
                "case": example["case"],
                "label": example["label"],
                "grams": example["gramsLeft"],
                "description": example["description"],
                "image": "data:image/jpeg;base64," + b64((examples / example["file"]).read_bytes()),
            }
            for example in records
        ],
        "models": [read_model(ROOT / "models" / name) for name in ("b", "c")],
        "wasm": {file.name: b64(file.read_bytes()) for file in sorted(WASM.glob("*.wasm"))},
    }
    if not data["wasm"]:
        raise FileNotFoundError("TensorFlow.js saknas. Kör npm ci före bygget.")
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    src = ROOT / "src"
    license_text = (ROOT / "LICENSE").read_text(encoding="utf-8")
    embed = [
        "<!-- Apache License 2.0\n" + license_text + "\n-->",
        '<script id="demo-data" type="application/json">' + payload + "</script>",
        wrap_script(TFJS / "tf.min.js"),
        wrap_script(WASM / "tf-backend-wasm.js"),
        wrap_script(src / "test.js"),
    ]
    html = (src / "test.html").read_text(encoding="utf-8")
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(html.replace("<!-- EMBEDDED_DEMO -->", "\n".join(embed)), encoding="utf-8")
    print(f"{output}: {output.stat().st_size:,} byte")


if __name__ == "__main__":
    build(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist" / "index.html")
