document.addEventListener("DOMContentLoaded", () => {
  const postListEl = document.getElementById("post-list");
  const filterButtons = document.querySelectorAll(".filter-btn");

  const modalEl = document.getElementById("post-modal");
  const modalCategoryEl = document.getElementById("modal-category");
  const modalDateEl = document.getElementById("modal-date");
  const modalTitleEl = document.getElementById("modal-title");
  const modalBodyEl = document.getElementById("modal-body");
  const modalCloseBtn = document.getElementById("modal-close");

  let currentCategory = "ALL";
  let lastFocusedElement = null;

  // 1. 게시글 목록 렌더링
  function renderPosts(category) {
    postListEl.textContent = "";

    const posts = Array.isArray(STUDY_POSTS) ? STUDY_POSTS : [];
    const filtered =
      category === "ALL"
        ? posts
        : posts.filter((post) => post.category === category);

    if (filtered.length === 0) {
      const emptyMsg = document.createElement("p");
      emptyMsg.className = "section-desc";
      emptyMsg.textContent = "해당 카테고리에 등록된 학습 기록이 아직 없습니다.";
      postListEl.appendChild(emptyMsg);
      return;
    }

    filtered.forEach((post) => {
      // button 태그를 사용해 마우스 클릭과 키보드(Tab, Enter, Space) 모두 자연스럽게 지원
      const cardBtn = document.createElement("button");
      cardBtn.type = "button";
      cardBtn.className = "post-card";
      cardBtn.setAttribute("aria-label", `${post.title} 상세 보기`);

      const metaDiv = document.createElement("div");
      metaDiv.className = "post-meta";

      const badgeSpan = document.createElement("span");
      badgeSpan.className = "badge";
      badgeSpan.textContent = post.category;

      const dateSpan = document.createElement("span");
      dateSpan.className = "post-date";
      dateSpan.textContent = post.date;

      metaDiv.appendChild(badgeSpan);
      metaDiv.appendChild(dateSpan);

      const titleEl = document.createElement("h3");
      titleEl.className = "post-title";
      titleEl.textContent = post.title;

      const summaryEl = document.createElement("p");
      summaryEl.className = "post-summary";
      summaryEl.textContent = post.summary;

      cardBtn.appendChild(metaDiv);
      cardBtn.appendChild(titleEl);
      cardBtn.appendChild(summaryEl);

      // 클릭 시 모달 열기 (button 요소는 Enter/Space 입력 시에도 click 이벤트가 실행됨)
      cardBtn.addEventListener("click", () => openModal(post, cardBtn));

      postListEl.appendChild(cardBtn);
    });
  }

  // 2. 상세 모달 열기
  function openModal(post, triggerElement) {
    lastFocusedElement = triggerElement || document.activeElement;

    modalCategoryEl.textContent = post.category;
    modalDateEl.textContent = post.date;
    modalTitleEl.textContent = post.title;
    modalBodyEl.textContent = post.content;

    modalEl.hidden = false;
    document.body.style.overflow = "hidden";
    modalCloseBtn.focus();
  }

  // 3. 상세 모달 닫기
  function closeModal() {
    if (modalEl.hidden) return;

    modalEl.hidden = true;
    document.body.style.overflow = "";

    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
  }

  // 4. 카테고리 필터 버튼 이벤트
  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentCategory = btn.dataset.category || "ALL";

      filterButtons.forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle("active", isActive);
        b.setAttribute("aria-pressed", String(isActive));
      });

      renderPosts(currentCategory);
    });
  });

  // 5. 모달 닫기 이벤트 (닫기 버튼, 배경 클릭, Esc 키)
  modalCloseBtn.addEventListener("click", closeModal);

  modalEl.addEventListener("click", (event) => {
    if (event.target === modalEl) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modalEl.hidden) {
      closeModal();
    }
  });

  // 초기 렌더링 실행
  renderPosts(currentCategory);
});
