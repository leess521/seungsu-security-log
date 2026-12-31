// ALEPH T06 카테고리 퀴즈 복습 · Cloudflare Workers + D1
// 로그인 없음. /api/ 밖 경로는 정적 파일(ASSETS)로 넘긴다.
// 최초 계획(initial_*)은 INSERT 때만 쓰고, 이후 어떤 경로로도 바꾸지 않는다.

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
});
const fail = (message, status = 400) => json({ error: message }, status);

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const bad = (message) => { throw new HttpError(400, message); };

const uid = () => crypto.randomUUID();
const nowIso = () => new Date().toISOString();
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const clean = (v, max = 500) => typeof v === "string" ? v.trim().slice(0, max) : "";
const isInt = (v) => Number.isInteger(v);

// 기록 날짜는 Asia/Seoul 새벽 4시를 경계로 한다.
// 새벽 4시 전 기록은 전날 기록으로 쌓인다.
const DAY_BOUNDARY_MS = 4 * 60 * 60 * 1000;
const kstDate = (ms) => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit"
}).format(new Date(ms - DAY_BOUNDARY_MS));

function parseJsonColumn(text, fallback) {
  try {
    const v = JSON.parse(text);
    return v === null || v === undefined ? fallback : v;
  } catch { return fallback; }
}

async function readBody(request) {
  try { return await request.json(); }
  catch { bad("JSON 본문이 필요합니다."); }
}

// ---------- 행 -> 프론트 형태 ----------

const planFromRow = (r) => ({
  id: r.id, title: r.title, cat: r.cat, count: r.count, target: r.target,
  note: r.note || "",
  initial: { title: r.initial_title, cat: r.initial_cat, count: r.initial_count, target: r.initial_target }
});

const setFromRow = (r) => {
  const s = {
    id: r.id, planId: r.plan_id, title: r.title, cat: r.cat,
    ids: parseJsonColumn(r.item_ids, []), status: r.status, created: r.created_ms
  };
  if (r.fixed_key) s.fixedKey = r.fixed_key;
  return s;
};

const recordFromRow = (r) => ({
  id: r.id, setId: r.set_id, planId: r.plan_id,
  title: r.title_snapshot, cat: r.cat_snapshot,
  startedAt: r.started_at_ms, finishedAt: r.finished_at_ms,
  durationSec: r.duration_sec, correct: r.correct, total: r.total,
  wrongIds: parseJsonColumn(r.wrong_ids, []),
  answers: parseJsonColumn(r.answers, {}),
  blocked: parseJsonColumn(r.blocked, [])
});

const todoFromRow = (r) => ({
  id: r.id, done: r.done === 1, doneAt: r.done_at_ms,
  checks: parseJsonColumn(r.checks, {})
});

const reviewFromRow = (r) => ({
  id: r.id, planId: r.plan_id, improvement: r.improvement,
  carriedToPlanId: r.carried_to_plan_id, createdAt: r.created_at
});

// ---------- 상태 조립 ----------

async function loadState(db) {
  const [plans, sets, records, progress, todos, todoRecords, appState] = await Promise.all([
    db.prepare("SELECT * FROM plans ORDER BY created_at ASC, id ASC").all(),
    db.prepare("SELECT * FROM review_sets ORDER BY created_ms DESC, id ASC").all(),
    db.prepare("SELECT * FROM records WHERE status = 'active' ORDER BY finished_at_ms DESC, id ASC").all(),
    db.prepare("SELECT * FROM set_progress").all(),
    db.prepare("SELECT * FROM exercise_todos ORDER BY sort ASC, id ASC").all(),
    db.prepare("SELECT * FROM todo_records ORDER BY finished_at_ms DESC, id ASC").all(),
    db.prepare("SELECT key, value FROM app_state").all()
  ]);
  if (!plans.results.length) return null;

  const planList = plans.results.map(planFromRow);
  const setList = sets.results.map(setFromRow);
  const kv = Object.fromEntries(appState.results.map(r => [r.key, r.value]));

  const planId = planList.some(p => p.id === kv.planId) ? kv.planId : planList[0].id;
  let setId = setList.some(s => s.id === kv.setId) ? kv.setId : null;
  if (!setId) {
    const first = setList.find(s => s.planId === planId) || setList[0];
    setId = first ? first.id : null;
  }

  const progressMap = {};
  for (const r of progress.results) {
    progressMap[r.set_id] = {
      idx: r.idx,
      answers: parseJsonColumn(r.answers, {}),
      blocked: parseJsonColumn(r.blocked, []),
      startedAt: r.started_at_ms,
      flipped: r.flipped === 1
    };
  }

  // 타이머 상태와 중간 그만둔 기록은 app_state에 JSON으로 둔다.
  const stretchTimer = parseJsonColumn(kv.stretchTimer, null);
  const quizTimers = parseJsonColumn(kv.quizTimers, {});
  const todoSessions = parseJsonColumn(kv.todoSessions, []);
  // 완료 기록의 걸린 시간(스트레칭 600초 등)도 app_state에 id별로 둔다.
  const todoDurations = parseJsonColumn(kv.todoDurations, {});

  return {
    plans: planList,
    sets: setList,
    records: records.results.map(recordFromRow),
    progress: progressMap,
    planId,
    setId,
    todos: todos.results.map(todoFromRow),
    todoRecords: todoRecords.results.map(r => ({
      id: r.id, todoId: r.todo_id, title: r.title_snapshot, finishedAt: r.finished_at_ms,
      ...(isInt(todoDurations[r.id]) ? { durationSec: todoDurations[r.id] } : {})
    })),
    todoSessions: Array.isArray(todoSessions) ? todoSessions : [],
    quizTimers: isObj(quizTimers) ? quizTimers : {},
    stretchTimer: isObj(stretchTimer) ? stretchTimer : null
  };
}

