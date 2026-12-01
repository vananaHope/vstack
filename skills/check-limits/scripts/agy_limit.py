"""Antigravity 실제 한도를 잰다. `agy -p /usage`가 내는 글 보고(Quota 표)를 읽는다.

보고는 모델 그룹(예: Gemini Models, Claude and GPT models)마다 Weekly·Five Hour 창의 남은 비율과 초기화 시각을 준다.
판정은 한 그룹(기본 `Gemini Models`)만 본다. Antigravity 작업자는 그 그룹의 모델을 쓰기 때문이다.
초기화 시각이 1970년이면 아직 열리지 않은 창으로 보고 뺀다.

`agy -p /usage`를 부르는 횟수를 줄이려고 보고를 잠깐 보관했다가 다시 쓴다(기본 5분, `--max-age`로 바꾼다).
보관한 보고의 창 가운데 하나라도 초기화 시각이 지났으면 그 보관은 쓰지 않는다. 창이 지난 비율(`elapsed_percent`)은
보관한 보고를 쓸 때도 지금 시각으로 다시 계산한다.

사용: python -I <check-limits 스킬 폴더>/scripts/agy_limit.py [--json] [--group "<그룹 이름>"] [--max-age <초>]
      [--input <저장한 보고 파일>]
종료 코드: 0 = 새 작업 가능, 1 = 한도 경고(사용률 80% 이상), 2 = 소진(100%) 또는 확인 실패
"""
import argparse
import datetime
import json
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import time

WARN_PERCENT = 80.0
DEFAULT_GROUP = 'Gemini Models'
WINDOWS = {'Five Hour': ('five_hour', 5 * 60), 'Weekly': ('weekly', 7 * 24 * 60)}
# 칸 사이는 공백 여럿이나 탭이다. 초기화 시각은 `2026-12-03 16:23 KST`(지역 시각) 또는
# `2026-12-03T07:23:57Z`(ISO, UTC) 두 형식을 보았다(2026-11-26, 같은 사용자의 두 실행).
LINE = re.compile(r'^[ \t]*(?P<group>\S.*?)[ \t]+(?P<kind>Weekly|Five Hour) Limit Remaining[ \t]+'
                  r'(?P<remaining>\d+(?:\.\d+)?)%[ \t]+'
                  r'(?P<reset>\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)',
                  re.MULTILINE)
RELOGIN = '`agy`를 한 번 대화형으로 실행해 로그인하세요'
# 보고 글을 그대로 보관한다(그룹은 읽을 때 고른다). 실패한 실행은 보관하지 않는다.
CACHE = pathlib.Path(tempfile.gettempdir()) / 'agent-orchestra' / 'agy_usage.json'
CACHE_SECONDS = 5 * 60


def run_usage():
    """(보고 글, 오류) 중 하나를 돌려준다."""
    agy = shutil.which('agy')
    if agy is None:
        return None, '`agy` 명령이 없음'
    try:
        done = subprocess.run([agy, '-p', '/usage'], capture_output=True, text=True, encoding='utf-8',
                              errors='replace', timeout=120, stdin=subprocess.DEVNULL)
    except (OSError, subprocess.TimeoutExpired) as error:
        return None, f'`agy -p /usage` 실행 실패: {error}'
    if done.returncode != 0:
        tail = (done.stderr or done.stdout).strip()[-300:]
        hint = f' ({RELOGIN})' if 'authentication' in tail.lower() else ''
        return None, f'`agy -p /usage` 종료 코드 {done.returncode}: {tail}{hint}'
    return done.stdout, None


def read_cache(cache=CACHE):
    """(보고 글, 잰 시각(epoch 초)). 없거나 읽을 수 없으면 (None, None)."""
    try:
        cached = json.loads(cache.read_text(encoding='utf-8'))
        return str(cached['text']), float(cached['fetched_at'])
    except (OSError, ValueError, KeyError, TypeError):
        return None, None


def write_cache(text, fetched_at, cache=CACHE):
    try:
        cache.parent.mkdir(parents=True, exist_ok=True)
        cache.write_text(json.dumps({'fetched_at': fetched_at, 'text': text}, ensure_ascii=False),
                         encoding='utf-8')
    except OSError:
        pass


def parse_reset(text):
    """초기화 시각을 지역 시각의 naive datetime으로. 시간대가 붙은 ISO는 지역 시각으로 바꾼다."""
    value = datetime.datetime.fromisoformat(text.replace('Z', '+00:00').replace(' ', 'T', 1))
    if value.tzinfo is not None:
        value = value.astimezone().replace(tzinfo=None)
    return value


