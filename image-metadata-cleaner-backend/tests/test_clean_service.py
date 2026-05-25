import unittest
from pathlib import Path
from unittest.mock import patch

from app.services.clean_service import clean_image


class CleanServiceTests(unittest.TestCase):
    def test_clean_image_reports_all_fields_removed_by_container_cleanup(self):
        record = {
            "id": "img-1",
            "original_name": "sample.png",
            "original_path": "storage/originals/sample.png",
        }
        metadata_before = [
            {
                "id": "CBOR:ActionsSoftwareAgentName",
                "field": "ActionsSoftwareAgentName",
                "category": "ai",
                "deletable": True,
            },
            {
                "id": "CBOR:ActionsWhen",
                "field": "ActionsWhen",
                "category": "time",
                "deletable": True,
            },
            {
                "id": "PNG:ImageWidth",
                "field": "ImageWidth",
                "category": "basic",
                "deletable": False,
            },
        ]
        raw_after = {"PNG:ImageWidth": 1672}
        metadata_after = [
            {
                "id": "PNG:ImageWidth",
                "field": "ImageWidth",
                "category": "basic",
                "deletable": False,
            }
        ]

        with (
            patch("app.services.clean_service.repository.load_metadata", return_value=metadata_before),
            patch("app.services.clean_service.copy_to_cleaned", return_value=Path("storage/cleaned/sample-cleaned.png")),
            patch("app.services.clean_service.clean_tags") as clean_tags_mock,
            patch("app.services.clean_service.read_metadata", return_value=raw_after),
            patch("app.services.clean_service.map_exiftool_metadata", return_value=metadata_after),
            patch("app.services.clean_service.count_sensitive", return_value=0),
            patch(
                "app.services.clean_service.summarize_metadata",
                side_effect=lambda items: [{"category": item["category"], "count": 1} for item in items],
            ),
            patch("app.services.clean_service.build_cleaned_display_name", return_value="sample-cleaned.png"),
            patch("app.services.clean_service.repository.update_image") as update_image_mock,
            patch("app.services.clean_service.repository.now_iso", return_value="2026-05-19T20:00:00"),
        ):
            result = clean_image(
                record=record,
                mode="selected",
                remove_fields=["CBOR:ActionsSoftwareAgentName"],
                preset=None,
            )

        clean_tags_mock.assert_called_once_with(
            Path("storage/cleaned/sample-cleaned.png"),
            ["CBOR:ActionsSoftwareAgentName"],
        )
        self.assertEqual(result["removedCount"], 2)
        self.assertEqual(
            [item["id"] for item in result["removedFields"]],
            ["CBOR:ActionsSoftwareAgentName", "CBOR:ActionsWhen"],
        )

        saved_updates = update_image_mock.call_args.args[1]
        self.assertEqual(saved_updates["metadata_count"], 1)
        self.assertEqual(saved_updates["sensitive_count"], 0)


if __name__ == "__main__":
    unittest.main()
