document.addEventListener("DOMContentLoaded", () => {
  const GITHUB_OWNER = "leess521";
  const GITHUB_REPO = "seungsu-security-log";
  const GITHUB_BRANCH = "main";
  const GITHUB_DATA_FILE = "posts.js";

  const STORAGE_KEY = "seungsu_archive_local_posts_v4";
  const PROFILE_IMG_KEY = "seungsu_archive_profile_img_v1";
  const PROLOGUE_KEY = "seungsu_archive_prologue_items_v1";
  const ADMIN_KEY = "seungsu_archive_admin_mode_v1";
  const TOKEN_KEY = "seungsu_archive_github_token_v1";

  const DEFAULT_PROLOGUE =
    typeof PROLOGUE_ITEMS !== "undefined" && Array.isArray(PROLOGUE_ITEMS) && PROLOGUE_ITEMS.length === 3
      ? PROLOGUE_ITEMS
      : [
          { title: "1. 장점 1", body: "" },
          { title: "2. 장점 2", body: "" },
          { title: "3. 장점 3", body: "" }
        ];

  let syncedPosts = typeof STUDY_POSTS !== "undefined" && Array.isArray(STUDY_POSTS) ? [...STUDY_POSTS] : [];
  let syncedPrologue = [...DEFAULT_PROLOGUE];

  const adminToggleBtn = document.getElementById("admin-mode-toggle");
  const headerLinksEl = document.querySelector(".header-links");
  const profileImgEl = document.getElementById("profile-img");
  const profileFileInput = document.getElementById("profile-file-input");
  const changeProfileBtn = document.getElementById("change-profile-btn");

  const listViewEl = document.getElementById("list-view");
  const readerViewEl = document.getElementById("reader-view");
  const editorViewEl = document.getElementById("editor-view");

  const statAvgRateEl = document.getElementById("stat-avg-rate");
  const statCorrectTotalEl = document.getElementById("stat-correct-total");
  const statPostCountEl = document.getElementById("stat-post-count");

  const postListEl = document.getElementById("post-list");
  const categoryTitleEl = document.getElementById("current-category-title");
  const postCountLabelEl = document.getElementById("post-count-label");
  const searchInputEl = document.getElementById("search-input");
  const catButtons = document.querySelectorAll(".cat-btn");

  const prologueToggleBtn = document.getElementById("prologue-toggle");
  const prologueContentEl = document.getElementById("prologue-content");
  const prologueAccordionEl = document.getElementById("prologue-accordion");
  const prologueEditorEl = document.getElementById("prologue-editor");
  const prologueEditorFieldsEl = document.getElementById("prologue-editor-fields");
  const editPrologueBtn = document.getElementById("edit-prologue-btn");
  const savePrologueBtn = document.getElementById("save-prologue-btn");
  const cancelPrologueBtn = document.getElementById("cancel-prologue-btn");

  const readerCategoryEl = document.getElementById("reader-category");
  const readerSubtopicEl = document.getElementById("reader-subtopic");
  const readerScoreEl = document.getElementById("reader-score");
  const readerTitleEl = document.getElementById("reader-title");
  const readerDateEl = document.getElementById("reader-date");
  const readerLocalActionsEl = document.getElementById("reader-local-actions");
  const copyPostCodeBtn = document.getElementById("copy-post-code-btn");
  const deleteLocalPostBtn = document.getElementById("delete-local-post-btn");
  const readerImagesEl = document.getElementById("reader-images");
  const readerBodyEl = document.getElementById("reader-body");
  const backTopBtn = document.getElementById("back-to-list");
  const backBottomBtn = document.getElementById("back-to-list-bottom");

  const postForm = document.getElementById("post-form");
  const writeCategoryEl = document.getElementById("write-category");
  const writeSubtopicEl = document.getElementById("write-subtopic");
  const writeDateEl = document.getElementById("write-date");
  const writeCorrectEl = document.getElementById("write-correct");
  const writeTotalEl = document.getElementById("write-total");
  const writeTitleEl = document.getElementById("write-title");
  const writeSummaryEl = document.getElementById("write-summary");
  const writeImgFileEl = document.getElementById("write-img-file");
  const writeImgCaptionEl = document.getElementById("write-img-caption");
  const writeImgPreviewBox = document.getElementById("write-img-preview");
  const writeImgPreviewEl = document.getElementById("write-img-preview-el");
  const removeImgBtn = document.getElementById("remove-img-btn");
  const writeContentEl = document.getElementById("write-content");
  const copyCodeBtn = document.getElementById("copy-code-btn");
  const editorStatusEl = document.getElementById("editor-status");
  const editorCancelTopBtn = document.getElementById("editor-cancel-top");
  const editorCancelBottomBtn = document.getElementById("editor-cancel-bottom");

  const homeLink = document.getElementById("blog-home-link");
  const navPrologueBtn = document.getElementById("nav-prologue");
  const navPostsBtn = document.getElementById("nav-posts");
  const navWriteBtn = document.getElementById("nav-write");
  const openWriteBtn = document.getElementById("open-write-btn");

  const editorHeadingEl = editorViewEl ? editorViewEl.querySelector("h2") : null;
  const editorSubmitBtn = postForm ? postForm.querySelector('button[type="submit"]') : null;
  const defaultEditorHeadingText = editorHeadingEl ? editorHeadingEl.textContent : "새 학습 기록 작성";
  const defaultEditorSubmitText = editorSubmitBtn ? editorSubmitBtn.textContent : "브라우저에 저장하기";

  // 상단 관리자 전용 [자동저장 설정] 버튼 추가
  let tokenBtn = null;
  if (headerLinksEl && navWriteBtn) {
    tokenBtn = document.createElement("button");
    tokenBtn.type = "button";
    tokenBtn.className = "text-nav-btn admin-only";
    tokenBtn.hidden = true;
    tokenBtn.textContent = "자동저장 설정";
    headerLinksEl.insertBefore(tokenBtn, navWriteBtn);
  }

  // 관리자 전용 [글 수정] 버튼 추가
  let editPostBtn = null;
  if (readerLocalActionsEl && copyPostCodeBtn) {
    editPostBtn = document.createElement("button");
    editPostBtn.type = "button";
    editPostBtn.className = "secondary-btn admin-only";
    editPostBtn.hidden = true;
    editPostBtn.textContent = "글 수정";
    readerLocalActionsEl.insertBefore(editPostBtn, copyPostCodeBtn);
  }

  const adminOnlyEls = document.querySelectorAll(".admin-only");

  let isAdminMode = false;
  let currentCategory = "ALL";
  let searchQuery = "";
  let lastFocusedEl = null;
  let currentReadingPost = null;
  let editingPostTarget = null;
  let selectedImageDataUrl = "";
  let existingImagesForEdit = [];

  function syncReaderActionVisibility() {
    if (!readerLocalActionsEl) return;
    if (editPostBtn) editPostBtn.hidden = !isAdminMode;
    const hasLocal = Boolean(currentReadingPost && currentReadingPost.isLocal);
    readerLocalActionsEl.hidden = !(isAdminMode || hasLocal);
  }

  // GitHub API 자동 커밋 함수
  function getGithubToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
  }

  function updateTokenBtnLabel() {
    if (!tokenBtn) return;
    tokenBtn.textContent = getGithubToken() ? "자동저장 연결됨" : "자동저장 설정";
  }

  if (tokenBtn) {
    tokenBtn.addEventListener("click", () => {
      if (!isAdminMode) return;
      const current = getGithubToken();
      const input = window.prompt(
        "GitHub Fine-grained 토큰(github_pat_...)을 붙여넣으세요.\n(빈 칸으로 확인을 누르면 저장된 토큰이 삭제됩니다.)",
        current
      );
      if (input === null) return;
      try {
        if (input.trim()) {
          localStorage.setItem(TOKEN_KEY, input.trim());
          alert("GitHub 자동저장이 연결되었습니다. 이제 글쓰기·수정·프롤로그 변경 시 자동으로 반영됩니다.");
        } else {
          localStorage.removeItem(TOKEN_KEY);
          alert("저장된 토큰을 삭제했습니다.");
        }
      } catch {}
      updateTokenBtnLabel();
    });
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    bytes.forEach((b) => { binary += String.fromCharCode(b); });
    return btoa(binary);
  }

  async function pushPostsJsToGitHub(commitMessage) {
    const token = getGithubToken();
    if (!token) {
      return { ok: false, reason: "no-token" };
    }

    const cleanPosts = syncedPosts.map(({ isLocal, ...rest }) => rest);
    const fileContent =
      `const PROLOGUE_ITEMS = ${JSON.stringify(syncedPrologue, null, 2)};\n\n` +
      `const STUDY_POSTS = ${JSON.stringify(cleanPosts, null, 2)};\n`;

    const apiUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${GITHUB_DATA_FILE}`;
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json"
    };

    try {
      const getRes = await fetch(`${apiUrl}?ref=${GITHUB_BRANCH}&t=${Date.now()}`, { headers });
      if (!getRes.ok) {
        return { ok: false, reason: `조회 실패 (${getRes.status})` };
      }
      const fileData = await getRes.json();

      const putRes = await fetch(apiUrl, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          message: commitMessage,
          content: utf8ToBase64(fileContent),
          sha: fileData.sha,
          branch: GITHUB_BRANCH
        })
      });

      if (!putRes.ok) {
        return { ok: false, reason: `저장 실패 (${putRes.status})` };
      }

      try {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(PROLOGUE_KEY);
      } catch {}

      return { ok: true };
    } catch (err) {
      return { ok: false, reason: "네트워크 오류" };
    }
  }

  // 1. 관리자 모드 (우측 하단 숨김 버튼)
  function applyAdminMode(enabled) {
    isAdminMode = enabled;
    adminOnlyEls.forEach((el) => { el.hidden = !enabled; });
    if (adminToggleBtn) adminToggleBtn.setAttribute("aria-pressed", String(enabled));
    if (!enabled && !prologueEditorEl.hidden) {
      prologueEditorEl.hidden = true;
      prologueAccordionEl.hidden = false;
    }
    if (!enabled && editingPostTarget && editorViewEl && !editorViewEl.hidden) {
      editingPostTarget = null;
      existingImagesForEdit = [];
      returnToList(false);
    }
    syncReaderActionVisibility();
    updateTokenBtnLabel();
    try { localStorage.setItem(ADMIN_KEY, enabled ? "1" : "0"); } catch {}
  }

  adminToggleBtn.addEventListener("click", () => applyAdminMode(!isAdminMode));

  // 2. 프로필 사진
  function initProfilePhoto() {
    try {
      const saved = localStorage.getItem(PROFILE_IMG_KEY);
      if (saved && profileImgEl) {
        profileImgEl.src = saved;
        profileImgEl.style.display = "block";
      }
    } catch {}
  }

  changeProfileBtn.addEventListener("click", () => {
    if (!isAdminMode) return;
    profileFileInput.click();
  });

  profileFileInput.addEventListener("change", (e) => {
    if (!isAdminMode) return;
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(320 / img.width, 320 / img.height, 1);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
        profileImgEl.src = dataUrl;
        profileImgEl.style.display = "block";
        try { localStorage.setItem(PROFILE_IMG_KEY, dataUrl); } catch {}
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  // 3. 프롤로그 2단 아코디언
  function loadPrologueItems() {
    try {
      const raw = localStorage.getItem(PROLOGUE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed) && parsed.length === 3) return parsed;
    } catch {}
    return syncedPrologue;
  }

  function renderPrologueAccordion() {
    const items = loadPrologueItems();
    prologueAccordionEl.textContent = "";

    items.forEach((item) => {
      const card = document.createElement("div");
      card.className = "acc-card";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "acc-trigger";
      btn.setAttribute("aria-expanded", "false");

      const titleSpan = document.createElement("span");
      titleSpan.textContent = item.title;

      const arrowSpan = document.createElement("span");
      arrowSpan.className = "acc-arrow";
      arrowSpan.textContent = "열기 ▼";

      btn.appendChild(titleSpan);
      btn.appendChild(arrowSpan);

      const body = document.createElement("div");
      body.className = "acc-body";
      body.hidden = true;
      body.textContent = item.body;

      btn.addEventListener("click", () => {
        const willOpen = body.hidden;
        body.hidden = !willOpen;
        btn.setAttribute("aria-expanded", String(willOpen));
        arrowSpan.textContent = willOpen ? "닫기 ▲" : "열기 ▼";
      });

      card.appendChild(btn);
      card.appendChild(body);
      prologueAccordionEl.appendChild(card);
    });
  }

  function setPrologueOpen(isOpen) {
    prologueContentEl.hidden = !isOpen;
    prologueToggleBtn.setAttribute("aria-expanded", String(isOpen));
    prologueToggleBtn.textContent = isOpen ? "전체 접기 ▲" : "펼쳐보기 ▼";
  }

  prologueToggleBtn.addEventListener("click", () => setPrologueOpen(prologueContentEl.hidden));

  editPrologueBtn.addEventListener("click", () => {
    if (!isAdminMode) return;
    setPrologueOpen(true);
    const items = loadPrologueItems();
    prologueEditorFieldsEl.textContent = "";

    items.forEach((item, idx) => {
      const block = document.createElement("div");
      block.className = "pro-edit-block";

      const input = document.createElement("input");
      input.type = "text";
      input.value = item.title;
      input.dataset.proTitle = String(idx);

      const ta = document.createElement("textarea");
      ta.rows = 5;
      ta.value = item.body;
      ta.dataset.proBody = String(idx);

      block.appendChild(input);
      block.appendChild(ta);
      prologueEditorFieldsEl.appendChild(block);
    });

    prologueAccordionEl.hidden = true;
    prologueEditorEl.hidden = false;
  });

  savePrologueBtn.addEventListener("click", async () => {
    if (!isAdminMode) return;
    const updated = [0, 1, 2].map((idx) => {
      const t = prologueEditorFieldsEl.querySelector(`[data-pro-title="${idx}"]`).value.trim();
      const b = prologueEditorFieldsEl.querySelector(`[data-pro-body="${idx}"]`).value.trim();
      return { title: t || DEFAULT_PROLOGUE[idx].title, body: b || DEFAULT_PROLOGUE[idx].body };
    });

    syncedPrologue = updated;
    try { localStorage.setItem(PROLOGUE_KEY, JSON.stringify(updated)); } catch {}
    renderPrologueAccordion();
    prologueEditorEl.hidden = true;
    prologueAccordionEl.hidden = false;

    const result = await pushPostsJsToGitHub("Update prologue via admin mode");
    if (result.ok) {
      alert("프롤로그가 GitHub에 자동 저장되었습니다! (30초~1분 뒤 모든 방문자에게 반영됩니다.)");
    } else if (result.reason === "no-token") {
      alert("내 브라우저에만 임시 저장되었습니다. 상단 [자동저장 설정]에서 GitHub 토큰을 입력하면 자동으로 영구 반영됩니다.");
    } else {
      alert(`GitHub 자동 저장 실패: ${result.reason}`);
    }
  });

  cancelPrologueBtn.addEventListener("click", () => {
    prologueEditorEl.hidden = true;
    prologueAccordionEl.hidden = false;
  });

  // 4. 게시글 & 숫자 성취도 집계
  function loadLocalPosts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }

  function saveLocalPosts(localPosts) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(localPosts));
    } catch {
      editorStatusEl.textContent = "브라우저 저장 용량이 부족합니다. 이미지를 줄이거나 임시 글을 정리해 주세요.";
    }
  }

  function getAllPosts() {
    const locals = loadLocalPosts().map((p) => ({ ...p, isLocal: true }));
    const localIds = new Set(locals.map((p) => p.id));
    const remote = syncedPosts.filter((p) => !localIds.has(p.id));
    return [...locals, ...remote];
  }

  function getPostScoreLabel(post) {
    const c = Number(post.correctCount);
    const t = Number(post.totalCount);
    if (!Number.isFinite(c) || !Number.isFinite(t) || t <= 0 || c < 0) return "";
    const pct = ((Math.min(c, t) / t) * 100).toFixed(1);
    return `${c}/${t} (${pct}%)`;
  }

  function updateStats(allPosts) {
    let sumCorrect = 0;
    let sumTotal = 0;

    allPosts.forEach((p) => {
      const c = Number(p.correctCount);
      const t = Number(p.totalCount);
      if (Number.isFinite(c) && Number.isFinite(t) && t > 0 && c >= 0) {
        sumCorrect += Math.min(c, t);
        sumTotal += t;
      }
    });

    const avgRate = sumTotal > 0 ? ((sumCorrect / sumTotal) * 100).toFixed(1) : "0.0";
    statAvgRateEl.textContent = `${avgRate}%`;
    statCorrectTotalEl.textContent = `${sumCorrect} / ${sumTotal}`;
    statPostCountEl.textContent = `${allPosts.length}건`;
  }

  function showView(name) {
    listViewEl.hidden = name !== "list";
    readerViewEl.hidden = name !== "reader";
    editorViewEl.hidden = name !== "editor";
  }

  function updateCategoryCounts() {
    const all = getAllPosts();
    updateStats(all);
    document.querySelectorAll(".cat-count").forEach((el) => {
      const cat = el.dataset.count;
      const count = cat === "ALL" ? all.length : all.filter((p) => p.category === cat).length;
      el.textContent = String(count);
    });
  }

  function renderPosts() {
    const all = getAllPosts();
    postListEl.textContent = "";
    const kw = searchQuery.trim().toLowerCase();

    const filtered = all.filter((p) => {
      const matchCat = currentCategory === "ALL" || p.category === currentCategory;
      const matchKw = !kw ||
        (p.title || "").toLowerCase().includes(kw) ||
        (p.subtopic || "").toLowerCase().includes(kw) ||
        (p.summary || "").toLowerCase().includes(kw) ||
        (p.content || "").toLowerCase().includes(kw);
      return matchCat && matchKw;
    });

    categoryTitleEl.textContent = kw ? `'${searchQuery.trim()}' 검색 결과` : (currentCategory === "ALL" ? "전체보기" : currentCategory);
    postCountLabelEl.textContent = `${filtered.length}개의 글`;

    if (filtered.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "아직 등록된 학습 기록이 없습니다.";
      postListEl.appendChild(empty);
      return;
    }

    filtered.forEach((post) => {
      const rowBtn = document.createElement("button");
      rowBtn.type = "button";
      rowBtn.className = "post-row";
      rowBtn.setAttribute("aria-label", `${post.title} 글 읽기`);

      const meta = document.createElement("div");
      meta.className = "post-row-meta";

      const badge = document.createElement("span");
      badge.className = "cat-badge";
      badge.textContent = post.category;
      meta.appendChild(badge);

      if (post.subtopic) {
        const sub = document.createElement("span");
        sub.className = "subtopic-badge";
        sub.textContent = post.subtopic;
        meta.appendChild(sub);
      }

      const scoreText = getPostScoreLabel(post);
      if (scoreText) {
        const sc = document.createElement("span");
        sc.className = "score-badge";
        sc.textContent = `성취도 ${scoreText}`;
        meta.appendChild(sc);
      }

      if (post.isLocal) {
        const loc = document.createElement("span");
        loc.className = "local-badge";
        loc.textContent = "임시 저장";
        meta.appendChild(loc);
      }

      const date = document.createElement("span");
      date.textContent = post.date;
      meta.appendChild(date);

      const title = document.createElement("h3");
      title.className = "post-row-title";
      title.textContent = post.title;

      const summary = document.createElement("p");
      summary.className = "post-row-summary";
      summary.textContent = post.summary;

      rowBtn.appendChild(meta);
      rowBtn.appendChild(title);
      rowBtn.appendChild(summary);
      rowBtn.addEventListener("click", () => openReader(post, rowBtn));
      postListEl.appendChild(rowBtn);
    });
  }

  // 5. 코드 복사 & 이미지 압축
  function formatPostForCode(post) {
    const safeContent = String(post.content || "").replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
    const imagesCode = Array.isArray(post.images) && post.images.length > 0
      ? `[\n      ${post.images.map((img) => `{ src: ${JSON.stringify(img.src)}, caption:${JSON.stringify(img.caption || "")} }`).join(",\n      ")}\n    ]`
      : "[]";
    const cVal = post.correctCount !== "" && post.correctCount != null ? Number(post.correctCount) : "null";
    const tVal = post.totalCount !== "" && post.totalCount != null ? Number(post.totalCount) : "null";

    return `  {\n    id: ${post.id},\n    category: ${JSON.stringify(post.category)},\n    subtopic: ${JSON.stringify(post.subtopic || "")},\n    date: ${JSON.stringify(post.date)},\n    correctCount: ${Number.isFinite(cVal) ? cVal : "null"},\n    totalCount: ${Number.isFinite(tVal) ? tVal : "null"},\n    title: ${JSON.stringify(post.title)},\n    summary: ${JSON.stringify(post.summary)},\n    images: ${imagesCode},\n    content: \`${safeContent}\`\n  },`;
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }

  function clearSelectedImage() {
    selectedImageDataUrl = "";
    writeImgFileEl.value = "";
    writeImgPreviewEl.removeAttribute("src");
    writeImgPreviewBox.hidden = true;
  }

  writeImgFileEl.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) { clearSelectedImage(); return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > 900 ? 900 / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        selectedImageDataUrl = canvas.toDataURL("image/jpeg", 0.75);
        writeImgPreviewEl.src = selectedImageDataUrl;
        writeImgPreviewBox.hidden = false;
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  removeImgBtn.addEventListener("click", clearSelectedImage);

  // 6. 읽기 / 쓰기 / 수정 화면 제어
  function openReader(post, triggerEl) {
    lastFocusedEl = triggerEl || document.activeElement;
    currentReadingPost = post;

    readerCategoryEl.textContent = post.category;
    if (post.subtopic) {
      readerSubtopicEl.textContent = post.subtopic;
      readerSubtopicEl.hidden = false;
    } else {
      readerSubtopicEl.hidden = true;
    }

    const scoreText = getPostScoreLabel(post);
    if (scoreText) {
      readerScoreEl.textContent = `성취도 ${scoreText}`;
      readerScoreEl.hidden = false;
    } else {
      readerScoreEl.hidden = true;
    }

    readerTitleEl.textContent = post.title;
    readerDateEl.textContent = post.date;
    readerBodyEl.textContent = post.content;
    syncReaderActionVisibility();
    deleteLocalPostBtn.textContent = post.isLocal ? "임시 글 삭제" : "글 삭제 (GitHub 반영)";

    readerImagesEl.textContent = "";
    if (Array.isArray(post.images)) {
      post.images.forEach((imgItem) => {
        if (!imgItem || !imgItem.src) return;
        const fig = document.createElement("figure");
        fig.className = "post-figure";
        const img = document.createElement("img");
        img.src = imgItem.src;
        img.alt = imgItem.caption || post.title;
        fig.appendChild(img);
        if (imgItem.caption) {
          const cap = document.createElement("figcaption");
          cap.textContent = imgItem.caption;
          fig.appendChild(cap);
        }
        readerImagesEl.appendChild(fig);
      });
    }

    showView("reader");
    window.scrollTo({ top: 0, behavior: "smooth" });
    backTopBtn.focus();
  }

  function returnToList(restoreFocus = true) {
    editingPostTarget = null;
    existingImagesForEdit = [];
    if (editorHeadingEl) editorHeadingEl.textContent = defaultEditorHeadingText;
    if (editorSubmitBtn) editorSubmitBtn.textContent = defaultEditorSubmitText;
    showView("list");
    if (restoreFocus && lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }

  function openEditor(triggerEl, postToEdit = null) {
    if (!isAdminMode) return;
    lastFocusedEl = triggerEl || document.activeElement;
    editingPostTarget = postToEdit;

    if (postToEdit) {
      if (editorHeadingEl) editorHeadingEl.textContent = "학습 기록 수정";
      if (editorSubmitBtn) editorSubmitBtn.textContent = "수정 내용 저장하기";
      writeCategoryEl.value = postToEdit.category || "1주차";
      writeSubtopicEl.value = postToEdit.subtopic || "";
      writeDateEl.value = postToEdit.date || new Date().toISOString().slice(0, 10);
      writeCorrectEl.value = postToEdit.correctCount != null ? String(postToEdit.correctCount) : "";
      writeTotalEl.value = postToEdit.totalCount != null ? String(postToEdit.totalCount) : "";
      writeTitleEl.value = postToEdit.title || "";
      writeSummaryEl.value = postToEdit.summary || "";
      writeContentEl.value = postToEdit.content || "";
      clearSelectedImage();
      existingImagesForEdit = Array.isArray(postToEdit.images) ? [...postToEdit.images] : [];
      writeImgCaptionEl.value = existingImagesForEdit[0] && existingImagesForEdit[0].caption ? existingImagesForEdit[0].caption : "";
      if (existingImagesForEdit[0] && existingImagesForEdit[0].src) {
        writeImgPreviewEl.src = existingImagesForEdit[0].src;
        writeImgPreviewBox.hidden = false;
      }
      editorStatusEl.textContent = getGithubToken()
        ? "수정 저장 시 GitHub에 자동 반영됩니다."
        : "상단 [자동저장 설정]에서 토큰을 등록하면 GitHub에 자동 반영됩니다.";
    } else {
      if (editorHeadingEl) editorHeadingEl.textContent = defaultEditorHeadingText;
      if (editorSubmitBtn) editorSubmitBtn.textContent = defaultEditorSubmitText;
      postForm.reset();
      clearSelectedImage();
      existingImagesForEdit = [];
      if (!writeDateEl.value) writeDateEl.value = new Date().toISOString().slice(0, 10);
      if (currentCategory !== "ALL") writeCategoryEl.value = currentCategory;
      editorStatusEl.textContent = getGithubToken()
        ? "GitHub 자동저장 연결됨 — 저장 시 모든 방문자에게 자동 반영됩니다."
        : "상단 [자동저장 설정]에서 토큰을 등록하면 저장 시 GitHub에 자동 반영됩니다.";
    }

    showView("editor");
    window.scrollTo({ top: 0, behavior: "smooth" });
    writeTitleEl.focus();
  }

  function buildPostFromForm(existingPost = null) {
    const cRaw = writeCorrectEl.value.trim();
    const tRaw = writeTotalEl.value.trim();
    const captionVal = writeImgCaptionEl.value.trim();

    let images = [];
    if (selectedImageDataUrl) {
      images = [{ src: selectedImageDataUrl, caption: captionVal }];
    } else if (!writeImgPreviewBox.hidden && existingImagesForEdit.length > 0) {
      images = existingImagesForEdit.map((img, idx) =>
        idx === 0 ? { ...img, caption: captionVal } : img
      );
    }

    return {
      id: existingPost ? existingPost.id : Date.now(),
      category: writeCategoryEl.value,
      subtopic: writeSubtopicEl.value.trim(),
      date: writeDateEl.value || new Date().toISOString().slice(0, 10),
      correctCount: cRaw === "" ? null : Number(cRaw),
      totalCount: tRaw === "" ? null : Number(tRaw),
      title: writeTitleEl.value.trim(),
      summary: writeSummaryEl.value.trim(),
      images,
      content: writeContentEl.value.trim()
    };
  }

  postForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdminMode) return;

    const targetBeforeSave = editingPostTarget;
    const savedPost = buildPostFromForm(targetBeforeSave);
    if (!savedPost.title || !savedPost.summary || !savedPost.content) {
      editorStatusEl.textContent = "제목, 한 줄 요약, 본문 내용을 모두 입력해 주세요.";
      return;
    }

    editorStatusEl.textContent = "저장 중...";

    if (targetBeforeSave) {
      if (targetBeforeSave.isLocal) {
        const locals = loadLocalPosts();
        const updatedLocals = locals.map((p) => (p.id === targetBeforeSave.id ? savedPost : p));
        saveLocalPosts(updatedLocals);
        postForm.reset();
        clearSelectedImage();
        updateCategoryCounts();
        renderPosts();
        returnToList(false);
        alert("내 브라우저의 임시 글이 수정되었습니다.");
        document.getElementById("board-section").scrollIntoView({ behavior: "smooth" });
        return;
      }

      const prevSynced = [...syncedPosts];
      syncedPosts = syncedPosts.map((p) => (p.id === targetBeforeSave.id ? savedPost : p));

      const result = await pushPostsJsToGitHub(`Update post: ${savedPost.title}`);
      if (result.ok) {
        postForm.reset();
        clearSelectedImage();
        updateCategoryCounts();
        renderPosts();
        returnToList(false);
        alert("글 수정 내용이 GitHub에 자동 저장되었습니다! (30초~1분 뒤 모든 방문자에게 반영됩니다.)");
        document.getElementById("board-section").scrollIntoView({ behavior: "smooth" });
      } else {
        syncedPosts = prevSynced;
        editorStatusEl.textContent = result.reason === "no-token"
          ? "토큰이 없어 GitHub에 반영하지 못했습니다. 상단 [자동저장 설정]에 토큰을 입력해 주세요."
          : `GitHub 저장 실패 (${result.reason})`;
      }
      return;
    }

    syncedPosts.unshift(savedPost);
