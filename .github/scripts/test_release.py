import hashlib
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from release import check_file, validate


class ReleaseTests(unittest.TestCase):
    manifest = dict(name="odoo-scaffold", publisher="mstuttgart", version="1.2.3")

    def test_validation_without_tag(self):
        self.assertEqual(validate(self.manifest, "", False, "abc"), "1.2.3")

    def test_invalid_requests_before_git(self):
        with patch("subprocess.check_output") as git:
            for tag in ("", "v1.2.3\n", "v1.2.3;id", "v01.2.3", "v1.2.4"):
                with self.subTest(tag=tag), self.assertRaises(ValueError):
                    validate(self.manifest, tag, True, "abc")
            git.assert_not_called()

    def test_invalid_manifest(self):
        for field in ("publisher", "name", "version"):
            with self.subTest(field=field), self.assertRaises(ValueError):
                validate({**self.manifest, field: "invalid"}, "", False, "abc")

    @patch("subprocess.check_output", return_value="abc\n")
    def test_exact_tag_peeled_to_commit(self, git):
        self.assertEqual(validate(self.manifest, "v1.2.3", True, "abc"), "1.2.3")
        git.assert_called_once_with(
            ["git", "rev-parse", "--verify", "refs/tags/v1.2.3^{commit}"], text=True
        )
        with self.assertRaises(ValueError):
            validate(self.manifest, "v1.2.3", False, "other")
        git.side_effect = subprocess.CalledProcessError(128, "git")
        with self.assertRaises(subprocess.CalledProcessError):
            validate(self.manifest, "v1.2.3", True, "abc")

    def test_artifact(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            with self.assertRaises(ValueError):
                check_file(root, "1.2.3")
            package = root / "odoo-scaffold-1.2.3.vsix"
            package.write_bytes(b"original")
            digest = hashlib.sha256(b"original").hexdigest()
            self.assertEqual(check_file(root, "1.2.3", digest), (package, digest))
            package.write_bytes(b"modified")
            with self.assertRaises(ValueError):
                check_file(root, "1.2.3", digest)
            (root / "extra.vsix").touch()
            with self.assertRaises(ValueError):
                check_file(root, "1.2.3")
