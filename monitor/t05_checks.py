#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
T05 AI B 검사 스크립트 — T05-HANDOFF.md의 고정 검사 10개(T05-01 ~ T05-10)를 실행한다.

대상: 이 저장소의 monitor/index.html
  - 1차: AI A 종료 커밋 03c0e38fdfedfb518f409658d6be9db432f012a2 (9/10 통과, T05-05 실패)
  - 2차 재검증: T05-05 수정 커밋 cd2509a244172fb7e11c7cd12054ed0eb3052717 (10/10 통과)
실행:
    python3 monitor/t05_checks.py                      # 로컬 검사 10개 실행, 결과를 monitor/t05-results.json에 기록
    python3 monitor/t05_checks.py --live               # 위 결과에 공개 주소 접근 확인 추가
    python3 monitor/t05_checks.py --out 다른경로.json

검사 원칙
- monitor/ 폴더를 127.0.0.1 임시 포트 HTTP 서버로 띄워 실제 index.html을 그대로 연다.
- 외부 RSS 수집 요청은 가짜 fetch로 붙잡아(기본) 화면을 부팅 직후 상태(스냅샷 + records.json)로 고정한다.
  T05-07(0건 정상 수집)만 빈 RSS 응답을 모의해 수집 성공 경로를 실제로 통과시킨다.
  => 검사 스크립트는 외부 네트워크로 나가는 요청이 0건이다(--live 제외).
