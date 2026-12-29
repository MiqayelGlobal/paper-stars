"""Check published destination tags and operation branches without installing or executing SDK code.

Run from Anoma with Python 3.10+. Choose a local npm tarball or --published.
No payment requests, addresses or private user inputs are used.
"""
from __future__ import annotations
from argparse import ArgumentParser
from pathlib import Path
from urllib.request import urlopen
from base64 import b64encode
from hashlib import sha256, sha512
from io import BytesIO
import json, re, subprocess, tarfile

NAME = "@anomaorg/anoma-app-sdk"
VERSION = "2.0.1"
REGISTRY = "https://registry.npmjs.org/" + NAME + "/-/anoma-app-sdk-" + VERSION + ".tgz"
INTEGRITY = "+X9Uk198P0k6TPP/0YeyGJHCBbu9B7BAwn6Q8xTRnCbq+8bgtGyrgdexV1TULDiJjdnls/HieHQcdsyk1NCW/w=="
DECLARATIONS = "ad83f7669ef6f89669754e6324b27ee29d876b201431e35ffab2052cf31ef1e4"
IMPLEMENTATION = "8a769f208b2479e1da5ce43f8bc1fafcd137dfb739e2dd83626e7adf07e849e7"
ROOT = Path(__file__).resolve().parent

def check_archive(blob):
    if b64encode(sha512(blob).digest()).decode() != INTEGRITY:
        raise ValueError("SDK archive does not match the pinned npm integrity record")

def check_implementation(raw):
    if sha256(raw).hexdigest() != IMPLEMENTATION:
        raise ValueError("Changed SDK implementation")

def receiver_method(source):
    # Match one method of the exact pinned bundle. Other methods also inspect receiver.type.
    blocks = re.findall(r"^\tgetCreateIntents\(receivers\) \{\n(.*?)^\t\}$", source, re.M | re.S)
    if len(blocks) != 1:
        raise ValueError("Expected a unique receiver method")
    return blocks[0]

def operations(body, routes):
    # Fail closed if the published bundler layout changes. This is not a general JS parser.
    if 'return receivers.map((receiver) => {' not in body or not body.rstrip().endswith(
            'throw new Error("Unknown receiver type");\n\t\t});'):
        raise ValueError("Missing receiver dispatch or its unknown-type guard")
    fields = {"AnomaAddress": ("receiverPublicKeys", "userPublicKeys"),
              "EvmAddress": ("receiverAddress", "address")}
    branches = re.findall(r'if \(receiver\.type === "(\w+)"\) return \{\s*'
                          r'resource: this\.transferBuilder\.client\.create(\w+)Resource\(\{'
                          r'([^{}]*)\}\),\s*receiver\s*\};', body)
    if (body.count("receiver.type") != 2 or len(branches) != 2 or
            {tag for tag, _, _ in branches} != fields.keys() or routes.keys() != fields.keys()):
        raise ValueError("Expected exactly two distinct receiver branches")
    result = {}
    for tag, operation, arguments in branches:
        bindings = re.findall(r'(\w+): receiver\.(\w+)\b', arguments)
        if bindings != [fields[tag]]:
            raise ValueError("Unexpected receiver field binding")
        if operation != routes[tag]["operation"]:
            raise ValueError("The lesson operation differs from the SDK implementation")
        result[tag] = operation
    return result

def negative_checks(blob, raw, body, routes):
    # Only local mutations after the real package has passed. No SDK code runs.
    def reject(label, fn, *args):
        try:
            fn(*args)
        except ValueError:
            return
        raise ValueError(f"Negative check accepted {label}")

    reject("altered archive", check_archive, blob + b"x")
    reject("altered implementation", check_implementation, raw + b"x")
    wrong = {tag: dict(row) for tag, row in routes.items()}
    a, b = wrong["AnomaAddress"], wrong["EvmAddress"]
    a["operation"], b["operation"] = b["operation"], a["operation"]
    reject("swapped lesson operations", operations, body, wrong)
    examples = [
        ("wrong SDK operation", "createBurnResource", "createTransferResource"),
        ("wrong receiver field", "receiver.userPublicKeys", "receiver.address"),
        ("duplicated tag", '"EvmAddress"', '"AnomaAddress"'),
        ("missing guard", 'throw new Error("Unknown receiver type");', ""),
    ]
    for label, old, new in examples:
        if body.count(old) != 1:
            raise ValueError(f"Review negative example for {label}")
        reject(label, operations, body.replace(old, new), routes)
    return 3 + len(examples)

def display_module(source):
    # These two reviewed, standalone display functions have no runtime dependencies.
    exports = set(source.split("export {", 1)[1].split("}", 1)[0].strip().split(", "))
    blocks = []
    for name in ("roundDecimalString", "formatTokenAmount"):
        found = re.findall(r"^const " + name + r" = .*?^};$", source, re.M | re.S)
        if len(found) != 1 or name not in exports:
            raise ValueError("Missing a unique exported display helper")
        blocks.append(found[0])
    return ("// @anomaorg/anoma-app-sdk 2.0.1, dist/index.js. Apache-2.0. See LICENSE-APACHE.\n"
            "// Paper Stars extracted two unchanged functions and added this local wrapper.\n"
            "'use strict'\n;(function(){\n" + "\n".join(blocks) + "\n"
            "const display = Object.freeze({roundDecimalString, formatTokenAmount})\n"
            "if (typeof module !== 'undefined') module.exports = display\n"
            "else window.paperDisplay = display\n})()\n")


