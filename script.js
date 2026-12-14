document.addEventListener("DOMContentLoaded", () => {
  const posts = Array.isArray(STUDY_POSTS) ? STUDY_POSTS : [];

  const listViewEl = document.getElementById("list-view");
  const readerViewEl = document.getElementById("reader-view");
  const postListEl = document.getElementById("post-list");
  const categoryTitleEl = document.getElementById("current-category-title");
  const postCountLabelEl = document.getElementById("post-count-label");
  const searchInputEl = document.getElementById("search-input");
  const catButtons = document.querySelectorAll(".cat-btn");

  const readerCategoryEl = document.getElementById("reader-category");
  const readerTitleEl = document.getElementById("reader-title");
  const readerDateEl = document.getElementById("reader-date");
  const readerBodyEl = document.getElementById("reader-body");
  const backTopBtn = document.getElementById("back-to-list");
  const backBottomBtn = document.getElementById("back-to-list-bottom");

  const homeLink = document.getElementById("blog-home-link");
  const navPrologueBtn = document.getElementById("nav-prologue");
  const navPostsBtn = document.getElementById("nav-posts");

  let currentCategory = "ALL";
  let searchQuery = "";
  let lastFocusedPostBtn = null;

  // 1. 카테고리별 글 개수 자동 계산
  function updateCategoryCounts() {
    document.querySelectorAll(".cat-count").forEach((el) => {
      const cat = el.dataset.count;
      const count =
        cat === "ALL"
          ? posts.length
          : posts.filter((p) => p.category === cat).length;
      el.textContent = String(count);
    });
  }

  // 2. 게시글 목록 렌더링
  function renderPosts() {
    postListEl.textContent = "";

    const keyword = searchQuery.trim().toLowerCase();
    const filtered = posts.filter((post) => {
      const matchCat =
        currentCategory === "ALL" || post.category === currentCategory;
      const matchSearch =
        !keyword ||
        post.title.toLowerCase().includes(keyword) ||
        post.summary.toLowerCase().includes(keyword) ||
        post.content.toLowerCase().includes(keyword);
      return matchCat && matchSearch;
    });

    const labelMap = {
      ALL: "전체보기",
      Network: "Network",
      Linux: "Linux",
      Python: "Python",
    };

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
      badge.textContent = post.category;

      const date = document.createElement("span");
      date.textContent = post.date;

      meta.appendChild(badge);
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

  // 3. 본문 읽기 화면 열기
  function openReader(post, triggerEl) {
    lastFocusedPostBtn = triggerEl || document.activeElement;

    readerCategoryEl.textContent = post.category;
    readerTitleEl.textContent = post.title;
    readerDateEl.textContent = post.date;
    readerBodyEl.textContent = post.content;

    listViewEl.hidden = true;
    readerViewEl.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
    backTopBtn.focus();
  }

  // 4. 목록 화면으로 돌아가기
  function closeReader(restoreFocus = true) {
    if (readerViewEl.hidden) return;
    readerViewEl.hidden = true;
    listViewEl.hidden = false;

    if (
      restoreFocus &&
      lastFocusedPostBtn &&
      typeof lastFocusedPostBtn.focus === "function"
    ) {
      lastFocusedPostBtn.focus();
    }
  }

  // 카테고리 버튼 이벤트
  catButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentCategory = btn.dataset.category || "ALL";
      catButtons.forEach((b) => b.classList.toggle("active", b === btn));
      closeReader(false);
      renderPosts();
    });
  });

  // 검색 입력 이벤트
  searchInputEl.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    closeReader(false);
    renderPosts();
  });

  // 목록 돌아가기 버튼 및 Esc 키 지원
  backTopBtn.addEventListener("click", () => closeReader(true));
  backBottomBtn.addEventListener("click", () => closeReader(true));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !readerViewEl.hidden) {
      closeReader(true);
    }
  });

  // 상단 헤더 네비게이션
  homeLink.addEventListener("click", (e) => {
    e.preventDefault();
    closeReader(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  navPrologueBtn.addEventListener("click", () => {
    closeReader(false);
    document.getElementById("prologue-section").scrollIntoView({ behavior: "smooth" });
  });

  navPostsBtn.addEventListener("click", () => {
    closeReader(false);
    document.getElementById("board-section").scrollIntoView({ behavior: "smooth" });
  });

  updateCategoryCounts();
  renderPosts();
});
