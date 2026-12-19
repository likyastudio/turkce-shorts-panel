import importlib
import os
import unittest
from unittest.mock import MagicMock, patch

import requests


class FetchStoryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        os.environ.setdefault("LIKYA_API_KEY", "test-key")
        os.environ.setdefault("ELEVENLABS_API_KEY", "test-key")
        cls.producer = importlib.import_module("scripts.auto_produce_daily")

    def test_retries_server_error(self):
        producer = self.producer
        error_response = requests.Response()
        error_response.status_code = 502
        error_response.url = "https://example.test/api/ai/generate-story"
        failed = MagicMock()
        failed.raise_for_status.side_effect = requests.HTTPError(response=error_response)
        succeeded = MagicMock()
        succeeded.json.return_value = {"story": {"title": "Başarılı senaryo"}}

        with patch.object(producer.requests, "post", side_effect=[failed, succeeded]) as post, \
             patch.object(producer.time, "sleep") as sleep:
            result = producer.fetch_story(["Önceki başlık"])

        self.assertEqual(result, {"title": "Başarılı senaryo"})
        self.assertEqual(post.call_count, 2)
        sleep.assert_called_once_with(5)

    def test_does_not_retry_client_error(self):
        producer = self.producer
        error_response = requests.Response()
        error_response.status_code = 400
        error_response.url = "https://example.test/api/ai/generate-story"
        failed = MagicMock()
        failed.raise_for_status.side_effect = requests.HTTPError(response=error_response)

        with patch.object(producer.requests, "post", return_value=failed) as post, \
             patch.object(producer.time, "sleep") as sleep:
            with self.assertRaises(requests.HTTPError):
                producer.fetch_story([])

        post.assert_called_once()
        sleep.assert_not_called()