def check_display(source, license_text, local, license_copy):
    if local != display_module(source):
        raise ValueError("SDK display file differs from the reviewed extraction")
    if license_copy != license_text:
        raise ValueError("Missing or changed SDK license")


def verify_display(source, license_text):
    local = (ROOT / "sdk-display.js").read_text(encoding="utf8")
    copy = (ROOT / "LICENSE-APACHE").read_text(encoding="utf8")
    check_display(source, license_text, local, copy)
    mutations = [
        (source, license_text, local.replace(">= 6", ">= 5"), copy),
        (source, license_text, local.replace(">= 5", "> 5"), copy),
        (source, license_text, local + "extra", copy),
        (source, license_text, local, copy + "extra"),
    ]
    for args in mutations:
        try:
            check_display(*args)
        except ValueError:
            continue
        raise ValueError("Display verifier accepted a changed file")
    print("PASS both exported display functions, wrapper and Apache license,", len(mutations), "negative checks")


def verify_rehearsal(source):
    """Verify the one reviewed SDK method and the inert classroom wrapper."""
    marker = r"^\tgetCreateIntents\(receivers\) \{\n.*?^\t\}$"
    target = re.findall(marker, source, re.M | re.S)
    if len(target) != 1:
        raise ValueError("Receiver method in SDK changed")
    expected = "ab8f9c2c0a29875495a38777ed07f99e1a58340bd3b486a0080f40e4f355c487"
    def check(local):
        if re.findall(marker, local, re.M | re.S) != target:
            raise ValueError("Receiver method differs from published code")
        wrapper = local.replace(target[0], "__METHOD__")
        if sha256(wrapper.encode()).hexdigest() != expected:
            raise ValueError("Recheck the receiver teaching wrapper")

    local = (ROOT / "rehearsal.js").read_text(encoding="utf8")
    check(local)
    changes = [
        ("receiver.type ===", "receiver.type !=="),
        ("!receiver.token", "false"),
        ("return 'Burn'", "return 'Transfer'"),
    ]
    for left, right in changes:
        try:
            check(local.replace(left, right, 1))
        except ValueError:
            continue
        raise ValueError("Receiver source change accepted")
    print("Route rehearsal verified against SDK, 3 additional changes rejected")


def verify(blob):
    check_archive(blob)
    with tarfile.open(fileobj=BytesIO(blob),mode="r:gz") as package:
        license_text = package.extractfile("package/LICENSE").read().decode().replace("\r\n", "\n")
        manifest = json.loads(package.extractfile("package/package.json").read())
        raw = package.extractfile("package/dist/index.d.ts").read()
        implementation = package.extractfile("package/dist/index.js").read()
    if (manifest["name"],manifest["version"],manifest["exports"]["."]["import"]) != (NAME,VERSION,"./dist/index.js"):
        raise ValueError("Unexpected SDK metadata")
    if sha256(raw).hexdigest() != DECLARATIONS:
        raise ValueError("Changed declarations")
    check_implementation(implementation)
    verify_display(implementation.decode(), license_text)
    verify_rehearsal(implementation.decode())
    types = raw.decode()
    receiver = types.split("type Receiver = ",1)[1].split("type ConsumeIntent =",1)[0]
    tags = re.findall(r'type: "([^"]+)";',receiver)
    routes = json.loads(subprocess.check_output(["node","-p","JSON.stringify(require('./case.js').routes)"],cwd=ROOT))
    if sorted(tags) != sorted(routes) or len(tags) != 2:
        raise ValueError("The lesson differs from the SDK Receiver discriminator")
    if "addReceiver(receiver: Receiver): this;" not in types or "multiple receivers and mixed address types." not in types:
        raise ValueError("Review the mixed-receiver assumption")
    if not re.search(r"(?m)^export \{[^\n]*\bReceiver\b",types):
        raise ValueError("Missing Receiver export")
    body = receiver_method(implementation.decode("utf8"))
    mapping = operations(body, routes)
    count = negative_checks(blob, implementation, body, routes)
    print("PASS", NAME, VERSION, ", ".join(tags), "and mixed receiver declaration")
    print("PASS getCreateIntents", ", ".join(f"{tag} -> {mapping[tag]}" for tag in tags))
    print("PASS", count, "negative checks, dist/index.js SHA-256", IMPLEMENTATION)
    print("Static verification only. The page runs two display helpers and an isolated receiver method with inert dependencies. No payment or privacy proof.")

if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--published",action="store_true",help="Read the pinned package from the public npm registry")
    source.add_argument("--archive",type=Path,help="Use a local copy of the pinned tarball")
    args = parser.parse_args()
    if args.published:
        with urlopen(REGISTRY,timeout=18) as response:
            if response.url != REGISTRY:
                raise ValueError("Unexpected redirect")
            archive = response.read(1_000_000)
    else:
        archive = args.archive.read_bytes()
    verify(archive)