// ---------- 입력 검증 ----------

function checkPlanFields(src, label) {
  if (!isObj(src)) bad(`${label} 형식이 올바르지 않습니다.`);
  const title = clean(src.title, 200);
  const cat = clean(src.cat, 100);
  if (!title) bad(`${label} 제목이 필요합니다.`);
  if (!cat) bad(`${label} 카테고리가 필요합니다.`);
  if (!isInt(src.count) || src.count <= 0 || src.count > 10000) bad(`${label} 개수는 1 이상의 정수여야 합니다.`);
  if (!isInt(src.target) || src.target < 0 || src.target > 100) bad(`${label} 목표는 0에서 100 사이의 정수여야 합니다.`);
  return { title, cat, count: src.count, target: src.target };
}

function checkId(v, label) {
  const id = typeof v === "string" ? v.trim() : "";
  if (!id || id.length > 200) bad(`${label} id가 필요합니다.`);
  return id;
}

function checkMs(v, label, { nullable = false } = {}) {
  if (v === null || v === undefined) {
    if (nullable) return null;
    bad(`${label} 시각이 필요합니다.`);
  }
  if (!isInt(v) || v < 0) bad(`${label} 시각이 올바르지 않습니다.`);
  return v;
}

function checkAnswers(v, label) {
  if (v === undefined) return {};
  if (!isObj(v)) bad(`${label} answers 형식이 올바르지 않습니다.`);
  for (const val of Object.values(v)) {
    if (!isInt(val)) bad(`${label} answers 값은 정수여야 합니다.`);
  }
  return v;
}

function checkBlocked(v, label) {
  if (v === undefined) return [];
  if (!Array.isArray(v)) bad(`${label} blocked 형식이 올바르지 않습니다.`);
  return v;
}

function checkIdArray(v, label) {
  if (!Array.isArray(v)) bad(`${label} ids는 배열이어야 합니다.`);
  for (const item of v) {
    if (typeof item !== "string" && !isInt(item)) bad(`${label} ids 항목이 올바르지 않습니다.`);
  }
  return v;
}

function noDuplicateIds(list, label) {
  const seen = new Set();
  for (const item of list) {
    if (seen.has(item.id)) bad(`${label} id가 중복됐습니다: ${item.id}`);
    seen.add(item.id);
  }
}