- '오늘 기록 없음'(T05-02, T05-03)과 '0건 정상 수집'(T05-07)은 브라우저 Date를 2026-12-28로 고정해 재현한다.
- records.json 1일치(T05-05)와 상단 숫자 판별(T05-01 보조)은 기록 파일 fixture를 가로채 넣는다.
"""
import argparse
import datetime
import functools
import http.server
import json
import os
import re
import socketserver
import subprocess
import threading
import time
import urllib.request

from playwright.sync_api import sync_playwright

# 이 실행 환경의 chromium-headless-shell은 시스템에 없는 공유 라이브러리(libnspr4 등)를
# /workspace/.tmp/apt/extract/usr/lib/x86_64-linux-gnu 에서 찾는다. 있으면 자동으로 붙인다.
_EXTRA_LIBS = "/workspace/.tmp/apt/extract/usr/lib/x86_64-linux-gnu"
if os.path.isdir(_EXTRA_LIBS) and _EXTRA_LIBS not in os.environ.get("LD_LIBRARY_PATH", "").split(":"):
    _cur = os.environ.get("LD_LIBRARY_PATH", "")
    os.environ["LD_LIBRARY_PATH"] = _EXTRA_LIBS + ((":" + _cur) if _cur else "")

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
HANDOFF_COMMIT = "03c0e38fdfedfb518f409658d6be9db432f012a2"

LIVE_PAGE = "https://leess521.github.io/seungsu-security-log/monitor/"
LIVE_RECORDS = LIVE_PAGE + "assets/records.json"
LIVE_REPORT_MD = LIVE_PAGE + "T05-AI-B-REPORT.md"
LIVE_REPORT_HTML = LIVE_PAGE + "T05-AI-B-REPORT.html"
# 공개 페이지에 반영됐는지 확인할 표식
LIVE_PAGE_FIX_MARK = 'if(state.jsonState!=="ok")EMBEDDED_RECORDS'  # T05-05 수정(cd2509a) 코드
LIVE_REPORT_RERUN_MARK = "수정 후 재실행"                        # 2차 재검증 절 제목
LIVE_REPORT_PASS_MARK = "통과 10 / 10"                          # 2차 판정 요약

SIGNAL_ID = "kr-security-incident-reports"
SOURCE_NAME = "보안뉴스와 데일리시큐 (기준 출처), 안랩 ASEC와 KISA 보호나라 (보조 출처)"
SOURCE_URLS = [
    "https://cdn.boannews.com/rss/gn_rss_allArticle.xml",
    "https://www.dailysecu.com/rss/allArticle.xml",
    "https://asec.ahnlab.com/ko/feed/",
    "https://www.boho.or.kr/kr/rss.do?bbsId=B0000133",
]

# 고정 날짜 (검사 시점과 무관하게 재현되도록)
DAY_TODAY = "2026-12-27T12:00:00+09:00"   # 실제 records.json이 오늘(12-27) 기록을 가진 상태
DAY_NO_RECORD = "2026-12-28T10:00:00+09:00"  # 오늘(12-28) 기록이 아직 없는 상태


# ---------------------------------------------------------------- 고정 검사 10개 정의 (T05-HANDOFF.md 표)
CHECK_TABLE = [
    ("T05-01", "오늘 기록 있음", "상단 숫자가 오늘 기록값과 같다"),
    ("T05-02", "오늘 기록 없음", "안내에 오늘 기록이 아직 없다는 문구가 있다"),
    ("T05-03", "오늘 기록 없음", "안내에 마지막 기록 날짜가 있다"),
    ("T05-04", "기록 2일, 14건에서 17건", "전일 대비 +3건"),
    ("T05-05", "기록 1일", "전일 대비는 계산하지 않는다"),
    ("T05-06", "수집 실패", "마지막 정상값과 STALE 표시"),
    ("T05-07", "0건 정상 수집", "없음 배지, 실패 문구 없음"),
    ("T05-08", "과거 기록", "핵심 3건 기준 지표명 표시"),
    ("T05-09", "합성 fixture", "실제 기록과 분리 표시"),
    ("T05-10", "모바일 390px", "가로 오버플로 없음"),
]


# ---------------------------------------------------------------- 도우미
def make_record(date, value, fetched_at, articles=23, excluded=3, dup=3):
    return {
        "record_date": date,
        "normalized_value": value,
        "unit": "건",
        "signal_id": SIGNAL_ID,
        "source_name": SOURCE_NAME,
        "source_urls": SOURCE_URLS,
        "articles_in_window": articles,
        "excluded_articles": excluded,
        "duplicate_related": dup,
        "kisa_notices_in_window": 0,
        "metric": "지난 24시간 전체 보도 중 침해 보도만 사건 단위로 중복 제거",
        "source_time": fetched_at,
        "fetched_at": fetched_at,
        "record_timezone": "Asia/Seoul",
    }


# 브라우저 시계를 고정 날짜로 바꾸는 init script
CLOCK_INIT = r"""
(function(){
  var FIXED = new Date(__ISO__).getTime();
  var RealDate = Date;
  class MockDate extends RealDate {
    constructor(...args){ if (args.length === 0) { super(FIXED); } else { super(...args); } }
    static now(){ return FIXED; }
  }
  window.Date = MockDate;
})();
"""

# 외부 요청만 가로채는 init script
# - MOCK_EMPTY=true : 빈 RSS 응답을 모의해 '0건 정상 수집' 경로를 실제로 통과시킨다.
# - MOCK_EMPTY=false: 외부 요청을 영원히 대기시켜, 부팅 직후(스냅샷 + records.json) 화면을 고정한다.
FETCH_INIT = r"""
(function(){
  var MOCK_EMPTY = __MOCK_EMPTY__;
  var realFetch = window.fetch.bind(window);
  window.fetch = function(input, init){
    var url = "";
    try { url = (typeof input === "string") ? input : ((input && input.url) || ""); } catch(e){}
    var isLocal = url.indexOf("./") === 0 || url.indexOf("/") === 0 ||
                  url.indexOf("assets/") === 0 || url.indexOf("127.0.0.1") >= 0 ||
                  url.indexOf("localhost") >= 0;
    if (isLocal) return realFetch(input, init);
    if (MOCK_EMPTY) {
      if (url.indexOf("api.rss2json.com") >= 0) {
        return Promise.resolve(new Response(JSON.stringify({status:"ok", items:[]}),
          {status:200, headers:{"Content-Type":"application/json"}}));
      }
      if (url.indexOf("boannews.com") >= 0) {
        return Promise.resolve(new Response(
          '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>t05 mock</title></channel></rss>',
          {status:200, headers:{"Content-Type":"application/xml"}}));
      }
      return Promise.resolve(new Response(JSON.stringify({status:"ok", items:[]}),
        {status:200, headers:{"Content-Type":"application/json"}}));
    }
    return new Promise(function(){});
  };
})();
"""


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class _ThreadingServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


def start_local_server(directory):
    handler = functools.partial(_QuietHandler, directory=directory)
    srv = _ThreadingServer(("127.0.0.1", 0), handler)
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, srv.server_address[1]


def _fulfill_factory(payload, content_type):
    """1개 인자(route)만 받는 핸들러를 만든다. (2개 인자면 Playwright가 request를 두 번째로 넘겨 payload가 덮인다)"""
    def handler(route):
        route.fulfill(status=200, content_type=content_type, body=payload)
    return handler


def open_page(browser, base, *, clock=None, records_fixture=None, mock_empty_rss=False,
              html_override=None, viewport=None):
    ctx = browser.new_context(viewport=viewport or {"width": 1280, "height": 900})
    page = ctx.new_page()
    page.add_init_script(script=FETCH_INIT.replace("__MOCK_EMPTY__", "true" if mock_empty_rss else "false"))
    if clock:
        page.add_init_script(script=CLOCK_INIT.replace("__ISO__", json.dumps(clock)))
    if records_fixture is not None:
        body = json.dumps(records_fixture, ensure_ascii=False)
        page.route("**/assets/records.json", _fulfill_factory(body, "application/json"))
    if html_override is not None:
        page.route("**/index.html", _fulfill_factory(html_override, "text/html; charset=utf-8"))
    page.goto(base + "/index.html", wait_until="load")
    page.wait_for_function(
        "() => { var t = document.getElementById('recordsJsonState').textContent;"
        " return t.indexOf('실제로 읽었습니다') >= 0 || t.indexOf('읽지 못했습니다') >= 0; }",
        timeout=10000)
    return ctx, page


def txt(page, sel):
    return page.locator(sel).inner_text().strip()


def rows_of(page):
    return page.evaluate(
        "() => Array.from(document.querySelectorAll('#logBody tr'))"
        ".map(tr => Array.from(tr.children).map(td => td.innerText.trim()))")


def wait_collect_done(page):
    """빈 RSS 응답 모의(mock_empty_rss)에서 collect()가 끝나고 화면이 정착할 때까지 기다린다."""
    page.wait_for_function(
        "() => document.getElementById('controlStatus').textContent.indexOf('수집 완료') === 0",
        timeout=25000)
    page.wait_for_timeout(300)


# ---------------------------------------------------------------- 검사 10개
def check_t05_01(browser, base, real_records):
    """T05-01 오늘 기록 있음 → 상단 숫자(#bigCount)가 오늘(2026-12-27) 기록값과 같다.
    '오늘 기록 있음'은 수집이 끝난 정착 상태(mock_empty_rss=True)에서 판정한다.
    보조로, 수집이 끝나기 전(부팅 직후) 상태도 기록해 둔다."""
    today_rec = next(r for r in real_records["records"] if r["record_date"] == "2026-12-27")
    ctx, page = open_page(browser, base, clock=DAY_TODAY, mock_empty_rss=True)
    wait_collect_done(page)
    big = txt(page, "#bigCount")
    note = txt(page, "#todayNote")
    badge = txt(page, "#levelBadge")
    ctx.close()

    # 판별 보조: 오늘 기록값을 스냅샷 집계(17건)와 다른 21건으로 바꿔 넣어, 상단 숫자가 기록값을 따르는지 확인
    fx = {"signal_id": SIGNAL_ID, "records": [
        make_record("2026-12-26", 14, "2026-12-26T21:32:00+09:00"),
        make_record("2026-12-27", 21, "2026-12-27T21:32:00+09:00"),
    ]}
    ctx2, page2 = open_page(browser, base, clock=DAY_TODAY, records_fixture=fx, mock_empty_rss=True)
    wait_collect_done(page2)
    big_fx = txt(page2, "#bigCount")
    note_fx = txt(page2, "#todayNote")
    ctx2.close()

    # 관찰용: 수집이 끝나기 전(records.json은 읽었지만 collect()가 아직 안 끝난 부팅 상태), fixture 21건
    ctx3, page3 = open_page(browser, base, clock=DAY_TODAY, records_fixture=fx)
    big_pre = txt(page3, "#bigCount")
    note_pre = txt(page3, "#todayNote")
    ctx3.close()

    passed = (big == str(today_rec["normalized_value"])
              and (str(today_rec["normalized_value"]) + "건") in note
              and big_fx == "21" and "21건" in note_fx)
    return {
        "passed": passed,
        "evidence": {
            "judged_state": "수집 완료 후(빈 RSS 모의)",
            "today_record_value": today_rec["normalized_value"],
            "bigCount": big,
            "levelBadge": badge,
            "todayNote": note,
            "fixture_today_21_bigCount": big_fx,
            "fixture_today_21_note": note_fx,
            "pre_collect_observation": {
                "note": "수집 완료 전(records.json 반영 후, collect() 진행 중) 같은 fixture 21건 상태의 값",
                "bigCount": big_pre,
                "todayNote": note_pre,
            },
        },
    }


def check_t05_02_03(browser, base, real_records):
    """T05-02 / T05-03 오늘 기록 없음(2026-12-28 고정) → 안내에 '오늘 기록은 아직 없습니다' 문구와 마지막 기록 날짜."""
    last = sorted(real_records["records"], key=lambda r: r["record_date"])[-1]
    ctx, page = open_page(browser, base, clock=DAY_NO_RECORD)
    note = txt(page, "#todayNote")
    big = txt(page, "#bigCount")
    stale = page.evaluate("document.body.classList.contains('is-stale')")
    ctx.close()
    return {
        "t05_02": {
            "passed": ("오늘 기록은 아직 없습니다" in note) and not stale,
            "evidence": {"todayNote": note, "bigCount": big, "is_stale": stale,
                         "clock": "2026-12-28 KST", "today_has_record": False},
        },
        "t05_03": {
            "passed": (last["record_date"] in note),
            "evidence": {"last_record_date": last["record_date"],
                         "todayNote": note,
                         "contains_last_date": last["record_date"] in note},
        },
    }


def check_t05_04(browser, base, real_records):
    """T05-04 기록 2일(14→17) → 전일 대비 +3건 표시."""
    ctx, page = open_page(browser, base, clock=DAY_TODAY)
    rows = rows_of(page)
    delta_state = txt(page, "#checkDeltaState")
    delta_detail = txt(page, "#checkDeltaDetail")
    two_state = txt(page, "#checkTwoDaysState")
    two_detail = txt(page, "#checkTwoDaysDetail")
    ctx.close()
    row_1227 = next((r for r in rows if r and r[0] == "2026-12-27"), None)
    row_1226 = next((r for r in rows if r and r[0] == "2026-12-26"), None)
    passed = (row_1227 is not None and len(row_1227) >= 3 and row_1227[2] == "+3건"
              and delta_state == "준비됨" and "전일 대비 +3건" in delta_detail
              and two_state == "준비됨")
    return {
        "passed": passed,
        "evidence": {
            "record_rows": [[r[0], r[1], r[2]] for r in rows],
            "row_2026_12_27_delta_cell": row_1227[2] if row_1227 else None,
            "row_2026_12_26_delta_cell": row_1226[2] if row_1226 and len(row_1226) > 2 else None,
            "checkDeltaState": delta_state,
            "checkDeltaDetail": delta_detail,
            "checkTwoDaysState": two_state,
            "checkTwoDaysDetail": two_detail,
        },
    }


def check_t05_05(browser, base, real_records):
    """T05-05 기록 1일 → 전일 대비를 계산하지 않는다.
    records.json fixture에 기록 1건(2026-12-27, 17건)만 넣은 상태로 확인한다."""
    one = {"signal_id": SIGNAL_ID, "records": [
        make_record("2026-12-27", 17, "2026-12-27T21:32:00+09:00"),
    ]}
    ctx, page = open_page(browser, base, clock=DAY_TODAY, records_fixture=one, mock_empty_rss=True)
    wait_collect_done(page)
    rows = rows_of(page)
    delta_state = txt(page, "#checkDeltaState")
    delta_detail = txt(page, "#checkDeltaDetail")
    two_state = txt(page, "#checkTwoDaysState")
    json_state = txt(page, "#recordsJsonState")
    ctx.close()

    def judge(rows_, ds, dd, ts):
        calculated = ("계산합니다" in dd) or ("전일 대비 +" in dd) or (ds == "준비됨")
        one_day_rows = len(rows_) == 1
        delta_cell_dash = bool(rows_) and len(rows_[0]) > 2 and rows_[0][2] == "-"
        ok = one_day_rows and delta_cell_dash and (not calculated) and ds == "진행 중"
        return ok, calculated, one_day_rows, delta_cell_dash

    ok_main, calc_main, one_row, dash = judge(rows, delta_state, delta_detail, two_state)

    # 보조(T05-05b): 내장 사본(EMBEDDED_RECORDS)까지 같은 1일치로 맞춘 HTML 사본 → 전일 대비 계산 로직 자체 확인
    html = open(os.path.join(HERE, "index.html"), encoding="utf-8").read()
    html_1 = re.sub(
        r"var EMBEDDED_RECORDS=\[.*?\];\s*var TYPES=",
        "var EMBEDDED_RECORDS=" + json.dumps(one["records"], ensure_ascii=False) + ";\n  var TYPES=",
        html, count=1, flags=re.S)
    html_rewritten = html_1 != html
    ok_b = None
    ev_b = None
    if html_rewritten:
        ctx2, page2 = open_page(browser, base, clock=DAY_TODAY, records_fixture=one,
                                mock_empty_rss=True, html_override=html_1)
        wait_collect_done(page2)
        rows2 = rows_of(page2)
        ds2 = txt(page2, "#checkDeltaState")
        dd2 = txt(page2, "#checkDeltaDetail")
        ts2 = txt(page2, "#checkTwoDaysState")
        ctx2.close()
        ok_b, calc_b, one_row_b, dash_b = judge(rows2, ds2, dd2, ts2)
        ev_b = {
            "how": "보조 검사(계산 로직 확인): EMBEDDED_RECORDS도 1일치로 맞춘 HTML 사본에서도 기록 1일이 "
                   "1행·'-'·'진행 중'으로 표시되는지 본다. 1차(03c0e38)에는 내장 EMBEDDED_RECORDS"
                   "(2026-12-26·2026-12-27 2일치)가 병합되어 1일 fixture가 2일치가 되어 이 보조 검사가 "
                   "필요했다. 수정본(cd2509a)에서는 jsonState가 ok일 때 내장 사본을 넣지 않아 본 검사 "
                   "T05-05만으로 1일 상태가 재현된다.",
            "record_rows": [[r[0], r[1], r[2]] for r in rows2],
            "checkDeltaState": ds2,
            "checkDeltaDetail": dd2,
            "checkTwoDaysState": ts2,
            "passed": ok_b,
        }

    # 보조(T05-05c, 회귀 확인): records.json을 읽지 못하면 내장 사본으로 되돌아가는지
    ctx3 = browser.new_context(viewport={"width": 1280, "height": 900})
    page3 = ctx3.new_page()
    page3.add_init_script(script=FETCH_INIT.replace("__MOCK_EMPTY__", "false"))
    page3.add_init_script(script=CLOCK_INIT.replace("__ISO__", json.dumps(DAY_TODAY)))
    page3.route("**/assets/records.json", lambda route: route.fulfill(status=404, body="not found"))
    page3.goto(base + "/index.html", wait_until="load")
    page3.wait_for_function(
        "() => { var t = document.getElementById('recordsJsonState').textContent;"
        " return t.indexOf('실제로 읽었습니다') >= 0 || t.indexOf('읽지 못했습니다') >= 0; }",
        timeout=10000)
    json_state_404 = txt(page3, "#recordsJsonState")
    rows_404 = rows_of(page3)
    ctx3.close()
    ok_c = ("읽지 못했습니다" in json_state_404 and "내장 사본" in json_state_404
            and len(rows_404) == 2
            and any(len(r) > 2 and r[0] == "2026-12-27" and r[2] == "+3건" for r in rows_404))
    ev_c = {
        "how": "records.json 응답을 HTTP 404로 가로채, 읽기 실패 시에는 내장 사본 2일치가 그대로 "
               "쓰이고 전일 대비가 계산되는지 확인한다(수정으로 인한 회귀 확인).",
        "recordsJsonState": json_state_404,
        "record_rows": [[r[0], r[1], r[2]] for r in rows_404],
        "passed": ok_c,
    }

    return {
        "passed": ok_main,
        "evidence": {
            "fixture": "records.json 1건(2026-12-27, 17건)만",
            "recordsJsonState": json_state,
            "record_rows": [[r[0], r[1], r[2]] for r in rows],
            "row_count": len(rows),
            "delta_cell_dash": dash,
            "checkDeltaState": delta_state,
            "checkDeltaDetail": delta_detail,
            "checkTwoDaysState": two_state,
            "delta_calculated": calc_main,
            "cause": ("내장 EMBEDDED_RECORDS(2026-12-26:14, 2026-12-27:17)가 병합되어 1일 fixture여도 2일치가 된다"
                      if not ok_main else None),
        },
        "sub_check_t05_05b": ev_b,
        "sub_check_t05_05c": ev_c,
    }


def check_t05_06(browser, base, real_records):
    """T05-06 수집 실패 → 마지막 정상값 유지 + STALE 표시. 페이지의 '실패 재현' 버튼(응답 지연)으로 재현."""
    ctx, page = open_page(browser, base, clock=DAY_TODAY)
    big_before = txt(page, "#bigCount")
    stale_before = page.evaluate("document.body.classList.contains('is-stale')")
    page.click('[data-fail="timeout"]')
    page.wait_for_function("() => document.body.classList.contains('is-stale')", timeout=5000)
    big_after = txt(page, "#bigCount")
    stamp = page.evaluate(
        "() => { var el = document.querySelector('.stale-stamp');"
        " var cs = getComputedStyle(el);"
        " return {text: el.innerText.trim(), display: cs.display, visibility: cs.visibility}; }")
    alert = txt(page, "#alertBar")
    alert_cls = page.get_attribute("#alertBar", "class") or ""
    status = txt(page, "#statusState")
    top = txt(page, "#collectStateTop")
    note = txt(page, "#todayNote")
    control = txt(page, "#controlStatus")
    last_good = txt(page, "#lastGoodAt")
    ctx.close()
    passed = (stale_before is False and big_after == big_before and big_before == "17"
              and stamp["text"] == "STALE" and stamp["display"] != "none"
              and "STALE" in alert and "마지막 정상값" in alert and "warn" in alert_cls
              and status == "STALE" and "수집 실패" in top
              and "수집에 실패했습니다" in note and "마지막 정상 수집값" in note)
    return {
        "passed": passed,
        "evidence": {
            "method": "페이지의 실패 재현 버튼(data-fail=timeout, 응답 지연) 클릭",
            "bigCount_before": big_before, "bigCount_after": big_after,
            "is_stale_before": stale_before,
            "stale_stamp": stamp,
            "alertBar": alert, "alertBar_class": alert_cls,
            "statusState": status, "collectStateTop": top,
            "todayNote": note, "controlStatus": control, "lastGoodAt": last_good,
        },
    }


def check_t05_07(browser, base, real_records):
    """T05-07 0건 정상 수집 → 없음 배지, 실패 문구 없음.
    날짜를 2026-12-28로 고정하고 빈 RSS 응답을 모의해 collect() 성공(0건) 경로를 실제로 통과시킨다."""
    ctx, page = open_page(browser, base, clock=DAY_NO_RECORD, mock_empty_rss=True)
    wait_collect_done(page)
    badge = txt(page, "#levelBadge")
    badge_cls = page.get_attribute("#levelBadge", "class") or ""
    big = txt(page, "#bigCount")
    note = txt(page, "#todayNote")
    note_fail_el = page.evaluate("document.querySelectorAll('#todayNote .fail-text').length")
    alert = txt(page, "#alertBar")
    alert_cls = page.get_attribute("#alertBar", "class") or ""
    status = txt(page, "#statusState")
    top = txt(page, "#collectStateTop")
    stale = page.evaluate("document.body.classList.contains('is-stale')")
    control = txt(page, "#controlStatus")
    records_state = txt(page, "#recordsJsonState")
    ctx.close()
    passed = (badge == "없음" and "none" in badge_cls and big == "0"
              and note_fail_el == 0 and "지난 24시간 침해 보도가 없습니다" in note
              and "warn" not in alert_cls and "수집 실패" not in alert and not stale
              and status == "OK" and top == "수집 정상")
    return {
        "passed": passed,
        "evidence": {
            "method": "시계 2026-12-28 고정 + 네 출처 RSS 빈 응답 모의 → collect() 성공(기사 0건) 경로",
            "levelBadge": badge, "levelBadge_class": badge_cls,
            "bigCount": big,
            "todayNote": note,
            "todayNote_fail_text_elements": note_fail_el,
            "todayNote_contains_negation_word": ("실패" in note),
            "alertBar": alert, "alertBar_class": alert_cls,
            "statusState": status, "collectStateTop": top,
            "is_stale": stale, "controlStatus": control, "recordsJsonState": records_state,
        },
    }


def check_t05_08(browser, base, real_records):
    """T05-08 과거 기록 → '핵심 3건 중 침해' 기준 지표명 표시(오늘 기록 지표와 구분)."""
    ctx, page = open_page(browser, base, clock=DAY_TODAY)
    trend_text = txt(page, "#trend")
    compare_past = txt(page, "#comparePast")
    compare_today = txt(page, "#compareToday")
    labels = page.evaluate(
        "() => Array.from(document.querySelectorAll('.metric-compare .mc-label')).map(e => e.innerText.trim())")
    past_headers = page.locator("#pastBody .past-head .pc").count()
    past_header_texts = page.evaluate(
        "() => Array.from(document.querySelectorAll('#pastBody .past-head .pc')).map(e => e.innerText.trim())")
    past_days = page.locator("#pastBody .past-day").count()
    chart_note = txt(page, "#chartNote")
    past_note = txt(page, "#pastSection .zone-head .note")
    ctx.close()
    passed = ("데일리 브리핑 핵심 3건 중 침해 건수" in trend_text
              and "과거 기록 지표" in trend_text
              and re.match(r"^핵심 3건 중 침해 \d+건$", compare_past) is not None
              and "오늘 기록 지표" in labels[0] and any("과거 기록 지표" in l for l in labels[1:])
              and past_days == 10 and past_headers == 10
              and all("핵심 3건 중 침해" in t for t in past_header_texts)
              and "핵심 3건 중 침해 건수" in chart_note
              and "실제 기록과 분리" in past_note)
    return {
        "passed": passed,
        "evidence": {
            "metric_compare_labels": labels,
            "compareToday": compare_today,
            "comparePast": compare_past,
            "past_day_count": past_days,
            "past_metric_header_count": past_headers,
            "past_metric_header_sample": past_header_texts[:2] + past_header_texts[-1:],
            "trend_lede_has_metric_name": "데일리 브리핑 핵심 3건 중 침해 건수" in trend_text,
            "chartNote_has_metric_name": "핵심 3건 중 침해 건수" in chart_note,
            "past_section_note": past_note,
        },
    }


def check_t05_09(browser, base, real_records):
    """T05-09 합성 fixture → 실제 기록과 분리 표시."""
    ctx, page = open_page(browser, base, clock=DAY_TODAY)
    banner = txt(page, "#fixtureSection .fixture-banner")
    fx_state0 = txt(page, "#fixtureState")
    rows_before = page.locator("#logBody tr").count()
    log_before = page.evaluate("document.getElementById('logBody').innerHTML")
    page.click("#fxRecoverSeq")
    fx_state1 = txt(page, "#fixtureState")
    fx_log_n = page.locator("#fixtureLog li").count()
    page.click("#fxReset")
    fx_state2 = txt(page, "#fixtureState")
    fx_log_n2 = page.locator("#fixtureLog li").count()
    rows_after = page.locator("#logBody tr").count()
    log_after = page.evaluate("document.getElementById('logBody').innerHTML")
    table_text = txt(page, "#logBody")
    local_state = txt(page, "#localState")
    ctx.close()
    passed = ("합성 시험 전용 영역입니다" in banner
              and "실제 건수와 다릅니다" in banner
              and "실제 기록과 완전히 분리" in banner
              and "합성 상태, 단위 pt" in fx_state0
              and "120pt" in fx_state1 and "단위 pt" in fx_state1
              and fx_log_n == 8 and fx_log_n2 == 9
              and "값 없음" in fx_state2
              and log_before == log_after and rows_before == rows_after == 2
              and "pt" not in table_text and "합성" not in table_text)
    return {
        "passed": passed,
        "evidence": {
            "fixture_banner_has_separation_notice": ("실제 기록과 완전히 분리" in banner),
            "fixtureState_before": fx_state0,
            "fixtureState_after_recoverSeq": fx_state1,
            "fixtureState_after_reset": fx_state2,
            "fixtureLog_count_after_recoverSeq": fx_log_n,
            "fixtureLog_count_after_reset": fx_log_n2,
            "record_table_rows_before_after": [rows_before, rows_after],
            "record_table_unchanged": (log_before == log_after),
            "record_table_contains_pt_or_synthetic": ("pt" in table_text or "합성" in table_text),
            "localState": local_state,
        },
    }


def check_t05_10(browser, base, real_records):
    """T05-10 모바일 390px → 가로 오버플로 없음."""
    ctx, page = open_page(browser, base, clock=DAY_TODAY, viewport={"width": 390, "height": 844})
    page.wait_for_timeout(300)
    m = page.evaluate("""() => {
      var vw = window.innerWidth;
      var out = [];
      document.querySelectorAll('body *').forEach(function(e){
        var r = e.getBoundingClientRect();
        if (r.width > 0 && r.right > vw + 1 && getComputedStyle(e).position !== 'fixed') {
          out.push({tag:e.tagName, id:e.id||'', cls:(typeof e.className==='string'?e.className:'').slice(0,60),
                    right:Math.round(r.right), w:Math.round(r.width)});
        }
      });
      return {vw: vw,
              innerWidth: window.innerWidth,
              docScrollWidth: document.documentElement.scrollWidth,
              docClientWidth: document.documentElement.clientWidth,
              bodyScrollWidth: document.body.scrollWidth,
              offenderCount: out.length,
              offenders: out.slice(0,6)};
    }""")
    ctx.close()
    passed = (m["docScrollWidth"] <= m["vw"]) and (m["bodyScrollWidth"] <= m["vw"])
    return {
        "passed": passed,
        "evidence": m,
    }


# ---------------------------------------------------------------- 실행
def run_all(browser, base, real_records):
    results = {}
    errors = []

    def run(cid, fn, *a):
        t0 = time.time()
        try:
            r = fn(browser, base, real_records)
        except Exception as e:  # 실행 오류는 검사 실패와 구분해 기록한다
            errors.append({"check": cid, "error": "%s: %s" % (type(e).__name__, e)})
            r = {"passed": False, "error": "%s: %s" % (type(e).__name__, e), "evidence": {}}
        r["elapsed_s"] = round(time.time() - t0, 2)
        results[cid] = r

    run("T05-01", check_t05_01)
    t0 = time.time()
    try:
        r2303 = check_t05_02_03(browser, base, real_records)
        results["T05-02"] = dict(r2303["t05_02"], elapsed_s=round(time.time() - t0, 2))
        results["T05-03"] = dict(r2303["t05_03"], elapsed_s=round(time.time() - t0, 2))
    except Exception as e:
        errors.append({"check": "T05-02/03", "error": "%s: %s" % (type(e).__name__, e)})
        for cid in ("T05-02", "T05-03"):
            results[cid] = {"passed": False, "error": "%s: %s" % (type(e).__name__, e), "evidence": {}}
    run("T05-04", check_t05_04)
    run("T05-05", check_t05_05)
    run("T05-06", check_t05_06)
    run("T05-07", check_t05_07)
    run("T05-08", check_t05_08)
    run("T05-09", check_t05_09)
    run("T05-10", check_t05_10)
    return results, errors


def live_check(real_records):
    out = {}

    def get(url):
        req = urllib.request.Request(url, headers={"User-Agent": "t05-ai-b-check"})
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read().decode("utf-8", "replace")

    try:
        st, body = get(LIVE_PAGE)
        out["page"] = {"url": LIVE_PAGE, "status": st,
                       "has_ai_a_notice_branch": ("오늘 기록은 아직 없습니다" in body),
                       "has_t05_05_fix": (LIVE_PAGE_FIX_MARK in body),
                       "bytes": len(body.encode("utf-8"))}
    except Exception as e:
        out["page"] = {"url": LIVE_PAGE, "error": str(e)}
    try:
        st, body = get(LIVE_RECORDS)
        live_rec = json.loads(body)
        out["records"] = {"url": LIVE_RECORDS, "status": st,
                          "records_equal_repo": live_rec == real_records,
                          "record_dates": [r["record_date"] for r in live_rec.get("records", [])],
                          "values": [r["normalized_value"] for r in live_rec.get("records", [])]}
    except Exception as e:
        out["records"] = {"url": LIVE_RECORDS, "error": str(e)}
    for key, url in (("report_md", LIVE_REPORT_MD), ("report_html", LIVE_REPORT_HTML)):
        try:
            st, body = get(url)
            out[key] = {"url": url, "status": st, "bytes": len(body.encode("utf-8")),
                        "has_title": ("T05 AI B" in body),
                        "has_rerun_result": (LIVE_REPORT_RERUN_MARK in body
                                             and LIVE_REPORT_PASS_MARK in body)}
        except Exception as e:
            out[key] = {"url": url, "error": str(e)}
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=os.path.join(HERE, "t05-results.json"))
    ap.add_argument("--live", action="store_true", help="공개 주소 확인을 추가로 실행")
    ap.add_argument("--headed", action="store_true")
    args = ap.parse_args()

    started = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
    real_records = json.load(open(os.path.join(HERE, "assets", "records.json"), encoding="utf-8"))
    try:
        head = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=REPO).decode().strip()
    except Exception:
        head = None

    srv, port = start_local_server(HERE)
    base = "http://127.0.0.1:%d" % port
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=not args.headed)
            results, errors = run_all(browser, base, real_records)
            browser.close()
    finally:
        srv.shutdown()

    checks = []
    for cid, inp, exp in CHECK_TABLE:
        r = results.get(cid, {"passed": False, "error": "not run", "evidence": {}})
        item = {"id": cid, "input": inp, "expect": exp, "passed": bool(r.get("passed")),
                "elapsed_s": r.get("elapsed_s"), "evidence": r.get("evidence", {})}
        if r.get("error"):
            item["error"] = r["error"]
        if r.get("sub_check_t05_05b"):
            item["sub_check_t05_05b"] = r["sub_check_t05_05b"]
        if r.get("sub_check_t05_05c"):
            item["sub_check_t05_05c"] = r["sub_check_t05_05c"]
        checks.append(item)

    passed_n = sum(1 for c in checks if c["passed"])
    out = {
        "title": "T05 AI B 검사 결과",
        "target_commit": head,
        "handoff_commit": HANDOFF_COMMIT,
        "generated_at": started.isoformat(timespec="seconds"),
        "script": "monitor/t05_checks.py",
        "runtime": "python playwright chromium headless, local 127.0.0.1 server, external fetch stubbed",
        "checks": checks,
        "summary": {"total": len(checks), "passed": passed_n, "failed": len(checks) - passed_n,
                    "execution_errors": errors},
    }
    if args.live:
        out["live"] = live_check(real_records)

    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)

    print("T05 AI B 검사 결과 (대상 커밋 %s)" % head)
    for c in checks:
        print("  %s %s | 입력: %s | 기대: %s%s" % (
            "PASS" if c["passed"] else "FAIL", c["id"], c["input"], c["expect"],
            ("  [오류: " + c["error"] + "]") if c.get("error") else ""))
    print("  통과 %d / %d, 실행 오류 %d" % (passed_n, len(checks), len(errors)))
    if args.live:
        print("  공개 확인:", json.dumps(out["live"], ensure_ascii=False))
    print("  결과 파일:", args.out)


if __name__ == "__main__":
    main()
