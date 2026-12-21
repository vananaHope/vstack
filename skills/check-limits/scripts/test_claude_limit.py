import datetime
import io
import json
import pathlib
import sys
import tempfile
import unittest
from unittest.mock import patch

import claude_limit


RESET = datetime.datetime(2026, 12, 21, 0, 0, 30, tzinfo=datetime.timezone.utc).timestamp()
ERROR = '사용량 API 실패: HTTP 429'
FRESH = {'five_hour': {'utilization': 5}}


def usage(reset_window):
    later = '2026-12-21T01:00:00Z'
    five_hour = '2026-12-21T00:00:30Z' if reset_window == 'five_hour' else later
    seven_day = '2026-12-21T09:00:30+09:00' if reset_window == 'seven_day' else later
    return {
        'five_hour': {'utilization': 90, 'resets_at': five_hour},
        'seven_day': {'utilization': 20, 'resets_at': seven_day},
    }


class ClaudeCacheTest(unittest.TestCase):
    def measure(self, body, fetched_at, now, fresh=None, delay=0):
        def fetch():
            clock.time.return_value = now + delay
            return (fresh, None) if fresh is not None else (None, ERROR)

        with tempfile.TemporaryDirectory() as directory:
            cache = pathlib.Path(directory) / 'usage.json'
            cache.write_text(json.dumps({'fetched_at': fetched_at, 'body': body}), encoding='utf-8')
            with (patch.object(claude_limit, 'CACHE', cache),
                  patch.object(claude_limit, 'time') as clock,
                  patch.object(claude_limit, 'fetch_usage', side_effect=fetch) as api,
                  patch.object(sys, 'argv', ['claude_limit.py', '--json']),
                  patch.object(sys, 'stdout', io.TextIOWrapper(io.BytesIO())) as output,
                  patch.object(sys, 'stderr', io.TextIOWrapper(io.BytesIO()))):
                clock.time.return_value = now
                code = claude_limit.main()
                output.seek(0)
                return code, json.load(output), api.call_count

    def test_cache_before_reset(self):
        for name in ('five_hour', 'seven_day'):
            for age in (30, 120):
                with self.subTest(window=name, age=age):
                    now = RESET - 1
                    code, report, calls = self.measure(usage(name), now - age, now)
                    self.assertEqual((code, report['status'], report['source']), (1, 'warning', 'cache'))
                    self.assertEqual(report['age_seconds'], age)
                    self.assertEqual(calls, int(age > 60))
                    self.assertEqual(report.get('api_error'), ERROR if age > 60 else None)

    def test_refresh_at_and_after_reset(self):
        for name in ('five_hour', 'seven_day'):
            for age in (30, 120):
                for offset in (0, 1):
                    with self.subTest(window=name, age=age, offset=offset):
                        code, report, calls = self.measure(usage(name), RESET - age, RESET + offset, FRESH)
                        self.assertEqual((code, report['source'], calls), (0, 'usage-api', 1))
                        self.assertEqual(report['windows'][0]['used_percent'], 5)

    def test_failed_refresh_at_and_after_reset_is_unknown(self):
        for name in ('five_hour', 'seven_day'):
            for age in (30, 120):
                for offset in (0, 1):
                    with self.subTest(window=name, age=age, offset=offset):
                        result = self.measure(usage(name), RESET - age, RESET + offset)
                        self.assertEqual(result, (2, {'status': 'unknown', 'error': ERROR}, 1),
                                         'claude_limit.py에서 초기화 전 캐시를 버려야 한다')

    def test_reset_during_failed_request_is_unknown(self):
        for name in ('five_hour', 'seven_day'):
            with self.subTest(window=name):
                result = self.measure(usage(name), RESET - 120, RESET - 1, delay=1)
                self.assertEqual(result, (2, {'status': 'unknown', 'error': ERROR}, 1))

    def test_reset_at_or_before_measurement_does_not_invalidate_cache(self):
        for offset in (0, 1):
            with self.subTest(offset=offset):
                code, report, calls = self.measure(usage('five_hour'), RESET + offset, RESET + 30)
                self.assertEqual((code, report['source'], calls), (1, 'cache', 0))

    def test_cache_lifetimes_without_open_windows(self):
        body = {'five_hour': None, 'seven_day': {'utilization': None}}
        for age in (59, 60, 61, 599, 600, 601):
            with self.subTest(age=age):
                code, report, calls = self.measure(body, RESET - age, RESET)
                self.assertEqual(calls, int(age > 60))
                if age <= 600:
                    self.assertEqual((code, report['source'], report['windows']), (0, 'cache', []))
                else:
                    self.assertEqual((code, report['status']), (2, 'unknown'))

    def test_fallback_expires_during_failed_request(self):
        result = self.measure(FRESH, RESET - 600, RESET, delay=1)
        self.assertEqual(result, (2, {'status': 'unknown', 'error': ERROR}, 1))
