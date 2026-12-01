"""agy_limit.py의 테스트. 실행: python -I -m unittest discover -s skills/check-limits/scripts -p "test_*.py"

`agy -p /usage` 보고는 문서에 형식이 없다. 같은 사용자의 컴퓨터에서 본 두 형식(공백 정렬과 지역 시각,
탭 구분과 ISO UTC 시각)을 그대로 넣어 둘 다 읽히는지 본다.
"""

import datetime
import os
import pathlib
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import agy_limit  # noqa: E402

SPACED = """Quota:
Gemini Models          Weekly Limit Remaining     98%   2026-12-03 16:23 KST
Gemini Models          Five Hour Limit Remaining  96%   2026-11-26 21:23 KST
Claude and GPT models  Weekly Limit Remaining     100%  1970-01-01 09:00 KST
Claude and GPT models  Five Hour Limit Remaining  100%  1970-01-01 09:00 KST
"""

TABBED = ("Quota:\n"
          "Gemini Models\tWeekly Limit Remaining\t97%\t2026-12-03T07:23:57Z\n"
          "Gemini Models\tFive Hour Limit Remaining\t92%\t2026-11-26T12:23:57Z\n"
          "Claude and GPT models\tWeekly Limit Remaining\t100%\t1970-01-01T00:00:00Z\n"
          "Claude and GPT models\tFive Hour Limit Remaining\t100%\t1970-01-01T00:00:00Z\n")


def by_name(windows):
    return {item['name']: item for item in windows}


class ParseTest(unittest.TestCase):
    def test_spaced_local_time(self):
        windows = by_name(agy_limit.parse(SPACED, 'Gemini Models'))
        self.assertEqual(windows['weekly']['used_percent'], 2.0)
        self.assertEqual(windows['five_hour']['used_percent'], 4.0)
        self.assertEqual(windows['weekly']['resets_at'], '2026-12-03 16:23')

    def test_tabbed_iso_utc(self):
        windows = by_name(agy_limit.parse(TABBED, 'Gemini Models'))
        self.assertEqual(windows['weekly']['used_percent'], 3.0)
        self.assertEqual(windows['five_hour']['used_percent'], 8.0)
        local = datetime.datetime(2026, 12, 3, 7, 23, 57, tzinfo=datetime.timezone.utc).astimezone()
        self.assertEqual(windows['weekly']['resets_at'], local.strftime('%Y-%m-%d %H:%M'))

    def test_unopened_windows_are_dropped(self):
        for text in (SPACED, TABBED):
            self.assertEqual(agy_limit.parse(text, 'Claude and GPT models'), [])

    def test_group_is_case_insensitive(self):
        self.assertEqual(len(agy_limit.parse(TABBED, 'gemini models')), 2)

    def test_missing_group_is_none(self):
        self.assertIsNone(agy_limit.parse('Quota:\nnothing here\n', 'Gemini Models'))


class ElapsedTest(unittest.TestCase):
    """창이 지난 비율. 초기화 시각에서 창 길이를 거슬러 올라간 때가 0%, 초기화 시각이 100%다."""

    RESET = datetime.datetime(2026, 12, 3, 16, 23)
    WEEK = 7 * 24 * 60

    def weekly(self, now):
        return by_name(agy_limit.parse(SPACED, 'Gemini Models', now=now))['weekly']['elapsed_percent']

    def test_window_start_is_zero(self):
        self.assertEqual(self.weekly(self.RESET - datetime.timedelta(minutes=self.WEEK)), 0.0)

    def test_middle(self):
        self.assertEqual(self.weekly(self.RESET - datetime.timedelta(minutes=self.WEEK / 2)), 50.0)
        self.assertEqual(self.weekly(self.RESET - datetime.timedelta(days=1)), 85.7)

    def test_at_reset_is_hundred(self):
        self.assertEqual(self.weekly(self.RESET), 100.0)

    def test_clamped_outside_window(self):
        self.assertEqual(self.weekly(self.RESET - datetime.timedelta(days=30)), 0.0)
        self.assertEqual(self.weekly(self.RESET + datetime.timedelta(hours=1)), 100.0)

    def test_five_hour_window_uses_its_own_length(self):
        now = datetime.datetime(2026, 11, 26, 21, 23) - datetime.timedelta(minutes=60)
        windows = by_name(agy_limit.parse(SPACED, 'Gemini Models', now=now))
        self.assertEqual(windows['five_hour']['elapsed_percent'], 80.0)

    def test_unopened_windows_have_no_entry(self):
        self.assertEqual(agy_limit.parse(SPACED, 'Claude and GPT models', now=self.RESET), [])