def elapsed_percent(reset, minutes, now):
    """창이 지난 비율(0~100). 사용률이 이보다 높으면 이 속도로는 초기화 전에 소진된다."""
    left = (reset - now).total_seconds()
    return round(min(max(100 * (1 - left / (minutes * 60)), 0.0), 100.0), 1)


def parse(text, group, now=None):
    """그룹의 창 목록. 그 그룹의 줄이 하나도 없으면 None. now는 지역 시각의 naive datetime(시험용)."""
    now = now or datetime.datetime.now()
    windows, seen = [], False
    for match in LINE.finditer(text):
        if match['group'].strip().lower() != group.lower():
            continue
        seen = True
        name, minutes = WINDOWS[match['kind']]
        reset = parse_reset(match['reset'])
        if reset.year <= 1970:
            continue
        windows.append({
            'name': name,
            'used_percent': round(100.0 - float(match['remaining']), 1),
            'window_minutes': minutes,
            'resets_at': reset.strftime('%Y-%m-%d %H:%M'),
            'elapsed_percent': elapsed_percent(reset, minutes, now),
        })
    return windows if seen else None


def has_reset_since(text, measured, now):
    """보고의 열린 창 가운데 잰 뒤에 초기화된 창이 있는가. 있으면 보관한 사용률은 낡았다."""
    for match in LINE.finditer(text):
        reset = parse_reset(match['reset'])
        if reset.year > 1970 and measured < reset <= now:
            return True
    return False


def load(max_age, cache=CACHE, run=run_usage, clock=time.time):
    """(보고 글, 잰 시각(epoch 초), 출처, 오류). 보관한 보고가 max_age초 안이고 그 뒤 초기화된 창이 없으면 그것을 쓴다."""
    text, fetched_at = read_cache(cache)
    now = clock()
    if text is not None and 0 <= now - fetched_at <= max_age and not has_reset_since(
            text, datetime.datetime.fromtimestamp(fetched_at), datetime.datetime.fromtimestamp(now)):
        return text, fetched_at, 'cache', None
    text, error = run()
    if text is None:
        return None, None, None, error
    write_cache(text, now, cache)
    return text, now, 'agy-usage', None


def main():
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding='utf-8', errors='replace')
    parser = argparse.ArgumentParser()
    parser.add_argument('--json', action='store_true')
    parser.add_argument('--group', default=DEFAULT_GROUP)
    parser.add_argument('--max-age', type=int, default=CACHE_SECONDS,
                        help=f'이 초 안에 잰 보고가 있으면 `agy`를 부르지 않고 그것을 쓴다(기본 {CACHE_SECONDS}, 0이면 늘 새로 잰다)')
    parser.add_argument('--input', help='`agy -p /usage` 출력을 저장한 파일(시험용, 보관을 읽거나 쓰지 않는다)')
    args = parser.parse_args()
    if args.input:
        with open(args.input, encoding='utf-8') as handle:
            text, fetched_at, source, error = handle.read(), time.time(), 'file', None
    else:
        text, fetched_at, source, error = load(args.max_age)
    windows = None if text is None else parse(text, args.group)
    if windows is None:
        error = error or f'보고에서 `{args.group}` 줄을 찾지 못함(형식이 바뀌었을 수 있음)'
        print(json.dumps({'status': 'unknown', 'error': error}, ensure_ascii=False) if args.json
              else f'확인 실패: {error}')
        return 2
    highest = max((item['used_percent'] for item in windows), default=0.0)
    status = 'exhausted' if highest >= 100 else 'warning' if highest >= WARN_PERCENT else 'ok'
    measured = datetime.datetime.fromtimestamp(fetched_at).strftime('%Y-%m-%d %H:%M')
    age = max(round(time.time() - fetched_at), 0)
    report = {'status': status, 'group': args.group, 'windows': windows, 'measured_at': measured,
              'age_seconds': age, 'source': source}
    if args.json:
        print(json.dumps(report, ensure_ascii=False))
    else:
        for item in windows:
            print(f"{item['name']}: {item['used_percent']:.0f}% 사용 "
                  f"({item['elapsed_percent']}% 지남, 초기화 {item['resets_at']})")
        print(f"측정 {measured} ({age}초 전), 판정: {status} ({args.group}, {source})")
    return {'ok': 0, 'warning': 1}.get(status, 2)


if __name__ == '__main__':
    sys.exit(main())