// 상태 객체를 검증하고 정규화한다. 틀리면 HttpError(400).
function validateState(input) {
  const state = isObj(input) && isObj(input.state) ? input.state : input;
  if (!isObj(state)) bad("상태 객체가 필요합니다.");
  if (!Array.isArray(state.plans) || !state.plans.length) bad("계획이 하나 이상 필요합니다.");
  for (const key of ["sets", "records", "todos", "todoRecords"]) {
    if (state[key] !== undefined && !Array.isArray(state[key])) bad(`${key}는 배열이어야 합니다.`);
  }
  if (state.progress !== undefined && !isObj(state.progress)) bad("progress는 객체여야 합니다.");

  const plans = state.plans.map((p, i) => {
    if (!isObj(p)) bad(`계획 ${i + 1} 형식이 올바르지 않습니다.`);
    const fields = checkPlanFields(p, "계획");
    const initial = p.initial === undefined ? { ...fields } : checkPlanFields(p.initial, "최초 계획");
    if (p.note !== undefined && typeof p.note !== "string") bad("계획 note는 문자열이어야 합니다.");
    return { id: checkId(p.id, "계획"), ...fields, note: clean(p.note || "", 1000), initial };
  });
  noDuplicateIds(plans, "계획");
  const planIds = new Set(plans.map(p => p.id));

  const sets = (state.sets || []).map((s) => {
    if (!isObj(s)) bad("세트 형식이 올바르지 않습니다.");
    const planId = checkId(s.planId, "세트 계획");
    if (!planIds.has(planId)) bad(`세트가 없는 계획을 가리킵니다: ${planId}`);
    const title = clean(s.title, 200);
    const cat = clean(s.cat, 100);
    if (!title) bad("세트 제목이 필요합니다.");
    if (!cat) bad("세트 카테고리가 필요합니다.");
    const status = s.status === undefined ? "todo" : s.status;
    if (!["todo", "doing", "done"].includes(status)) bad("세트 status가 올바르지 않습니다.");
    return {
      id: checkId(s.id, "세트"), planId, title, cat,
      ids: checkIdArray(s.ids === undefined ? [] : s.ids, "세트"),
      status,
      fixedKey: typeof s.fixedKey === "string" && s.fixedKey ? s.fixedKey.slice(0, 200) : null,
      created: s.created === undefined ? Date.now() : checkMs(s.created, "세트 생성")
    };
  });
  noDuplicateIds(sets, "세트");
  const setById = new Map(sets.map(s => [s.id, s]));

  const records = (state.records || []).map((r) => {
    if (!isObj(r)) bad("기록 형식이 올바르지 않습니다.");
    const setId = r.setId === null || r.setId === undefined ? null : checkId(r.setId, "기록 세트");
    const planId = r.planId === null || r.planId === undefined ? null : checkId(r.planId, "기록 계획");
    const set = setId ? setById.get(setId) : null;
    const title = clean(r.title, 200) || (set ? set.title : "");
    const cat = clean(r.cat, 100) || (set ? set.cat : "");
    if (!title || !cat) bad("기록 제목과 카테고리 스냅샷이 필요합니다.");
    const startedAt = checkMs(r.startedAt, "기록 시작");
    const finishedAt = checkMs(r.finishedAt, "기록 종료");
    const durationSec = r.durationSec === undefined
      ? Math.max(0, Math.round((finishedAt - startedAt) / 1000)) : r.durationSec;
    if (!isInt(durationSec) || durationSec < 0) bad("기록 durationSec가 올바르지 않습니다.");
    const correct = r.correct === undefined ? 0 : r.correct;
    const total = r.total === undefined ? 0 : r.total;
    if (!isInt(correct) || correct < 0 || !isInt(total) || total < 0) bad("기록 correct와 total이 올바르지 않습니다.");
    if (correct > total) bad("기록 correct가 total보다 클 수 없습니다.");
    return {
      id: checkId(r.id, "기록"),
      // 사라진 세트와 계획은 NULL로 넣고 스냅샷은 유지한다.
      setId: setId && setById.has(setId) ? setId : null,
      planId: planId && planIds.has(planId) ? planId : null,
      title, cat, startedAt, finishedAt, durationSec, correct, total,
      wrongIds: checkIdArray(r.wrongIds === undefined ? [] : r.wrongIds, "기록 wrongIds"),
      answers: checkAnswers(r.answers, "기록"),
      blocked: checkBlocked(r.blocked, "기록")
    };
  });
  noDuplicateIds(records, "기록");

  // 삭제된 세트의 진행 상태가 남아 있을 수 있어 없는 세트 항목은 버린다.
  const progress = {};
  for (const [setId, pr] of Object.entries(state.progress || {})) {
    if (!setById.has(setId)) continue;
    if (!isObj(pr)) bad("progress 항목 형식이 올바르지 않습니다.");
    const idx = pr.idx === undefined ? 0 : pr.idx;
    if (!isInt(idx) || idx < 0) bad("progress idx가 올바르지 않습니다.");
    progress[setId] = {
      idx,
      answers: checkAnswers(pr.answers, "progress"),
      blocked: checkBlocked(pr.blocked, "progress"),
      startedAt: checkMs(pr.startedAt, "progress 시작", { nullable: true }),
      flipped: pr.flipped === true
    };
  }

  const todos = (state.todos || []).map((t) => {
    if (!isObj(t)) bad("운동 할 일 형식이 올바르지 않습니다.");
    if (t.checks !== undefined && !isObj(t.checks)) bad("운동 checks 형식이 올바르지 않습니다.");
    const checks = {};
    for (const [k, v] of Object.entries(t.checks || {})) checks[k] = v === true;
    const done = t.done === true || t.done === 1;
    let doneAt = checkMs(t.doneAt, "운동 완료", { nullable: true });
    if (done && doneAt === null) doneAt = Date.now();
    if (!done) doneAt = null;
    return {
      id: checkId(t.id, "운동 할 일"), done, doneAt, checks,
      title: typeof t.title === "string" && t.title.trim() ? clean(t.title, 200) : null,
      sort: isInt(t.sort) ? t.sort : null
    };
  });
  noDuplicateIds(todos, "운동 할 일");

  const todoRecords = (state.todoRecords || []).map((r) => {
    if (!isObj(r)) bad("운동 기록 형식이 올바르지 않습니다.");
    const todoId = checkId(r.todoId, "운동 기록 할 일");
    const title = clean(r.title, 200);
    if (!title) bad("운동 기록 제목 스냅샷이 필요합니다.");
    const durationSec = r.durationSec === undefined ? null : r.durationSec;
    if (durationSec !== null && (!isInt(durationSec) || durationSec < 0 || durationSec > 86400)) {
      bad("운동 기록 durationSec가 올바르지 않습니다.");
    }
    return {
      id: checkId(r.id, "운동 기록"), todoId, title,
      finishedAt: checkMs(r.finishedAt, "운동 기록 종료"), durationSec
    };
  });
  noDuplicateIds(todoRecords, "운동 기록");

  // 중간에 그만둔 운동 기록. 완료 기록과 달리 같은 날 여러 건을 허용한다.
  if (state.todoSessions !== undefined && !Array.isArray(state.todoSessions)) bad("todoSessions는 배열이어야 합니다.");
  const todoSessions = (state.todoSessions || []).map((r) => {
    if (!isObj(r)) bad("중간 기록 형식이 올바르지 않습니다.");
    const title = clean(r.title, 200);
    if (!title) bad("중간 기록 제목 스냅샷이 필요합니다.");
    if (!isInt(r.durationSec) || r.durationSec < 0 || r.durationSec > 86400) bad("중간 기록 durationSec가 올바르지 않습니다.");
    return {
      id: checkId(r.id, "중간 기록"), todoId: checkId(r.todoId, "중간 기록 할 일"), title,
      finishedAt: checkMs(r.finishedAt, "중간 기록 종료"),
      durationSec: r.durationSec, completed: false
    };
  });
  noDuplicateIds(todoSessions, "중간 기록");

  // 복습 경과 타이머. 사라진 세트 항목은 버린다.
  if (state.quizTimers !== undefined && !isObj(state.quizTimers)) bad("quizTimers는 객체여야 합니다.");
  const quizTimers = {};
  for (const [setId, t] of Object.entries(state.quizTimers || {})) {
    if (!setById.has(setId)) continue;
    if (!isObj(t)) bad("quizTimers 항목 형식이 올바르지 않습니다.");
    const elapsedSec = t.elapsedSec === undefined ? 0 : t.elapsedSec;
    if (typeof elapsedSec !== "number" || !Number.isFinite(elapsedSec) || elapsedSec < 0 || elapsedSec > 86400) {
      bad("quizTimers elapsedSec가 올바르지 않습니다.");
    }
    quizTimers[setId] = {
      elapsedSec,
      runningSince: checkMs(t.runningSince, "복습 타이머 시작", { nullable: true }),
      paused: t.paused === true,
      startedAt: checkMs(t.startedAt, "복습 타이머 최초 시작", { nullable: true })
    };
  }

  // 아침 스트레칭 10분 카운트다운 상태.
  let stretchTimer = null;
  if (state.stretchTimer !== undefined && state.stretchTimer !== null) {
    const t = state.stretchTimer;
    if (!isObj(t)) bad("stretchTimer 형식이 올바르지 않습니다.");
    if (!["idle", "running", "paused"].includes(t.status)) bad("stretchTimer status가 올바르지 않습니다.");
    const elapsedSec = t.elapsedSec === undefined ? 0 : t.elapsedSec;
    if (typeof elapsedSec !== "number" || !Number.isFinite(elapsedSec) || elapsedSec < 0 || elapsedSec > 600) {
      bad("stretchTimer elapsedSec가 올바르지 않습니다.");
    }
    stretchTimer = {
      status: t.status, targetSec: 600, elapsedSec,
      runningSince: t.status === "running"
        ? checkMs(t.runningSince, "스트레칭 타이머 시작") : null,
      startedAt: checkMs(t.startedAt, "스트레칭 타이머 최초 시작", { nullable: true })
    };
  }

  const planId = planIds.has(state.planId) ? state.planId : plans[0].id;
  let setId = setById.has(state.setId) ? state.setId : null;
  if (!setId) {
    const first = sets.find(s => s.planId === planId) || sets[0];
    setId = first ? first.id : null;
  }

  return { plans, sets, records, progress, planId, setId, todos, todoRecords, todoSessions, quizTimers, stretchTimer };
}

