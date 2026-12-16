(function () {
  const STORAGE_KEY_POSTS = "seungsu_security_log_posts_v1";

  // GitHub 자동 연동 설정
  const GITHUB_OWNER = "leess521";
  const GITHUB_REPO = "seungsu-security-log";
  const GITHUB_BRANCH = "main";
  const GITHUB_DATA_FILE = "posts.js";

  // 토큰, 관리자 모드 키는 예전 연동 버전과 같은 이름을 써서,
  // 브라우저에 남아 있는 토큰이 있으면 그대로 다시 연결됩니다.
  const TOKEN_KEY = "seungsu_archive_github_token_v1";
  const ADMIN_KEY = "seungsu_archive_admin_mode_v1";
  const ADMIN_SINCE_KEY = "seungsu_archive_admin_since_v1";
  const PHOTO_KEY = "seungsu_archive_profile_photo_v1";
  const ADMIN_TIMEOUT_MS = 30 * 60 * 1000;
  let adminTimer = null;

  let posts = loadPosts();
  let currentWeek = "all";
  let searchQuery = "";
  let activePostId = null;
  let editingPostId = null;
  let isAdminMode = false;
  let allStrengthsExpanded = true;

  function clonePosts(list) {
    return JSON.parse(JSON.stringify(list));
  }

  function sortPosts(list) {
    return list.sort(function (a, b) {
      if (Number(b.week) !== Number(a.week)) return Number(b.week) - Number(a.week);
      return String(b.date || "").localeCompare(String(a.date || ""));
    });
  }

  function postsSignature(list) {
    return JSON.stringify((list || []).map(function (p) { return [p.id, p.week, p.date, p.title, p.correct, p.total]; }));
  }

  function loadPosts() {
    const initial = sortPosts(clonePosts(Array.isArray(window.INITIAL_POSTS) ? window.INITIAL_POSTS : []));
    try {
      const raw = localStorage.getItem(STORAGE_KEY_POSTS);
      if (raw) {
        const parsed = JSON.parse(raw);
        // 새 형식: { savedAt, baseSignature, posts }
        if (parsed && Array.isArray(parsed.posts)) {
          if (parsed.baseSignature === postsSignature(initial)) return sortPosts(parsed.posts);
          // 서버 데이터가 바뀐 뒤에는 오래된 로컬본이 최신 글을 가리지 않게 폐기합니다.
          localStorage.removeItem(STORAGE_KEY_POSTS);
          return initial;
        }
        // 예전 형식 배열은 서버본과 다르면 오래된 임시본으로 보고 폐기합니다.
        if (Array.isArray(parsed) && postsSignature(parsed) === postsSignature(initial)) return sortPosts(parsed);
        localStorage.removeItem(STORAGE_KEY_POSTS);
      }
    } catch (e) {}
    return initial;
  }

  function savePostsLocally() {
    try {
      const initial = Array.isArray(window.INITIAL_POSTS) ? window.INITIAL_POSTS : [];
      localStorage.setItem(STORAGE_KEY_POSTS, JSON.stringify({
        savedAt: new Date().toISOString(),
        baseSignature: postsSignature(initial),
        posts: posts
      }));
    } catch (e) {}
  }

  function clearLocalPosts() {
    try {
      localStorage.removeItem(STORAGE_KEY_POSTS);
    } catch (e) {}
  }

  function todayLocal() {
    const now = new Date();
    const pad = function (n) { return String(n).padStart(2, "0"); };
    return now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
  }

  function switchTab(nextTab) {
    const isArchive = nextTab === "archive";
    const proBtn = document.getElementById("tab-prologue-btn");
    const arcBtn = document.getElementById("tab-archive-btn");
    const proSection = document.getElementById("prologue-section");
    const arcSection = document.getElementById("archive-section");

    if (proBtn) {
      proBtn.classList.toggle("is-active", !isArchive);
      proBtn.setAttribute("aria-selected", String(!isArchive));
    }
    if (arcBtn) {
      arcBtn.classList.toggle("is-active", isArchive);
      arcBtn.setAttribute("aria-selected", String(isArchive));
    }
    if (proSection) proSection.hidden = isArchive;
    if (arcSection) arcSection.hidden = !isArchive;
    document.querySelectorAll(".archive-only").forEach(function (el) {
      el.hidden = !isArchive;
    });
  }

  function showListView() {
    const postsSec = document.getElementById("posts-section");
    const readerSec = document.getElementById("reader-section");
    const editorSec = document.getElementById("editor-section");
    const wasReader = readerSec && !readerSec.hidden;
    if (postsSec) postsSec.hidden = false;
    if (readerSec) readerSec.hidden = true;
    if (editorSec) editorSec.hidden = true;
    if (wasReader && activePostId) {
      const btn = document.querySelector('[data-post-id="' + activePostId + '"] .post-open-btn');
      if (btn) btn.focus({ preventScroll: true });
    }
  }

  function updateStats() {
    let sumCorrect = 0;
    let sumTotal = 0;
    posts.forEach(function (post) {
      const c = Number(post.correct);
      const t = Number(post.total);
      if (Number.isFinite(c) && Number.isFinite(t) && t > 0) {
        sumCorrect += c;
        sumTotal += t;
      }
    });

    const avgEl = document.getElementById("avg-accuracy");
    const totalQEl = document.getElementById("total-questions");
    const totalPEl = document.getElementById("total-posts");
    if (avgEl) avgEl.textContent = (sumTotal > 0 ? ((sumCorrect / sumTotal) * 100).toFixed(1) : "0.0") + "%";
    if (totalQEl) totalQEl.textContent = sumCorrect + " / " + sumTotal;
    if (totalPEl) totalPEl.textContent = posts.length + "건";
    const proAccEl = document.getElementById("prologue-accuracy");
    const proTotalEl = document.getElementById("prologue-total");
    if (proAccEl) proAccEl.textContent = (sumTotal > 0 ? ((sumCorrect / sumTotal) * 100).toFixed(1) : "0.0") + "%";
    if (proTotalEl) proTotalEl.textContent = sumCorrect + " / " + sumTotal;
  }

  function renderCategories() {
    const listEl = document.getElementById("category-list");
    if (!listEl) return;

    const counts = {};
    posts.forEach(function (post) {
      const w = Number(post.week);
      if (Number.isFinite(w)) counts[w] = (counts[w] || 0) + 1;
    });

    const weeks = new Set([1, 2, 3, 4, 5, 6]);
    Object.keys(counts).forEach(function (w) { weeks.add(Number(w)); });
    const sortedWeeks = Array.from(weeks).sort(function (a, b) { return a - b; });

    const items = [{ key: "all", label: "전체보기", count: posts.length }].concat(
      sortedWeeks.map(function (w) {
        return { key: String(w), label: w + "주차", count: counts[w] || 0 };
      })
    );

    listEl.innerHTML = "";
    items.forEach(function (item) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "category-btn" + (currentWeek === item.key ? " active" : "");

      const labelSpan = document.createElement("span");
      labelSpan.textContent = item.label;
      const countSpan = document.createElement("span");
      countSpan.textContent = String(item.count);

      btn.appendChild(labelSpan);
      btn.appendChild(countSpan);
      btn.addEventListener("click", function () {
        currentWeek = item.key;
        switchTab("archive");
        showListView();
        renderCategories();
        renderPosts();
      });

      li.appendChild(btn);
      listEl.appendChild(li);
    });
  }

  function appendPostBadges(container, post) {
    const weekBadge = document.createElement("span");
    weekBadge.className = "cat-badge";
    weekBadge.textContent = post.week + "주차";
    container.appendChild(weekBadge);
    if (post.topic) {
      const subBadge = document.createElement("span");
      subBadge.className = "subtopic-badge";
      subBadge.textContent = post.topic;
      container.appendChild(subBadge);
    }
    if (Number(post.total) > 0) {
      const pct = ((Number(post.correct) / Number(post.total)) * 100).toFixed(1);
      const scoreBadge = document.createElement("span");
      scoreBadge.className = "score-badge";
      scoreBadge.textContent = "성취도 " + post.correct + "/" + post.total + " (" + pct + "%)";
      container.appendChild(scoreBadge);
    }
  }

  function postMetaText(post) {
    const parts = [post.week + "주차"];
    if (post.topic) parts.push(post.topic);
    if (Number(post.total) > 0) {
      const pct = ((Number(post.correct) / Number(post.total)) * 100).toFixed(1);
      parts.push("성취도 " + post.correct + "/" + post.total + " (" + pct + "%)");
    }
    return parts.join(" / ");
  }

  function renderPosts() {
    const container = document.getElementById("posts-container");
    const headingEl = document.getElementById("board-heading");
    const countEl = document.getElementById("post-count-text");
    if (!container) return;

    if (headingEl) headingEl.textContent = currentWeek === "all" ? "전체보기" : currentWeek + "주차 학습 기록";

    const q = searchQuery.trim().toLowerCase();
    const filtered = posts.filter(function (post) {
      if (currentWeek !== "all" && String(post.week) !== String(currentWeek)) return false;
      if (!q) return true;
      const bodyText = Array.isArray(post.content) ? post.content.join(" ") : (post.content || "");
      const hay = [post.title || "", post.summary || "", post.topic || "", bodyText].join(" ").toLowerCase();
      return hay.includes(q);
    });

    if (countEl) countEl.textContent = filtered.length + "개의 글";
    container.innerHTML = "";

    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "조건에 맞는 학습 기록이 없습니다.";
      container.appendChild(empty);
      return;
    }

    filtered.forEach(function (post) {
      const card = document.createElement("article");
      card.className = "post-card";
      card.dataset.postId = post.id;

      const meta = document.createElement("div");
      meta.className = "post-meta";
      appendPostBadges(meta, post);
      const metaRight = document.createElement("span");
      metaRight.className = "date-badge";
      metaRight.textContent = post.date || "";
      meta.appendChild(metaRight);

      const title = document.createElement("h3");
      title.className = "post-title";
      const openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "post-open-btn";
      openBtn.textContent = post.title;
      openBtn.addEventListener("click", function () { openPostReader(post.id); });
      title.appendChild(openBtn);

      const summary = document.createElement("p");
      summary.className = "post-summary";
      summary.textContent = post.summary || "";

      card.appendChild(meta);
      card.appendChild(title);
      card.appendChild(summary);

      container.appendChild(card);
    });
  }

  function renderAll() {
    updateStats();
    renderCategories();
    renderPosts();
  }

  function openPostReader(postId) {
    const target = posts.find(function (p) { return p.id === postId; });
    if (!target) return;
    activePostId = target.id;
    switchTab("archive");

    const postsSec = document.getElementById("posts-section");
    const readerSec = document.getElementById("reader-section");
    const editorSec = document.getElementById("editor-section");
    if (postsSec) postsSec.hidden = true;
    if (editorSec) editorSec.hidden = true;
    if (readerSec) readerSec.hidden = false;

    const metaEl = document.getElementById("reader-meta");
    const dateEl = document.getElementById("reader-date");
    const titleEl = document.getElementById("reader-title");
    const bodyEl = document.getElementById("reader-body");
    if (metaEl) { metaEl.innerHTML = ""; appendPostBadges(metaEl, target); }
    if (dateEl) dateEl.textContent = target.date || "";
    if (titleEl) titleEl.textContent = target.title;
    if (bodyEl) {
      bodyEl.innerHTML = "";
      const paragraphs = Array.isArray(target.content) ? target.content : [target.content || ""];
      paragraphs.forEach(function (paragraph) {
        const p = document.createElement("p");
        p.textContent = paragraph;
        bodyEl.appendChild(p);
      });
    }

    if (readerSec) readerSec.scrollIntoView({ behavior: "smooth", block: "start" });
    if (titleEl) titleEl.focus({ preventScroll: true });
  }

  function openPostEditor(existingPost, mode) {
    if (!isAdminMode) {
      alert("관리자 모드에서만 글을 작성할 수 있습니다. 오른쪽 아래 🔑 버튼을 눌러 주세요.");
      return;
    }
    editingPostId = existingPost ? existingPost.id : null;
    switchTab("archive");

    const postsSec = document.getElementById("posts-section");
    const readerSec = document.getElementById("reader-section");
    const editorSec = document.getElementById("editor-section");
    const headingEl = document.getElementById("editor-heading");
    const statusEl = document.getElementById("editor-status");
    if (postsSec) postsSec.hidden = true;
    if (readerSec) readerSec.hidden = true;
    if (editorSec) editorSec.hidden = false;
    if (statusEl) statusEl.textContent = "";

    const maxWeek = posts.reduce(function (max, p) { return Math.max(max, Number(p.week) || 0); }, 0);
    const fields = {
      week: document.getElementById("post-week"),
      topic: document.getElementById("post-topic"),
      title: document.getElementById("post-title"),
      date: document.getElementById("post-date"),
      correct: document.getElementById("post-correct"),
      total: document.getElementById("post-total"),
      summary: document.getElementById("post-summary"),
      content: document.getElementById("post-content")
    };

    if (existingPost) {
      if (headingEl) headingEl.textContent = "학습 기록 수정";
      fields.week.value = String(existingPost.week || maxWeek || 1);
      fields.topic.value = existingPost.topic || "";
      fields.title.value = existingPost.title || "";
      fields.date.value = existingPost.date || todayLocal();
      fields.correct.value = String(existingPost.correct || 0);
      fields.total.value = String(existingPost.total || 0);
      fields.summary.value = existingPost.summary || "";
      fields.content.value = Array.isArray(existingPost.content)
        ? existingPost.content.join("\n\n")
        : (existingPost.content || "");
    } else {
      if (headingEl) headingEl.textContent = "새 학습 기록 작성";
      fields.week.value = currentWeek !== "all" ? String(currentWeek) : String(maxWeek + 1);
      fields.topic.value = "";
      fields.title.value = "";
      fields.date.value = todayLocal();
      fields.correct.value = "0";
      fields.total.value = "0";
      if (mode === "review") {
        if (headingEl) headingEl.textContent = "복습 기록 작성";
        fields.title.value = "[" + fields.week.value + "주차 복습] ";
        fields.summary.value = "복습 범위와 퀴즈 결과를 정리합니다.";
        fields.content.value = "복습한 핵심 개념을 정리합니다.\n\n틀린 문제와 오답 원인을 복기합니다.\n\n다음 복습에서 확인할 내용을 남깁니다.";
      } else {
        fields.summary.value = "";
        fields.content.value = "";
      }
    }

    if (editorSec) editorSec.scrollIntoView({ behavior: "smooth", block: "start" });
    if (headingEl) headingEl.focus({ preventScroll: true });
  }

  // GitHub API 자동 커밋
  function getGithubToken() {
    try {
      return localStorage.getItem(TOKEN_KEY) || "";
    } catch (e) {
      return "";
    }
  }

  function updateAutosaveBtnLabel() {
    const btn = document.getElementById("autosave-settings-btn");
    if (btn) btn.textContent = getGithubToken() ? "자동저장 연결됨" : "자동저장 설정";
  }

  function promptGithubToken() {
    if (!isAdminMode) return;
    const dialog = document.getElementById("token-dialog");
    const input = document.getElementById("token-input");
    const deleteBtn = document.getElementById("token-delete-btn");
    if (!dialog || !input || typeof dialog.showModal !== "function") return;
    input.value = "";
    if (deleteBtn) deleteBtn.hidden = !getGithubToken();
    dialog.showModal();
    input.focus();
  }

  function handleTokenDialogClose() {
    const dialog = document.getElementById("token-dialog");
    const input = document.getElementById("token-input");
    if (!dialog || !input) return;
    const action = dialog.returnValue;
    try {
      if (action === "save" && input.value.trim()) {
        localStorage.setItem(TOKEN_KEY, input.value.trim());
        alert("GitHub 자동저장이 연결되었습니다. 이제 글을 저장하면 자동으로 반영됩니다.");
      } else if (action === "delete") {
        localStorage.removeItem(TOKEN_KEY);
        alert("저장된 토큰을 삭제했습니다.");
      }
    } catch (e) {}
    input.value = "";
    updateAutosaveBtnLabel();
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    bytes.forEach(function (b) {
      binary += String.fromCharCode(b);
    });
    return btoa(binary);
  }

  async function pushPostsToGitHub(commitMessage) {
    const token = getGithubToken();
    if (!token) return { ok: false, reason: "no-token" };

    const fileContent = "window.INITIAL_POSTS = " + JSON.stringify(sortPosts(clonePosts(posts)), null, 2) + ";\n";
    const apiUrl =
      "https://api.github.com/repos/" + GITHUB_OWNER + "/" + GITHUB_REPO + "/contents/" + GITHUB_DATA_FILE;
    const headers = {
      Authorization: "Bearer " + token,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json"
    };

    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        const getRes = await fetch(apiUrl + "?ref=" + GITHUB_BRANCH + "&t=" + Date.now(), { headers: headers });
        if (!getRes.ok) return { ok: false, reason: "조회 실패 (" + getRes.status + ")" };
        const fileData = await getRes.json();

        const putRes = await fetch(apiUrl, {
          method: "PUT",
          headers: headers,
          body: JSON.stringify({
            message: commitMessage,
            content: utf8ToBase64(fileContent),
            sha: fileData.sha,
            branch: GITHUB_BRANCH
          })
        });

        if (putRes.ok) return { ok: true };
        // 다른 곳에서 먼저 수정된 경우 최신 sha로 한 번만 다시 시도합니다.
        if (putRes.status !== 409 || attempt === 1) {
          return { ok: false, reason: "저장 실패 (" + putRes.status + ")" };
        }
      }
      return { ok: false, reason: "저장 실패" };
    } catch (e) {
      return { ok: false, reason: "네트워크 오류" };
    }
  }

  async function syncAfterChange(commitMessage, statusEl) {
    if (statusEl) statusEl.textContent = "GitHub에 반영하는 중입니다...";
    const result = await pushPostsToGitHub(commitMessage);
    if (result.ok) {
      clearLocalPosts();
      return result;
    }
    savePostsLocally();
    return result;
  }

  async function handleSavePost(event) {
    event.preventDefault();
    if (!isAdminMode) return;

    const week = Number(document.getElementById("post-week").value) || 1;
    const topic = document.getElementById("post-topic").value.trim();
    const title = document.getElementById("post-title").value.trim();
    const date = document.getElementById("post-date").value || todayLocal();
    const correct = Math.max(0, Number(document.getElementById("post-correct").value) || 0);
    const total = Math.max(0, Number(document.getElementById("post-total").value) || 0);
    const summary = document.getElementById("post-summary").value.trim();
    const rawContent = document.getElementById("post-content").value.trim();
    const statusEl = document.getElementById("editor-status");
    const saveBtn = document.getElementById("save-post-btn");

    if (!title) {
      if (statusEl) statusEl.textContent = "제목을 입력해 주세요.";
      return;
    }
    if (total > 0 && correct > total) {
      if (statusEl) statusEl.textContent = "맞힌 수가 전체 문항보다 많을 수 없습니다.";
      return;
    }

    const contentArr = rawContent
      ? rawContent.split(/\n\s*\n/).map(function (s) { return s.trim(); }).filter(Boolean)
      : [];
    const isNew = !editingPostId;
    let savedPost;

    if (editingPostId) {
      posts = posts.map(function (p) {
        if (p.id !== editingPostId) return p;
        savedPost = Object.assign({}, p, {
          week: week, topic: topic, title: title, date: date,
          correct: correct, total: total, summary: summary, content: contentArr
        });
        return savedPost;
      });
    } else {
      const weekId = "week-" + week;
      savedPost = {
        id: posts.some(function (p) { return p.id === weekId; }) ? "post-" + Date.now() : weekId,
        week: week, topic: topic, title: title, date: date,
        correct: correct, total: total, summary: summary, content: contentArr
      };
      posts.unshift(savedPost);
      editingPostId = savedPost.id;
    }

    sortPosts(posts);
    savePostsLocally();
    renderAll();

    if (saveBtn) saveBtn.disabled = true;
    const result = await syncAfterChange((isNew ? "Add post: " : "Update post: ") + title, statusEl);
    if (saveBtn) saveBtn.disabled = false;

    if (result.ok) {
      if (statusEl) statusEl.textContent = "";
      showListView();
      alert("GitHub에 반영되었습니다. 홈페이지 배포까지 잠시 걸릴 수 있습니다.");
    } else if (result.reason === "no-token") {
      if (statusEl) statusEl.textContent = "이 브라우저에만 임시 저장되었습니다.";
      showListView();
      alert("토큰이 없어 이 브라우저에만 임시 저장되었습니다.\n상단 [자동저장 설정]에서 GitHub 토큰을 입력한 뒤 다시 저장하면 자동으로 반영됩니다.");
    } else {
      if (statusEl) {
        statusEl.textContent = "GitHub 반영에 실패했습니다 (" + result.reason + "). 이 브라우저에는 임시 저장되어 있으니 다시 저장해 보세요.";
      }
    }
  }

  async function handleDeletePost() {
    if (!isAdminMode || !activePostId) return;
    const target = posts.find(function (p) { return p.id === activePostId; });
    if (!target) return;
    if (!window.confirm("'" + target.title + "' 글을 삭제할까요?")) return;

    posts = posts.filter(function (p) { return p.id !== activePostId; });
    activePostId = null;
    savePostsLocally();
    renderAll();
    showListView();

    const result = await syncAfterChange("Delete post: " + target.title, null);
    if (result.ok) {
      alert("삭제가 GitHub에 반영되었습니다.");
    } else if (result.reason === "no-token") {
      alert("토큰이 없어 이 브라우저에서만 삭제되었습니다. 상단 [자동저장 설정]에서 토큰을 입력해 주세요.");
    } else {
      alert("GitHub 반영에 실패했습니다 (" + result.reason + "). 이 브라우저에는 삭제 상태가 임시 저장되어 있습니다.");
    }
  }

  function applyAdminMode(nextState) {
    isAdminMode = Boolean(nextState);
    document.querySelectorAll(".admin-only").forEach(function (el) {
      el.hidden = !isAdminMode;
    });
    const secretBtn = document.getElementById("secret-admin-btn");
    if (secretBtn) {
      secretBtn.setAttribute("aria-pressed", String(isAdminMode));
      secretBtn.title = isAdminMode ? "관리자 모드 활성" : "관리자 모드 전환";
    }
    updateAutosaveBtnLabel();
    try {
      localStorage.setItem(ADMIN_KEY, isAdminMode ? "1" : "0");
      if (isAdminMode) localStorage.setItem(ADMIN_SINCE_KEY, String(Date.now()));
      else localStorage.removeItem(ADMIN_SINCE_KEY);
    } catch (e) {}
    if (adminTimer) { clearTimeout(adminTimer); adminTimer = null; }
    if (isAdminMode) {
      adminTimer = setTimeout(function () { applyAdminMode(false); }, ADMIN_TIMEOUT_MS);
    }
    if (!isAdminMode) {
      const editorSec = document.getElementById("editor-section");
      if (editorSec && !editorSec.hidden) showListView();
    }
  }


  let currentMiniQuestion = null;
  let miniCorrectCount = 0;
  let miniAnswered = false;
  const recentMiniIds = [];

  function launchWidgetFireworks() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const widget = document.getElementById("mini-quiz-section");
    if (!widget) return;
    const oldCanvas = widget.querySelector(".quiz-firework-canvas");
    if (oldCanvas) oldCanvas.remove();
    const canvas = document.createElement("canvas");
    canvas.className = "quiz-firework-canvas";
    canvas.width = Math.max(widget.clientWidth, 120);
    canvas.height = Math.max(widget.clientHeight, 120);
    widget.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const colors = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#ec4899", "#eab308"];
    const particles = [];
    function burst(x, y) {
      for (let i = 0; i < 20; i++) {
        const angle = (Math.PI * 2 * i) / 20 + (Math.random() - 0.5) * 0.25;
        const speed = 1.1 + Math.random() * 2.8;
        particles.push({
          x: x, y: y,
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          alpha: 1, size: 2 + Math.random() * 2,
          color: colors[Math.floor(Math.random() * colors.length)],
          gravity: 0.08
        });
      }
    }
    burst(canvas.width * 0.3, canvas.height * 0.35);
    burst(canvas.width * 0.7, canvas.height * 0.35);
    let frame = 0;
    function step() {
      frame += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (frame === 10) burst(canvas.width * 0.5, canvas.height * 0.5);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy; p.vy += p.gravity; p.alpha -= 0.03;
        if (p.alpha <= 0) { particles.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (particles.length > 0 && frame < 70) requestAnimationFrame(step);
      else canvas.remove();
    }
    requestAnimationFrame(step);
  }

  function pickNextMiniQuestion() {
    const bank = Array.isArray(window.QUIZ_BANK_100) ? window.QUIZ_BANK_100 : [];
    const bodyEl = document.getElementById("mini-quiz-body");
    if (!bank.length || !bodyEl) return;
    let next = null;
    for (let tries = 0; tries < 20; tries++) {
      const candidate = bank[Math.floor(Math.random() * bank.length)];
      if (!recentMiniIds.includes(candidate.id)) { next = candidate; break; }
      next = candidate;
    }
    currentMiniQuestion = next;
    miniAnswered = false;
    recentMiniIds.push(next.id);
    if (recentMiniIds.length > 10) recentMiniIds.shift();

    const tagEl = document.getElementById("mini-quiz-tag");
    const fbEl = document.getElementById("mini-quiz-feedback");
    if (tagEl) tagEl.textContent = next.week + "주차 / #" + next.id;
    if (fbEl) fbEl.textContent = "";
    bodyEl.innerHTML = "";
    const qP = document.createElement("p");
    qP.className = "quiz-question";
    qP.textContent = next.q;
    bodyEl.appendChild(qP);
    const optsWrap = document.createElement("div");
    optsWrap.className = "quiz-options";
    next.opts.forEach(function (optText, optIdx) {
      const label = document.createElement("label");
      label.className = "quiz-opt-label";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "mini-quiz-choice";
      radio.value = String(optIdx);
      const span = document.createElement("span");
      span.textContent = (optIdx + 1) + ") " + optText;
      label.appendChild(radio);
      label.appendChild(span);
      optsWrap.appendChild(label);
    });
    bodyEl.appendChild(optsWrap);
  }

  function checkMiniQuestion() {
    if (!currentMiniQuestion || miniAnswered) return;
    const selected = document.querySelector('input[name="mini-quiz-choice"]:checked');
    const fbEl = document.getElementById("mini-quiz-feedback");
    const streakEl = document.getElementById("mini-quiz-streak");
    if (!fbEl) return;
    if (!selected) {
      fbEl.textContent = "보기를 하나 선택해 주세요.";
      return;
    }
    miniAnswered = true;
    const chosen = Number(selected.value);
    document.querySelectorAll(".quiz-opt-label").forEach(function (label, idx) {
      if (idx === currentMiniQuestion.ans) label.classList.add("is-correct");
      else if (idx === chosen) label.classList.add("is-wrong");
    });
    if (chosen === currentMiniQuestion.ans) {
      miniCorrectCount += 1;
      if (streakEl) streakEl.textContent = "정답 " + miniCorrectCount + "회";
      fbEl.textContent = "정답입니다. " + currentMiniQuestion.exp;
      launchWidgetFireworks();
    } else {
      fbEl.textContent =
        "오답입니다. 정답은 " + (currentMiniQuestion.ans + 1) + ") " +
        currentMiniQuestion.opts[currentMiniQuestion.ans] + "입니다. " + currentMiniQuestion.exp;
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    const proTabBtn = document.getElementById("tab-prologue-btn");
    const arcTabBtn = document.getElementById("tab-archive-btn");
    const openArchiveBtn = document.getElementById("open-archive-btn");
    if (proTabBtn) proTabBtn.addEventListener("click", function () { switchTab("prologue"); });
    if (arcTabBtn) arcTabBtn.addEventListener("click", function () { switchTab("archive"); });
    if (openArchiveBtn) openArchiveBtn.addEventListener("click", function () { switchTab("archive"); });

    const searchInput = document.getElementById("search-input");
    if (searchInput) {
      searchInput.addEventListener("input", function (e) {
        searchQuery = e.target.value || "";
        renderPosts();
      });
    }

    const strengthToggles = Array.from(document.querySelectorAll(".strength-toggle"));
    function setStrengthExpanded(toggle, expanded) {
      const body = document.getElementById(toggle.getAttribute("aria-controls"));
      toggle.setAttribute("aria-expanded", String(expanded));
      const arrow = toggle.querySelector('[aria-hidden="true"]');
      if (arrow) arrow.textContent = expanded ? "▲" : "▼";
      if (body) body.hidden = !expanded;
    }
    function syncToggleAll() {
      const toggleAllBtn = document.getElementById("toggle-all-strengths-btn");
      allStrengthsExpanded = strengthToggles.every(function (t) { return t.getAttribute("aria-expanded") === "true"; });
      if (toggleAllBtn) {
        toggleAllBtn.textContent = allStrengthsExpanded ? "전체 접기 ▲" : "전체 펼치기 ▼";
        toggleAllBtn.setAttribute("aria-expanded", String(allStrengthsExpanded));
      }
    }
    strengthToggles.forEach(function (toggle) {
      toggle.addEventListener("click", function () {
        setStrengthExpanded(toggle, toggle.getAttribute("aria-expanded") !== "true");
        syncToggleAll();
      });
    });
    const toggleAllBtn = document.getElementById("toggle-all-strengths-btn");
    if (toggleAllBtn) {
      toggleAllBtn.addEventListener("click", function () {
        const next = !allStrengthsExpanded;
        strengthToggles.forEach(function (toggle) { setStrengthExpanded(toggle, next); });
        syncToggleAll();
      });
    }

    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      const editorSec = document.getElementById("editor-section");
      const readerSec = document.getElementById("reader-section");
      if (editorSec && !editorSec.hidden) {
        if (window.confirm("작성 중인 내용을 닫을까요?")) showListView();
      } else if (readerSec && !readerSec.hidden) {
        showListView();
      }
    });

    const tokenDialog = document.getElementById("token-dialog");
    if (tokenDialog) tokenDialog.addEventListener("close", handleTokenDialogClose);

    const writeBtn = document.getElementById("write-post-btn");
    if (writeBtn) writeBtn.addEventListener("click", function () { openPostEditor(null); });
    const reviewWriteBtn = document.getElementById("review-write-btn");
    if (reviewWriteBtn) reviewWriteBtn.addEventListener("click", function () { openPostEditor(null, "review"); });

    const backBtn = document.getElementById("back-to-list-btn");
    if (backBtn) backBtn.addEventListener("click", showListView);

    const editPostBtn = document.getElementById("edit-post-btn");
    if (editPostBtn) {
      editPostBtn.addEventListener("click", function () {
        const target = posts.find(function (p) { return p.id === activePostId; });
        if (target) openPostEditor(target);
      });
    }

    const deletePostBtn = document.getElementById("delete-post-btn");
    if (deletePostBtn) deletePostBtn.addEventListener("click", handleDeletePost);

    const postForm = document.getElementById("post-form");
    if (postForm) postForm.addEventListener("submit", handleSavePost);

    const cancelEditorBtn = document.getElementById("cancel-editor-btn");
    if (cancelEditorBtn) cancelEditorBtn.addEventListener("click", showListView);

    const changePhotoBtn = document.getElementById("change-photo-btn");
    if (changePhotoBtn) {
      changePhotoBtn.addEventListener("click", function () {
        if (!isAdminMode) return;
        const img = document.getElementById("profile-img");
        if (!img) return;
        const nextSrc = window.prompt("프로필 이미지 경로를 입력하세요:", img.getAttribute("src") || "");
        if (nextSrc && nextSrc.trim()) {
          img.style.display = "";
          img.src = nextSrc.trim();
          try { localStorage.setItem(PHOTO_KEY, nextSrc.trim()); } catch (e) {}
        }
      });
    }

    const secretBtn = document.getElementById("secret-admin-btn");
    if (secretBtn) {
      secretBtn.addEventListener("click", function () {
        applyAdminMode(!isAdminMode);
      });
    }

    const autosaveBtn = document.getElementById("autosave-settings-btn");
    if (autosaveBtn) autosaveBtn.addEventListener("click", promptGithubToken);

    let adminSaved = false;
    try {
      const since = Number(localStorage.getItem(ADMIN_SINCE_KEY) || 0);
      adminSaved = localStorage.getItem(ADMIN_KEY) === "1" && since > 0 && (Date.now() - since) < ADMIN_TIMEOUT_MS;
    } catch (e) {}
    try {
      const savedPhoto = localStorage.getItem(PHOTO_KEY);
      const profileImg = document.getElementById("profile-img");
      if (savedPhoto && profileImg) profileImg.src = savedPhoto;
    } catch (e) {}
    applyAdminMode(adminSaved);
    const miniCheckBtn = document.getElementById("mini-quiz-check-btn");
    if (miniCheckBtn) miniCheckBtn.addEventListener("click", checkMiniQuestion);
    const miniNextBtn = document.getElementById("mini-quiz-next-btn");
    if (miniNextBtn) miniNextBtn.addEventListener("click", pickNextMiniQuestion);
    pickNextMiniQuestion();

    switchTab("prologue");
    renderAll();
  });
})();
