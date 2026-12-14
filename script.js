document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "seungsu_archive_local_posts_v4";
  const PROFILE_IMG_KEY = "seungsu_archive_profile_img_v1";
  const PROLOGUE_KEY = "seungsu_archive_prologue_items_v1";
  const ADMIN_KEY = "seungsu_archive_admin_mode_v1";

  const DEFAULT_PROLOGUE = [
    {
      title: "1. 피크타임 병목 해소와 명확한 구두 전달 (현장 소통 · 위기 대응)",
      body: "상황: 다수 주문이 동시에 몰리는 피크타임 주방에서 조리 순서 혼선과 출고 지연이 발생했습니다.\n행동: 섹션 책임자로서 우선순위 기준을 세우고 파트 간 상태를 짧은 구두 브리핑으로 실시간 조율했습니다.\n결과: 조리 동선이 정비되어 출고 흐름이 안정되었고, 시즌 메뉴 기획안으로도 운영 구조를 정리했습니다.\n근거: 11년 양식 섹션 리더 실무 경력 및 시즌 메뉴 구성·운영 개선 기록"
    },
    {
      title: "2. 자체 문제 출제와 보고서화 기반의 자기주도 학습 (검증 · 기록화)",
      body: "상황: IT 비전공 상태에서 정보보안 기초, 제로트러스트, 네트워크·서브네팅 개념을 정확히 내재화해야 했습니다.\n행동: 수업 후 핵심 내용을 보고서 형태로 정리하고, 스스로 문제를 만들어 풀이하며 오디오 스크립트로 반복 복습했습니다.\n결과: 보안 기초·제로트러스트 9회차 86문항 풀이에서 전범위 종합 평가 100%, 네트워크·서브네팅 평가 85%를 달성했습니다.\n근거: 주차별 아카이빙 게시판의 학습 보고서 및 자체 문제 풀이 기록"
    },
    {
      title: "3. 반복 훈련을 통한 기본기 축적 (장기 지속력 · 디테일)",
      body: "상황: 단기간에 눈에 띄는 성과가 나기 어려운 기술·기초 역량 훈련 과정이 이어졌습니다.\n행동: 중학교 시절 클래식 기악 연주와 주짓수 수련에서 익힌 기초 반복 습관을 학습과 운동 루틴에 그대로 적용했습니다.\n결과: 흔들리는 날에도 정해진 학습·기록 단위를 이어가며 장기 과제를 완주할 수 있는 기준을 유지했습니다.\n근거: 장기 수련 경험과 주간 단위 학습·복기 기록 지속"
    }
  ];

  const basePosts = typeof STUDY_POSTS !== "undefined" && Array.isArray(STUDY_POSTS) ? STUDY_POSTS : [];

  const adminToggleBtn = document.getElementById("admin-mode-toggle");
  const adminOnlyEls = document.querySelectorAll(".admin-only");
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

  let isAdminMode = false;
  let currentCategory = "ALL";
  let searchQuery = "";
  let lastFocusedEl = null;
  let currentReadingPost = null;
  let selectedImageDataUrl = "";

  // 1. 관리자 모드
  function applyAdminMode(enabled) {
    isAdminMode = enabled;
    adminOnlyEls.forEach((el) => { el.hidden = !enabled; });
    if (adminToggleBtn) adminToggleBtn.textContent = enabled ? "관리자 모드 끄기" : "관리자 모드 켜기";
    if (!enabled && !prologueEditorEl.hidden) {
      prologueEditorEl.hidden = true;
      prologueAccordionEl.hidden = false;
    }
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

  changeProfileBtn.addEventListener("click", () => profileFileInput.click());
  profileFileInput.addEventListener("change", (e) => {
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
      return Array.isArray(parsed) && parsed.length === 3 ? parsed : DEFAULT_PROLOGUE;
    } catch {
      return DEFAULT_PROLOGUE;
    }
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

  savePrologueBtn.addEventListener("click", () => {
    const updated = [0, 1, 2].map((idx) => {
      const t = prologueEditorFieldsEl.querySelector(`[data-pro-title="${idx}"]`).value.trim();
      const b = prologueEditorFieldsEl.querySelector(`[data-pro-body="${idx}"]`).value.trim();
      return { title: t || DEFAULT_PROLOGUE[idx].title, body: b || DEFAULT_PROLOGUE[idx].body };
    });
    try { localStorage.setItem(PROLOGUE_KEY, JSON.stringify(updated)); } catch {}
    renderPrologueAccordion();
    prologueEditorEl.hidden = true;
    prologueAccordionEl.hidden = false;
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
    return [...loadLocalPosts().map((p) => ({ ...p, isLocal: true })), ...basePosts];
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
      empty.textContent = "아직 등록된 학습 기록이 없습니다. 맨 아래 [관리자 모드 켜기] 후 글을 작성해 보세요.";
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
        loc.textContent = "내 브라우저 저장";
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
      ? `[\n      ${post.images.map((img) => `{ src: ${JSON.stringify(img.src)}, caption: ${JSON.stringify(img.caption || "")} }`).join(",\n      ")}\n    ]`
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

  // 6. 읽기 / 쓰기 화면 제어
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
    readerLocalActionsEl.hidden = !post.isLocal;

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
    showView("list");
    if (restoreFocus && lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }

  function openEditor(triggerEl) {
    lastFocusedEl = triggerEl || document.activeElement;
    editorStatusEl.textContent = "";
    if (!writeDateEl.value) writeDateEl.value = new Date().toISOString().slice(0, 10);
    if (currentCategory !== "ALL") writeCategoryEl.value = currentCategory;
    showView("editor");
    window.scrollTo({ top: 0, behavior: "smooth" });
    writeTitleEl.focus();
  }

  function buildPostFromForm() {
    const cRaw = writeCorrectEl.value.trim();
    const tRaw = writeTotalEl.value.trim();
    return {
      id: Date.now(),
      category: writeCategoryEl.value,
      subtopic: writeSubtopicEl.value.trim(),
      date: writeDateEl.value || new Date().toISOString().slice(0, 10),
      correctCount: cRaw === "" ? null : Number(cRaw),
      totalCount: tRaw === "" ? null : Number(tRaw),
      title: writeTitleEl.value.trim(),
      summary: writeSummaryEl.value.trim(),
      images: selectedImageDataUrl ? [{ src: selectedImageDataUrl, caption: writeImgCaptionEl.value.trim() }] : [],
      content: writeContentEl.value.trim()
    };
  }

  postForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const newPost = buildPostFromForm();
    if (!newPost.title || !newPost.summary || !newPost.content) {
      editorStatusEl.textContent = "제목, 한 줄 요약, 본문 내용을 모두 입력해 주세요.";
      return;
    }
    const locals = loadLocalPosts();
    locals.unshift(newPost);
    saveLocalPosts(locals);
    postForm.reset();
    clearSelectedImage();
    updateCategoryCounts();
    renderPosts();
    returnToList(false);
    document.getElementById("board-section").scrollIntoView({ behavior: "smooth" });
  });

  copyCodeBtn.addEventListener("click", async () => {
    const draft = buildPostFromForm();
    if (!draft.title || !draft.content) {
      editorStatusEl.textContent = "먼저 제목과 본문을 입력한 뒤 복사해 주세요.";
      return;
    }
    try {
      await copyText(formatPostForCode(draft));
      editorStatusEl.textContent = "복사 완료! GitHub의 posts.js 배열([ ]) 안에 붙여넣고 커밋하세요.";
    } catch {
      editorStatusEl.textContent = "복사에 실패했습니다.";
    }
  });

  copyPostCodeBtn.addEventListener("click", async () => {
    if (!currentReadingPost) return;
    try {
      await copyText(formatPostForCode(currentReadingPost));
      copyPostCodeBtn.textContent = "복사 완료!";
      setTimeout(() => { copyPostCodeBtn.textContent = "posts.js 코드 복사"; }, 1800);
    } catch {}
  });

  deleteLocalPostBtn.addEventListener("click", () => {
    if (!currentReadingPost || !currentReadingPost.isLocal) return;
    saveLocalPosts(loadLocalPosts().filter((p) => p.id !== currentReadingPost.id));
    currentReadingPost = null;
    updateCategoryCounts();
    renderPosts();
    returnToList(false);
  });

  catButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentCategory = btn.dataset.category || "ALL";
      catButtons.forEach((b) => b.classList.toggle("active", b === btn));
      returnToList(false);
      renderPosts();
    });
  });

  searchInputEl.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    returnToList(false);
    renderPosts();
  });

  backTopBtn.addEventListener("click", () => returnToList(true));
  backBottomBtn.addEventListener("click", () => returnToList(true));
  editorCancelTopBtn.addEventListener("click", () => returnToList(true));
  editorCancelBottomBtn.addEventListener("click", () => returnToList(true));
  navWriteBtn.addEventListener("click", () => openEditor(navWriteBtn));
  openWriteBtn.addEventListener("click", () => openEditor(openWriteBtn));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && (!readerViewEl.hidden || !editorViewEl.hidden)) returnToList(true);
  });

  homeLink.addEventListener("click", (e) => {
    e.preventDefault();
    returnToList(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  navPrologueBtn.addEventListener("click", () => {
    returnToList(false);
    setPrologueOpen(true);
    document.getElementById("prologue-section").scrollIntoView({ behavior: "smooth" });
  });

  navPostsBtn.addEventListener("click", () => {
    returnToList(false);
    document.getElementById("board-section").scrollIntoView({ behavior: "smooth" });
  });

  let adminSaved = false;
  try { adminSaved = localStorage.getItem(ADMIN_KEY) === "1"; } catch {}
  applyAdminMode(adminSaved);
  initProfilePhoto();
  renderPrologueAccordion();
  updateCategoryCounts();
  renderPosts();
});
