import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from PIL import Image
from PIL.PngImagePlugin import PngInfo

from app.services.exiftool_service import clean_all_metadata, normalize_tag_for_write, read_metadata
from app.services.metadata_mapper import map_exiftool_metadata


class ExiftoolFallbackTests(unittest.TestCase):
    def test_normalize_tag_for_write_maps_c2pa_subfields_to_jumbf_container(self):
        self.assertEqual(
            normalize_tag_for_write("CBOR:ActionsSoftwareAgentName"),
            "JUMBF:All",
        )
        self.assertEqual(
            normalize_tag_for_write("Jpeg2000:C2PAIconSalt"),
            "JUMBF:All",
        )

    def test_read_metadata_uses_pillow_fallback_without_exiftool(self):
        with tempfile.TemporaryDirectory() as tmp_dir:
            image_path = Path(tmp_dir) / "sample.png"
            pnginfo = PngInfo()
            pnginfo.add_text("prompt", "test prompt")
            Image.new("RGB", (8, 8), color="white").save(image_path, pnginfo=pnginfo)

            with patch("app.services.exiftool_service.find_exiftool", return_value=None):
                metadata = read_metadata(image_path)

            self.assertEqual(metadata["PNG:prompt"], "test prompt")

    def test_clean_all_metadata_removes_png_text_without_exiftool(self):
        with tempfile.TemporaryDirectory() as tmp_dir:
            image_path = Path(tmp_dir) / "sample.png"
            pnginfo = PngInfo()
            pnginfo.add_text("prompt", "test prompt")
            pnginfo.add_text("software", "unit-test")
            Image.new("RGB", (8, 8), color="white").save(image_path, pnginfo=pnginfo)

            with patch("app.services.exiftool_service.find_exiftool", return_value=None):
                clean_all_metadata(image_path)
                metadata = read_metadata(image_path)

            self.assertEqual(metadata, {})

    def test_map_exiftool_metadata_marks_container_backed_fields(self):
        items = map_exiftool_metadata(
            {
                "CBOR:ActionsSoftwareAgentName": "gpt-image",
                "CBOR:ActionsWhen": "2026:05:12 21:00:00",
                "PNG:ImageWidth": 1672,
            }
        )

        delete_targets = {item["id"]: item.get("deleteTarget") for item in items}
        delete_scopes = {item["id"]: item.get("deleteScope") for item in items}

        self.assertEqual(delete_targets["CBOR:ActionsSoftwareAgentName"], "JUMBF:All")
        self.assertEqual(delete_targets["CBOR:ActionsWhen"], "JUMBF:All")
        self.assertEqual(delete_targets["PNG:ImageWidth"], "PNG:ImageWidth")
        self.assertEqual(delete_scopes["CBOR:ActionsSoftwareAgentName"], "container")
        self.assertEqual(delete_scopes["PNG:ImageWidth"], "field")


if __name__ == "__main__":
    unittest.main()
