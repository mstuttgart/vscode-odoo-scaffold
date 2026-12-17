"""Validate release metadata and the VSIX using the Ubuntu runner's standard library."""

import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
from zipfile import ZipFile

NAME = "odoo-scaffold"
PUBLISHER = "mstuttgart"
VERSION = r"(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*)){2}"


def validate(manifest, tag, publish, commit):
    if manifest["name"] != NAME or manifest["publisher"] != PUBLISHER:
        raise ValueError("Unexpected extension identifier")
    version = manifest["version"]
    if not re.fullmatch(VERSION, version):
        raise ValueError("Expected MAJOR.MINOR.PATCH")
    if not tag:
        if publish:
            raise ValueError("Publishing requires a tag")
        return version
    if not re.fullmatch("v" + VERSION, tag):
        raise ValueError("Expected tag vMAJOR.MINOR.PATCH")
    if tag != f"v{version}":
        raise ValueError("Tag does not match package.json")
    target = subprocess.check_output(
        ["git", "rev-parse", "--verify", f"refs/tags/{tag}^{{commit}}"], text=True
    ).strip()
    if target != commit:
        raise ValueError("Tag does not point to the dispatched main commit")
    return version


def check_file(directory, version, expected=None):
    path = directory / f"{NAME}-{version}.vsix"
    if list(directory.rglob("*.[vV][sS][iI][xX]")) != [path] or not path.is_file():
        raise ValueError(f"Expected exactly one VSIX at {path}")
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    if expected is not None and digest != expected:
        raise ValueError("VSIX digest mismatch")
    return path, digest


def inspect_package(path, version):
    with ZipFile(path) as archive:
        identity = ET.fromstring(archive.read("extension.vsixmanifest")).find(
            "./{*}Metadata/{*}Identity"
        )
        if identity is None or (
            identity.get("Publisher"), identity.get("Id"), identity.get("Version")
        ) != (PUBLISHER, NAME, version):
            raise ValueError("Unexpected VSIX identity")
        manifest = json.loads(archive.read("extension/package.json"))
        if validate(manifest, "", False, "") != version:
            raise ValueError("Unexpected packaged version")
        for source in Path("src").rglob("*.ts"):
            module = source.relative_to("src").with_suffix(".js")
            if f"extension/out/{module}" not in archive.namelist():
                raise ValueError(f"Missing compiled module {module}")


def main(command):
    env = os.environ
    if command == "verify":
        check_file(Path("artifact"), env["VERSION"], env["DIGEST"])
        return

    tag = env["TAG"]
    publish = env["PUBLISH"] == "true"
    commit = env["GITHUB_SHA"]
    if command == "validate":
        version = validate(json.loads(Path("package.json").read_text()), tag, publish, commit)
        with open(env["GITHUB_OUTPUT"], "a") as output:
            print(f"version={version}", file=output)
    elif command == "inspect":
        version = env["VERSION"]
        path, digest = check_file(Path("."), version)
        inspect_package(path, version)
        with open(env["GITHUB_OUTPUT"], "a") as output:
            print(f"digest={digest}", file=output)
        with open(env["GITHUB_STEP_SUMMARY"], "a") as summary:
            print(f"## {PUBLISHER}.{NAME} {version}", file=summary)
            print(f"- Mode: {'Publication requested' if publish else 'Validation'}", file=summary)
            print(f"- Commit: {commit}", file=summary)
            if tag:
                print(f"- Tag: {tag}", file=summary)
            print(f"- VSIX: {path.name}\n- SHA-256: {digest}", file=summary)
    else:
        raise ValueError("Unknown release command")


if __name__ == "__main__":
    main(sys.argv[1])
