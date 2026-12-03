import json
import os
import sys
import types
import unittest
from pathlib import Path
from unittest.mock import patch

import requests

os.environ.setdefault("LIKYA_API_KEY", "test")
os.environ.setdefault("ELEVENLABS_API_KEY", "test")
sys.path.insert(0, str(Path(__file__).resolve().parent))

pil_stub = types.ModuleType("PIL")
pil_stub.Image = object()
pil_stub.ImageDraw = object()
pil_stub.ImageFont = object()
with patch.dict(sys.modules, {"PIL": pil_stub}):
    import auto_produce_daily


def response(status_code, body):
    result = requests.Response()
    result.status_code = status_code
    result._content = json.dumps(body).encode()
    result.url = "https://example.test/"
    return result


class FetchStoryTests(unittest.TestCase):
    def test_retries_server_error_then_returns_story(self):
        story = {"title": "test"}
        with patch.object(
            auto_produce_daily.requests,
            "post",
            side_effect=[response(502, {}), response(200, {"story": story})],
        ) as post, patch.object(auto_produce_daily.time, "sleep") as sleep:
            result = auto_produce_daily.fetch_story([])

        self.assertEqual(result, story)
        self.assertEqual(post.call_count, 2)
        sleep.assert_called_once_with(1)

    def test_does_not_retry_client_error(self):
        with patch.object(
            auto_produce_daily.requests,
            "post",
            return_value=response(400, {}),
        ) as post, patch.object(auto_produce_daily.time, "sleep") as sleep:
            with self.assertRaises(requests.HTTPError):
                auto_produce_daily.fetch_story([])

        post.assert_called_once()
        sleep.assert_not_called()

    def test_stops_after_bounded_connection_retries(self):
        with patch.object(
            auto_produce_daily.requests,
            "post",
            side_effect=requests.Timeout,
        ) as post, patch.object(auto_produce_daily.time, "sleep") as sleep:
            with self.assertRaises(requests.Timeout):
                auto_produce_daily.fetch_story([])

        self.assertEqual(post.call_count, auto_produce_daily.STORY_REQUEST_ATTEMPTS)
        self.assertEqual(
            [call.args[0] for call in sleep.call_args_list],
            [1, 2, 4],
        )


if __name__ == "__main__":
    unittest.main()
