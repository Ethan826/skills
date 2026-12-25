import hashlib
import json
import pathlib
import sys

bundle = pathlib.Path(sys.argv[1])
actual = [
    {"file": file.name, "sha256": hashlib.sha256(file.read_bytes()).hexdigest()}
    for file in sorted(bundle.iterdir())
]
if actual != json.loads(pathlib.Path(sys.argv[2]).read_text()):
    sys.exit("consumer-lock-mismatch")
