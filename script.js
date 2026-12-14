document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "seungsu_archive_local_posts_v1";
  const basePosts =
    typeof STUDY_POSTS !== "undefined" && Array.isArray(STUDY_POSTS)
      ? STUDY_POSTS
      : [];

  // 뷰 요소
  const listViewEl = document.getElementById("list-view");
  const readerViewEl = document.getElementById("reader-view");
  const editorViewEl = document.getElementById("editor-view");

  // 목록/필터 요소
  const postListEl = document.getElementById("post-list");
  const categoryTitleEl = document.getElementById("current-category-title");
  const postCountLabelEl = document.getElementById("post-count-label");
  const searchInputEl = document.getElementById("search-input");
  const catButtons = document.querySelectorAll(".cat-btn");

  // 프롤로그 요소
  const prologueToggleBtn = document.getElementById("prologue-toggle");
  const prologueContentEl = document.getElementById("prologue-content");

  // 읽기 화면 요소
  const readerCategoryEl = document.getElementById("reader-category");
  const readerTitleEl = document.getElementById("reader-title");
  const readerDateEl = document.getElementById("reader-date");
  const readerLocalActionsEl = document.getElementById("reader-local-actions");
  const copyPostCodeBtn = document.getElementById("copy-post-code-btn");
  const deleteLocalPostBtn = document.getElementById("delete-local-post-btn");
  const readerImagesEl = document.getElementById("reader-images");
  const readerBodyEl = document.getElementById("reader-body");
  const backTopBtn = document.getElementById("back-to-list");
  const backBottomBtn = document.getElementById("back-to-list-bottom");

  // 에디터 요소
  const postForm = document.getElementById("post-form");
  const writeCategoryEl = document.getElementById("write-category");
  const writeDateEl = document.getElementById("write-date");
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

  // 상단 네비게이션
  const homeLink = document.getElementById("blog-home-link");
  const navPrologueBtn = document.getElementById("nav-prologue");
  const navPostsBtn = document.getElementById("nav-posts");
  const navWriteBtn = document.getElementById("nav-write");
  const openWriteBtn = document.getElementById("open-write-btn");

  const labelMap = {
    ALL: "전체보기",
    Security: "정보보안 · 제로트러스트",
    Network: "네트워크 · 서브네팅",
    Linux: "리눅스 · 실습",
  };

  let currentCategory = "ALL";
  let searchQuery = "";
  let lastFocusedEl = null;
  let currentReadingPost = null;
  let selectedImageDataUrl = "";

  // 로컬 저장소 읽기/쓰기
  function loadLocalPosts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveLocalPosts(localPosts) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(localPosts));
    } catch {
      editorStatusEl.textContent =
        "브라우저 저장 용량이 부족합니다. 이미지를 줄이거나 오래된 임시 글을 정리해 주세요.";
    }
  }

  function getAllPosts() {
    const locals = loadLocalPosts().map((p) => ({ ...p, isLocal: true }));
    return [...locals, ...basePosts];
  }

  function showView(viewName) {
    listViewEl.hidden = viewName !== "list";
    readerViewEl.hidden = viewName !== "reader";
    editorViewEl.hidden = viewName !== "editor";
  }

  // 프롤로그 접기/펼치기
  function setPrologueOpen(isOpen) {
    if (!prologueToggleBtn || !prologueContentEl) return;
    prologueContentEl.hidden = !isOpen;
    prologueToggleBtn.setAttribute("aria-expanded", String(isOpen));
    prologueToggleBtn.textContent = isOpen ? "접기 ▲" : "펼쳐보기 ▼";
  }

  if (prologueToggleBtn && prologueContentEl) {
    prologueToggleBtn.addEventListener("click", () => {
      setPrologueOpen(prologueContentEl.hidden);
    });
  }

  // 카테고리 개수 집계
  function updateCategoryCounts() {
    const allPosts = getAllPosts();
    document.querySelectorAll(".cat-count").forEach((el) => {
      const cat = el.dataset.count;
      const count =
        cat === "ALL"
          ? allPosts.length
          : allPosts.filter((p) => p.category === cat).length;
      el.textContent = String(count);
    });
  }

  // 게시글 목록 렌더링
  function renderPosts() {
    const allPosts = getAllPosts();
    postListEl.textContent = "";

    const keyword = searchQuery.trim().toLowerCase();
    const filtered = allPosts.filter((post) => {
      const matchCat =
        currentCategory === "ALL" || post.category === currentCategory;
      const matchSearch =
        !keyword ||
        post.title.toLowerCase().includes(keyword) ||
        post.summary.toLowerCase().includes(keyword) ||
        post.content.toLowerCase().includes(keyword);
      return matchCat && matchSearch;
    });

    categoryTitleEl.textContent = keyword
      ? `'${searchQuery.trim()}' 검색 결과`
      : labelMap[currentCategory] || currentCategory;
    postCountLabelEl.textContent = `${filtered.length}개의 글`;

    if (filtered.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "조건에 맞는 학습 기록이 없습니다.";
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
      badge.textContent = labelMap[post.category] || post.category;
      meta.appendChild(badge);

      if (post.isLocal) {
        const localBadge = document.createElement("span");
        localBadge.className = "local-badge";
        localBadge.textContent = "내 브라우저 저장";
        meta.appendChild(localBadge);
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

  // posts.js 붙여넣기용 코드 문자열 생성
  function formatPostForCode(post) {
    const safeContent = String(post.content || "")
      .replace(/\\/g, "\\\\")
      .replace(/`/g, "\\`")
      .replace(/\$\{/g, "\\${");

    const imagesCode =
      Array.isArray(post.images) && post.images.length > 0
        ? `[\n      ${post.images
            .map(
              (img) =>
                `{ src: ${JSON.stringify(img.src)}, caption: ${JSON.stringify(
                  img.caption || ""
                )} }`
            )
            .join(",\n      ")}\n    ]`
        : "[]";

    return `  {
    id: ${post.id},
    category: ${JSON.stringify(post.category)},
    date: ${JSON.stringify(post.date)},
    title: ${JSON.stringify(post.title)},
    summary: ${JSON.stringify(post.summary)},
    images: ${imagesCode},
    content: \`${safeContent}\`
  },`;
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const temp = document.createElement("textarea");
    temp.value = text;
    document.body.appendChild(temp);
    temp.select();
    document.execCommand("copy");
    document.body.removeChild(temp);
    return true;
  }

  // PC 이미지 선택 시 자동 압축 및 미리보기
  function clearSelectedImage() {
    selectedImageDataUrl = "";
    if (writeImgFileEl) writeImgFileEl.value = "";
    if (writeImgPreviewEl) writeImgPreviewEl.removeAttribute("src");
    if (writeImgPreviewBox) writeImgPreviewBox.hidden = true;
  }

  if (writeImgFileEl) {
    writeImgFileEl.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) {
        clearSelectedImage();
        return;
      }

      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const maxW = 900;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          selectedImageDataUrl = canvas.toDataURL("image/jpeg", 0.75);
          writeImgPreviewEl.src = selectedImageDataUrl;
          writeImgPreviewBox.hidden = false;
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  if (removeImgBtn) {
    removeImgBtn.addEventListener("click", clearSelectedImage);
  }

  // 본문 읽기 화면 열기
  function openReader(post, triggerEl) {
    lastFocusedEl = triggerEl || document.activeElement;
    currentReadingPost = post;

    readerCategoryEl.textContent = labelMap[post.category] || post.category;
    readerTitleEl.textContent = post.title;
    readerDateEl.textContent = post.date;
    readerBodyEl.textContent = post.content;
    readerLocalActionsEl.hidden = !post.isLocal;

    readerImagesEl.textContent = "";
    if (Array.isArray(post.images) && post.images.length > 0) {
      post.images.forEach((imgItem) => {
        if (!imgItem || !imgItem.src) return;
        const figure = document.createElement("figure");
        figure.className = "post-figure";

        const img = document.createElement("img");
        img.src = imgItem.src;
        img.alt = imgItem.caption || post.title;
        figure.appendChild(img);

        if (imgItem.caption) {
          const cap = document.createElement("figcaption");
          cap.textContent = imgItem.caption;
          figure.appendChild(cap);
        }
        readerImagesEl.appendChild(figure);
      });
    }

    showView("reader");
    window.scrollTo({ top: 0, behavior: "smooth" });
    backTopBtn.focus();
  }

  // 목록 화면으로 복귀
  function returnToList(restoreFocus = true) {
    showView("list");
    if (
      restoreFocus &&
      lastFocusedEl &&
      typeof lastFocusedEl.focus === "function"
    ) {
      lastFocusedEl.focus();
    }
  }

  // 글쓰기 에디터 열기
  function openEditor(triggerEl) {
    lastFocusedEl = triggerEl || document.activeElement;
    editorStatusEl.textContent = "";
    if (!writeDateEl.value) {
      writeDateEl.value = new Date().toISOString().slice(0, 10);
    }
    showView("editor");
    window.scrollTo({ top: 0, behavior: "smooth" });
    writeTitleEl.focus();
  }

  function buildPostFromForm() {
    const imgCaption = writeImgCaptionEl.value.trim();
    return {
      id: Date.now(),
      category: writeCategoryEl.value,
      date: writeDateEl.value || new Date().toISOString().slice(0, 10),
      title: writeTitleEl.value.trim(),
      summary: writeSummaryEl.value.trim(),
      images: selectedImageDataUrl
        ? [{ src: selectedImageDataUrl, caption: imgCaption }]
        : [],
      content: writeContentEl.value.trim(),
    };
  }

  // 폼 제출: 브라우저에 즉시 저장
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

  // 에디터에서 posts.js 코드 복사
  copyCodeBtn.addEventListener("click", async () => {
    const draft = buildPostFromForm();
    if (!draft.title || !draft.content) {
      editorStatusEl.textContent = "먼저 제목과 본문을 입력한 뒤 복사해 주세요.";
      return;
    }
    try {
      await copyText(formatPostForCode(draft));
      editorStatusEl.textContent =
        "복사 완료! GitHub의 posts.js 파일 맨 위(STUDY_POSTS 배열 안)에 붙여넣으세요.";
    } catch {
      editorStatusEl.textContent = "복사에 실패했습니다. 브라우저 권한을 확인해 주세요.";
    }
  });

  // 읽기 화면에서 로컬 글 코드 복사 / 삭제
  copyPostCodeBtn.addEventListener("click", async () => {
    if (!currentReadingPost) return;
    try {
      await copyText(formatPostForCode(currentReadingPost));
      copyPostCodeBtn.textContent = "복사 완료!";
      setTimeout(() => {
        copyPostCodeBtn.textContent = "posts.js 코드 복사";
      }, 1800);
    } catch {
      copyPostCodeBtn.textContent = "복사 실패";
    }
  });

  deleteLocalPostBtn.addEventListener("click", () => {
    if (!currentReadingPost || !currentReadingPost.isLocal) return;
    const locals = loadLocalPosts().filter((p) => p.id !== currentReadingPost.id);
    saveLocalPosts(locals);
    currentReadingPost = null;
    updateCategoryCounts();
    renderPosts();
    returnToList(false);
  });

  // 이벤트 연결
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
    if (e.key === "Escape" && (!readerViewEl.hidden || !editorViewEl.hidden)) {
      returnToList(true);
    }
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

  updateCategoryCounts();
  renderPosts();
});