// ---------- 상태 저장 ----------

const KNOWN_TODO_TITLES = {
  jiujitsu: "주짓수 수업 듣기", assist: "보조운동", stretch: "아침 스트레칭 10분"
};

async function saveState(db, input) {
  const s = validateState(input);

  // 기존 행의 최초 계획과 다르면 거부한다. initial_*는 INSERT 때만 쓴다.
  const existing = await db.prepare(
    "SELECT id, initial_title, initial_cat, initial_count, initial_target FROM plans"
  ).all();
  const existingById = new Map(existing.results.map(r => [r.id, r]));
  for (const p of s.plans) {
    const row = existingById.get(p.id);
    if (row && (row.initial_title !== p.initial.title || row.initial_cat !== p.initial.cat ||
        row.initial_count !== p.initial.count || row.initial_target !== p.initial.target)) {
      throw new HttpError(409, `최초 계획은 바꿀 수 없습니다: ${p.id}`);
    }
  }

  const ts = nowIso();
  const planPlaceholders = s.plans.map(() => "?").join(",");
  const stmts = [
    // 전체 교체 대상부터 비운다. 기록은 아래에서 스냅샷째 다시 넣는다.
    db.prepare("DELETE FROM set_progress"),
    db.prepare("DELETE FROM records"),
    db.prepare("DELETE FROM review_sets"),
    db.prepare("DELETE FROM todo_records"),
    // 사라진 계획 삭제. 남은 기록과 회고는 FK의 SET NULL로 스냅샷만 남는다.
    db.prepare(`DELETE FROM plans WHERE id NOT IN (${planPlaceholders})`)
      .bind(...s.plans.map(p => p.id))
  ];

  for (const p of s.plans) {
    stmts.push(db.prepare(
      `INSERT INTO plans (id, title, cat, count, target, note,
         initial_title, initial_cat, initial_count, initial_target, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title, cat = excluded.cat, count = excluded.count,
         target = excluded.target, note = excluded.note, updated_at = excluded.updated_at`
    ).bind(p.id, p.title, p.cat, p.count, p.target, p.note,
      p.initial.title, p.initial.cat, p.initial.count, p.initial.target, ts, ts));
  }

  for (const set of s.sets) {
    stmts.push(db.prepare(
      `INSERT INTO review_sets (id, plan_id, title, cat, item_ids, status, fixed_key, created_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(set.id, set.planId, set.title, set.cat, JSON.stringify(set.ids),
      set.status, set.fixedKey, set.created));
  }

  for (const [setId, pr] of Object.entries(s.progress)) {
    stmts.push(db.prepare(
      `INSERT INTO set_progress (set_id, idx, answers, blocked, started_at_ms, flipped)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).bind(setId, pr.idx, JSON.stringify(pr.answers), JSON.stringify(pr.blocked),
      pr.startedAt, pr.flipped ? 1 : 0));
  }

  for (const r of s.records) {
    // 같은 세트 활성 기록이 둘이면 부분 유니크 인덱스가 batch 전체를 거부한다.
    stmts.push(db.prepare(
      `INSERT INTO records (id, set_id, plan_id, title_snapshot, cat_snapshot,
         started_at_ms, finished_at_ms, duration_sec, correct, total,
         wrong_ids, answers, blocked, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`
    ).bind(r.id, r.setId, r.planId, r.title, r.cat, r.startedAt, r.finishedAt,
      r.durationSec, r.correct, r.total, JSON.stringify(r.wrongIds),
      JSON.stringify(r.answers), JSON.stringify(r.blocked)));
  }

  for (const t of s.todos) {
    stmts.push(db.prepare(
      `INSERT INTO exercise_todos (id, title, done, done_at_ms, checks, sort)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title = COALESCE(?, exercise_todos.title),
         done = excluded.done, done_at_ms = excluded.done_at_ms,
         checks = excluded.checks,
         sort = COALESCE(?, exercise_todos.sort)`
    ).bind(t.id, t.title || KNOWN_TODO_TITLES[t.id] || t.id, t.done ? 1 : 0,
      t.doneAt, JSON.stringify(t.checks), t.sort === null ? 0 : t.sort,
      t.title, t.sort));
  }

  for (const r of s.todoRecords) {
    // 같은 할 일 같은 기록일(Asia/Seoul 새벽 4시 경계) 기록은 유니크 제약으로 한 건만 남긴다.
    stmts.push(db.prepare(
      `INSERT OR IGNORE INTO todo_records (id, todo_id, title_snapshot, finished_at_ms, record_date)
       VALUES (?, ?, ?, ?, ?)`
    ).bind(r.id, r.todoId, r.title, r.finishedAt, kstDate(r.finishedAt)));
  }

  for (const p of s.plans) {
    if (!p.note) continue;
    // 계획 note를 개선점으로 남기되 같은 이월 대상과 내용이면 중복으로 넣지 않는다.
    stmts.push(db.prepare(
      `INSERT INTO reviews (id, plan_id, improvement, carried_to_plan_id, created_at)
       SELECT ?, ?, ?, ?, ?
       WHERE NOT EXISTS (
         SELECT 1 FROM reviews WHERE carried_to_plan_id = ? AND improvement = ?
       )`
    ).bind(uid(), p.id, p.note, p.id, ts, p.id, p.note));
  }

  const todoDurations = {};
  for (const r of s.todoRecords) if (r.durationSec !== null) todoDurations[r.id] = r.durationSec;
  stmts.push(db.prepare(
    `INSERT INTO app_state (key, value) VALUES
       ('planId', ?), ('setId', ?), ('stretchTimer', ?),
       ('quizTimers', ?), ('todoSessions', ?), ('todoDurations', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).bind(s.planId, s.setId || "",
    JSON.stringify(s.stretchTimer), JSON.stringify(s.quizTimers),
    JSON.stringify(s.todoSessions), JSON.stringify(todoDurations)));

  try {
    await db.batch(stmts);
  } catch (e) {
    if (/unique/i.test(String(e && e.message || e))) {
      throw new HttpError(409, "같은 세트의 완료 기록이 중복됐습니다.");
    }
    throw e;
  }
  return loadState(db);
}

// ---------- 개별 CRUD ----------

async function getPlanRow(db, id) {
  return db.prepare("SELECT * FROM plans WHERE id = ?").bind(id).first();
}
async function getSetRow(db, id) {
  return db.prepare("SELECT * FROM review_sets WHERE id = ?").bind(id).first();
}

async function createPlan(db, body) {
  if (!isObj(body)) bad("JSON 본문이 필요합니다.");
  const fields = checkPlanFields(body, "계획");
  const initial = body.initial === undefined ? { ...fields } : checkPlanFields(body.initial, "최초 계획");
  if (body.note !== undefined && typeof body.note !== "string") bad("계획 note는 문자열이어야 합니다.");
  const id = body.id === undefined ? uid() : checkId(body.id, "계획");
  const ts = nowIso();
  try {
    await db.prepare(
      `INSERT INTO plans (id, title, cat, count, target, note,
         initial_title, initial_cat, initial_count, initial_target, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(id, fields.title, fields.cat, fields.count, fields.target,
      clean(body.note || "", 1000),
      initial.title, initial.cat, initial.count, initial.target, ts, ts).run();
  } catch (e) {
    if (/unique/i.test(String(e && e.message || e))) throw new HttpError(409, "이미 있는 계획 id입니다.");
    throw e;
  }
  return json({ plan: planFromRow(await getPlanRow(db, id)) }, 201);
}

async function patchPlan(db, id, body) {
  if (!isObj(body)) bad("JSON 본문이 필요합니다.");
  if (Object.keys(body).some(k => k.startsWith("initial"))) {
    bad("최초 계획(initial)은 수정할 수 없습니다.");
  }
  const updates = {};
  if (body.title !== undefined) {
    updates.title = clean(body.title, 200);
    if (!updates.title) bad("계획 제목이 필요합니다.");
  }
  if (body.cat !== undefined) {
    updates.cat = clean(body.cat, 100);
    if (!updates.cat) bad("계획 카테고리가 필요합니다.");
  }
  if (body.count !== undefined) {
    if (!isInt(body.count) || body.count <= 0 || body.count > 10000) bad("계획 개수는 1 이상의 정수여야 합니다.");
    updates.count = body.count;
  }
  if (body.target !== undefined) {
    if (!isInt(body.target) || body.target < 0 || body.target > 100) bad("계획 목표는 0에서 100 사이의 정수여야 합니다.");
    updates.target = body.target;
  }
  if (body.note !== undefined) {
    if (typeof body.note !== "string") bad("계획 note는 문자열이어야 합니다.");
    updates.note = clean(body.note, 1000);
  }
  const entries = Object.entries(updates);
  if (!entries.length) bad("수정할 값이 없습니다.");
  if (!(await getPlanRow(db, id))) throw new HttpError(404, "계획을 찾을 수 없습니다.");
  await db.prepare(
    `UPDATE plans SET ${entries.map(([k]) => `${k} = ?`).join(", ")}, updated_at = ? WHERE id = ?`
  ).bind(...entries.map(([, v]) => v), nowIso(), id).run();
  return json({ plan: planFromRow(await getPlanRow(db, id)) });
}

async function deletePlan(db, id) {
  if (!(await getPlanRow(db, id))) throw new HttpError(404, "계획을 찾을 수 없습니다.");
  // FK 설정과 무관하게 기록과 회고는 스냅샷으로 남기고 연결만 끊는다.
  await db.batch([
    db.prepare("UPDATE records SET plan_id = NULL WHERE plan_id = ?").bind(id),
    db.prepare("UPDATE records SET set_id = NULL WHERE set_id IN (SELECT id FROM review_sets WHERE plan_id = ?)").bind(id),
    db.prepare("UPDATE reviews SET plan_id = NULL WHERE plan_id = ?").bind(id),
    db.prepare("UPDATE reviews SET carried_to_plan_id = NULL WHERE carried_to_plan_id = ?").bind(id),
    db.prepare("DELETE FROM set_progress WHERE set_id IN (SELECT id FROM review_sets WHERE plan_id = ?)").bind(id),
    db.prepare("DELETE FROM review_sets WHERE plan_id = ?").bind(id),
    db.prepare("DELETE FROM plans WHERE id = ?").bind(id)
  ]);
  return json({ ok: true });
}

async function listSets(db, url) {
  const q = clean(url.searchParams.get("q") || "", 100);
  const status = url.searchParams.get("status") || "all";
  const sort = url.searchParams.get("sort") || "created";
  const planId = url.searchParams.get("planId") || "";
  if (!["all", "todo", "doing", "done"].includes(status)) bad("status 값이 올바르지 않습니다.");
  const order = {
    created: "created_ms DESC, id ASC",
    title: "title COLLATE NOCASE ASC, created_ms DESC",
    cat: "cat ASC, created_ms DESC",
    count: "json_array_length(item_ids) DESC, created_ms DESC"
  }[sort];
  if (!order) bad("sort 값이 올바르지 않습니다. created, title, cat, count 중 하나여야 합니다.");

  let sql = "SELECT * FROM review_sets WHERE 1 = 1";
  const args = [];
  if (planId) { sql += " AND plan_id = ?"; args.push(planId); }
  if (status !== "all") { sql += " AND status = ?"; args.push(status); }
  if (q) {
    sql += " AND (title LIKE ? ESCAPE '\\' OR cat LIKE ? ESCAPE '\\')";
    const like = "%" + q.replace(/[\\%_]/g, "\\$&") + "%";
    args.push(like, like);
  }
  const r = await db.prepare(`${sql} ORDER BY ${order}`).bind(...args).all();
  return json({ sets: r.results.map(setFromRow) });
}

async function completeSet(db, id, body) {
  const set = await getSetRow(db, id);
  if (!set) throw new HttpError(404, "세트를 찾을 수 없습니다.");
  const b = isObj(body) ? body : {};
  const progress = await db.prepare("SELECT * FROM set_progress WHERE set_id = ?").bind(id).first();

  const finishedAt = b.finishedAt === undefined ? Date.now() : checkMs(b.finishedAt, "기록 종료");
  const startedAt = b.startedAt === undefined
    ? (progress && progress.started_at_ms ? progress.started_at_ms : finishedAt)
    : checkMs(b.startedAt, "기록 시작");
  const durationSec = b.durationSec === undefined
    ? Math.max(0, Math.round((finishedAt - startedAt) / 1000)) : b.durationSec;
  if (!isInt(durationSec) || durationSec < 0) bad("durationSec가 올바르지 않습니다.");
  const ids = parseJsonColumn(set.item_ids, []);
  const total = b.total === undefined ? ids.length : b.total;
  const correct = b.correct === undefined ? 0 : b.correct;
  if (!isInt(correct) || correct < 0 || !isInt(total) || total < 0) bad("correct와 total이 올바르지 않습니다.");
  if (correct > total) bad("correct가 total보다 클 수 없습니다.");
  const wrongIds = checkIdArray(b.wrongIds === undefined ? [] : b.wrongIds, "wrongIds");
  const answers = b.answers === undefined
    ? (progress ? parseJsonColumn(progress.answers, {}) : {}) : checkAnswers(b.answers, "기록");
  const blocked = b.blocked === undefined
    ? (progress ? parseJsonColumn(progress.blocked, []) : []) : checkBlocked(b.blocked, "기록");
  const recordId = b.id === undefined ? uid() : checkId(b.id, "기록");

  let results;
  try {
    results = await db.batch([
      // 아직 done이 아닐 때만 기록을 넣는다. 이미 done이면 0건이라 기록이 생기지 않는다.
      db.prepare(
        `INSERT INTO records (id, set_id, plan_id, title_snapshot, cat_snapshot,
           started_at_ms, finished_at_ms, duration_sec, correct, total,
           wrong_ids, answers, blocked, status)
         SELECT ?, id, plan_id, title, cat, ?, ?, ?, ?, ?, ?, ?, ?, 'active'
         FROM review_sets WHERE id = ? AND status != 'done'`
      ).bind(recordId, startedAt, finishedAt, durationSec, correct, total,
        JSON.stringify(wrongIds), JSON.stringify(answers), JSON.stringify(blocked), id),
      db.prepare("UPDATE review_sets SET status = 'done' WHERE id = ? AND status != 'done'").bind(id)
    ]);
  } catch (e) {
    if (/unique/i.test(String(e && e.message || e))) {
      throw new HttpError(409, "이미 완료 기록이 있는 세트입니다.");
    }
    throw e;
  }
  if (!results[0].meta.changes || !results[1].meta.changes) {
    throw new HttpError(409, "이미 완료된 세트입니다. 완료 기록은 하나만 남습니다.");
  }
  const record = await db.prepare("SELECT * FROM records WHERE id = ?").bind(recordId).first();
  return json({ set: setFromRow(await getSetRow(db, id)), record: recordFromRow(record) });
}

async function patchTodo(db, id, body) {
  if (!isObj(body)) bad("JSON 본문이 필요합니다.");
  const row = await db.prepare("SELECT * FROM exercise_todos WHERE id = ?").bind(id).first();
  if (!row) throw new HttpError(404, "운동 할 일을 찾을 수 없습니다.");

  const updates = {};
  if (body.title !== undefined) {
    updates.title = clean(body.title, 200);
    if (!updates.title) bad("운동 할 일 제목이 필요합니다.");
  }
  if (body.checks !== undefined) {
    if (!isObj(body.checks)) bad("checks 형식이 올바르지 않습니다.");
    const merged = { ...parseJsonColumn(row.checks, {}) };
    for (const [k, v] of Object.entries(body.checks)) merged[k] = v === true;
    updates.checks = JSON.stringify(merged);
  }
  let finishedAt = null;
  if (body.done !== undefined) {
    if (typeof body.done !== "boolean" && body.done !== 0 && body.done !== 1) bad("done은 참 또는 거짓이어야 합니다.");
    const done = body.done === true || body.done === 1;
    updates.done = done ? 1 : 0;
    if (done) {
      finishedAt = body.doneAt === undefined || body.doneAt === null
        ? Date.now() : checkMs(body.doneAt, "운동 완료");
      updates.done_at_ms = finishedAt;
    } else {
      updates.done_at_ms = null;
    }
  } else if (body.doneAt !== undefined) {
    updates.done_at_ms = checkMs(body.doneAt, "운동 완료", { nullable: true });
  }
  const entries = Object.entries(updates);
  if (!entries.length) bad("수정할 값이 없습니다.");

  const stmts = [
    db.prepare(`UPDATE exercise_todos SET ${entries.map(([k]) => `${k} = ?`).join(", ")} WHERE id = ?`)
      .bind(...entries.map(([, v]) => v), id)
  ];
  if (finishedAt !== null) {
    // 완료 시 그날 기록을 남긴다. 같은 날 중복은 유니크 제약으로 막는다.
    stmts.push(db.prepare(
      `INSERT OR IGNORE INTO todo_records (id, todo_id, title_snapshot, finished_at_ms, record_date)
       SELECT ?, id, title, ?, ? FROM exercise_todos WHERE id = ? AND done = 1`
    ).bind(uid(), finishedAt, kstDate(finishedAt), id));
  }
  await db.batch(stmts);
  const updated = await db.prepare("SELECT * FROM exercise_todos WHERE id = ?").bind(id).first();
  return json({ todo: { ...todoFromRow(updated), title: updated.title } });
}

async function createReview(db, body) {
  if (!isObj(body)) bad("JSON 본문이 필요합니다.");
  const improvement = clean(body.improvement, 1000);
  if (!improvement) bad("개선점이 필요합니다.");
  const planId = body.planId === null || body.planId === undefined ? null : checkId(body.planId, "회고 계획");
  const carriedToPlanId = body.carriedToPlanId === null || body.carriedToPlanId === undefined
    ? null : checkId(body.carriedToPlanId, "이월 계획");
  if (planId && !(await getPlanRow(db, planId))) bad(`없는 계획입니다: ${planId}`);
  if (carriedToPlanId && !(await getPlanRow(db, carriedToPlanId))) bad(`없는 계획입니다: ${carriedToPlanId}`);
  const id = body.id === undefined ? uid() : checkId(body.id, "회고");
  try {
    await db.prepare(
      "INSERT INTO reviews (id, plan_id, improvement, carried_to_plan_id, created_at) VALUES (?, ?, ?, ?, ?)"
    ).bind(id, planId, improvement, carriedToPlanId, nowIso()).run();
  } catch (e) {
    if (/unique/i.test(String(e && e.message || e))) throw new HttpError(409, "이미 있는 회고 id입니다.");
    throw e;
  }
  const row = await db.prepare("SELECT * FROM reviews WHERE id = ?").bind(id).first();
  return json({ review: reviewFromRow(row) }, 201);
}

// ---------- 라우팅 ----------

async function handleApi(request, env) {
  const db = env.DB;
  if (!db) return fail("D1 바인딩 DB가 설정되지 않았습니다.", 500);
  const url = new URL(request.url);
  const parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent); // ["api", ...]
  const method = request.method;
  const seg = parts[1];

  try {
    if (seg === "state" && parts.length === 2) {
      if (method === "GET") return json({ state: await loadState(db) });
      if (method === "PUT") return json({ ok: true, state: await saveState(db, await readBody(request)) });
      return fail("지원하지 않는 메서드입니다.", 405);
    }

    if (seg === "export" && parts.length === 2) {
      if (method !== "GET") return fail("지원하지 않는 메서드입니다.", 405);
      const state = await loadState(db);
      return json(state === null ? { state: null } : state, 200, {
        "content-disposition": `attachment; filename="t06-plan-do-see-${kstDate(Date.now())}.json"`
      });
    }

    if (seg === "import" && parts.length === 2) {
      if (method !== "POST") return fail("지원하지 않는 메서드입니다.", 405);
      return json({ ok: true, state: await saveState(db, await readBody(request)) });
    }

    if (seg === "plans" && parts.length === 2) {
      if (method === "GET") {
        const r = await db.prepare("SELECT * FROM plans ORDER BY created_at ASC, id ASC").all();
        return json({ plans: r.results.map(planFromRow) });
      }
      if (method === "POST") return await createPlan(db, await readBody(request));
      return fail("지원하지 않는 메서드입니다.", 405);
    }

    if (seg === "plans" && parts.length === 3) {
      const id = parts[2];
      if (method === "PATCH") return await patchPlan(db, id, await readBody(request));
      if (method === "DELETE") return await deletePlan(db, id);
      return fail("지원하지 않는 메서드입니다.", 405);
    }

    if (seg === "sets" && parts.length === 2) {
      if (method === "GET") return await listSets(db, url);
      return fail("지원하지 않는 메서드입니다.", 405);
    }

    if (seg === "sets" && parts.length === 3) {
      const id = parts[2];
      if (method === "PATCH") {
        const body = await readBody(request);
        if (!isObj(body)) bad("JSON 본문이 필요합니다.");
        const title = clean(body.title, 200);
        if (!title) bad("세트 이름이 필요합니다.");
        const r = await db.prepare("UPDATE review_sets SET title = ? WHERE id = ?").bind(title, id).run();
        if (!r.meta.changes) throw new HttpError(404, "세트를 찾을 수 없습니다.");
        return json({ set: setFromRow(await getSetRow(db, id)) });
      }
      if (method === "DELETE") {
        if (!(await getSetRow(db, id))) throw new HttpError(404, "세트를 찾을 수 없습니다.");
        await db.batch([
          db.prepare("UPDATE records SET set_id = NULL WHERE set_id = ?").bind(id),
          db.prepare("DELETE FROM set_progress WHERE set_id = ?").bind(id),
          db.prepare("DELETE FROM review_sets WHERE id = ?").bind(id)
        ]);
        return json({ ok: true });
      }
      return fail("지원하지 않는 메서드입니다.", 405);
    }

    if (seg === "sets" && parts.length === 4 && parts[3] === "complete") {
      if (method !== "POST") return fail("지원하지 않는 메서드입니다.", 405);
      let body = {};
      const text = await request.text();
      if (text.trim()) {
        try { body = JSON.parse(text); } catch { bad("JSON 본문이 올바르지 않습니다."); }
      }
      return await completeSet(db, parts[2], body);
    }

    if (seg === "records" && parts.length === 2) {
      if (method !== "GET") return fail("지원하지 않는 메서드입니다.", 405);
      let sql = "SELECT * FROM records WHERE status = 'active'";
      const args = [];
      const planId = url.searchParams.get("planId");
      const setId = url.searchParams.get("setId");
      if (planId) { sql += " AND plan_id = ?"; args.push(planId); }
      if (setId) { sql += " AND set_id = ?"; args.push(setId); }
      const r = await db.prepare(`${sql} ORDER BY finished_at_ms DESC, id ASC`).bind(...args).all();
      return json({ records: r.results.map(recordFromRow) });
    }

    if (seg === "todos" && parts.length === 2) {
      if (method !== "GET") return fail("지원하지 않는 메서드입니다.", 405);
      const r = await db.prepare("SELECT * FROM exercise_todos ORDER BY sort ASC, id ASC").all();
      return json({ todos: r.results.map(row => ({ ...todoFromRow(row), title: row.title })) });
    }

    if (seg === "todos" && parts.length === 3) {
      if (method !== "PATCH") return fail("지원하지 않는 메서드입니다.", 405);
      return await patchTodo(db, parts[2], await readBody(request));
    }

    if (seg === "reviews" && parts.length === 2) {
      if (method === "GET") {
        const r = await db.prepare("SELECT * FROM reviews ORDER BY created_at DESC, id ASC").all();
        return json({ reviews: r.results.map(reviewFromRow) });
      }
      if (method === "POST") return await createReview(db, await readBody(request));
      return fail("지원하지 않는 메서드입니다.", 405);
    }

    return fail("지원하지 않는 API 경로입니다.", 404);
  } catch (e) {
    if (e instanceof HttpError) return fail(e.message, e.status);
    console.error(e);
    return fail("서버 오류가 발생했습니다.", 500);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      return handleApi(request, env);
    }
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return fail("찾을 수 없습니다.", 404);
  }
};