class CacheTest(unittest.TestCase):
    """보관한 보고를 다시 쓰는 조건. `agy`는 부르지 않고 가짜 실행으로 센다."""

    # SPACED의 열린 창 가운데 먼저 초기화되는 것은 5시간 창(2026-11-26 21:23 지역 시각)이다.
    BEFORE_RESET = datetime.datetime(2026, 11, 26, 20, 0).timestamp()

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.cache = pathlib.Path(folder.name) / 'agy_usage.json'
        self.calls = 0

    def run_usage(self):
        self.calls += 1
        return SPACED, None

    def load(self, max_age, now):
        return agy_limit.load(max_age, cache=self.cache, run=self.run_usage, clock=lambda: now)

    def test_first_call_runs_and_saves(self):
        text, fetched_at, source, error = self.load(300, self.BEFORE_RESET)
        self.assertEqual((source, error, self.calls), ('agy-usage', None, 1))
        self.assertEqual(fetched_at, self.BEFORE_RESET)
        self.assertTrue(self.cache.exists())

    def test_reuses_within_max_age(self):
        self.load(300, self.BEFORE_RESET)
        _, fetched_at, source, _ = self.load(300, self.BEFORE_RESET + 299)
        self.assertEqual((source, self.calls, fetched_at), ('cache', 1, self.BEFORE_RESET))

    def test_runs_again_after_max_age(self):
        self.load(300, self.BEFORE_RESET)
        _, _, source, _ = self.load(300, self.BEFORE_RESET + 301)
        self.assertEqual((source, self.calls), ('agy-usage', 2))

    def test_zero_max_age_always_runs(self):
        self.load(0, self.BEFORE_RESET)
        self.load(0, self.BEFORE_RESET + 1)
        self.assertEqual(self.calls, 2)

    def test_window_reset_since_measure_invalidates(self):
        self.load(6 * 3600, self.BEFORE_RESET)
        after_reset = datetime.datetime(2026, 11, 26, 21, 30).timestamp()
        _, _, source, _ = self.load(6 * 3600, after_reset)
        self.assertEqual((source, self.calls), ('agy-usage', 2))

    def test_failed_run_is_not_saved(self):
        def failing():
            self.calls += 1
            return None, '`agy` 명령이 없음'
        text, _, source, error = agy_limit.load(300, cache=self.cache, run=failing, clock=lambda: 0.0)
        self.assertIsNone(text)
        self.assertEqual(error, '`agy` 명령이 없음')
        self.assertFalse(self.cache.exists())

    def test_elapsed_is_recomputed_from_cached_report(self):
        self.load(6 * 3600, self.BEFORE_RESET)
        text, _, _, _ = self.load(6 * 3600, self.BEFORE_RESET + 3600)
        later = datetime.datetime.fromtimestamp(self.BEFORE_RESET + 3600)
        weekly = by_name(agy_limit.parse(text, 'Gemini Models', now=later))['weekly']
        reset = datetime.datetime(2026, 12, 3, 16, 23)
        self.assertEqual(weekly['elapsed_percent'], agy_limit.elapsed_percent(reset, 7 * 24 * 60, later))


if __name__ == '__main__':
    unittest.main()
