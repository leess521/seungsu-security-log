(function () {
  const STORAGE_KEY_POSTS = "seungsu_security_log_posts_v1";
  const STORAGE_KEY_PROLOGUE = "seungsu_security_log_prologue_v1";

  const DEFAULT_PROLOGUE = {
    intro: "화려한 포장보다 매일 쌓이는 기록과 검증을 믿습니다. 각 항목을 눌러 세부 내용을 확인하실 수 있습니다.",
    strengths: [
      {
        title: "1. 피크타임 병목 해소와 명확한 구두 전달 (현장 소통, 위기 대응, 문제 해결)",
        situation: "다수 주문이 동시에 몰리는 피크타임 주방에서 조리 순서 혼선과 음식 서비스 지연(한 테이블 당 20분 내에 서비스가 기준이었으나 그 이상 딜레이가 됨)이 발생했습니다.",
        action: "주방 책임자로서 우선순위 기준을 세우고 협업이 필요한 파트의 경우 동선 최적화 및 전처리 작업량을 피크 시간대에 맞게 조절(기존 준비량에서 피크타임 대비 30% 증량하여 작업)하였습니다. 또한 예약자 현황에 맞춰 당일 서비스 특이사항을 체크하여 매일 서비스타임 시작 전 미팅을 통해 오퍼레이션이 원활할 수 있게 조율 하였습니다.",
        result: "조리 동선이 정비되어 음식 서비스 흐름이 안정(20분 내로 모든 테이블 음식이 서비스)되었고, 전처리 작업량 기준 재확립으로 피크 타임 주방 근무 직원의 업무 가중화가 해결 되었습니다.",
        evidence: "10년간의 주방 경력과 책임자 실무 경험"
      },
      {
        title: "2. 자체 문제 출제와 보고서화 기반의 자기주도 학습 (검증, 기록화)",
        situation: "IT 비전공 상태에서 정보보안 기초와 네트워크 기본 개념, 리눅스 활용법 등 기본적인 내용들의 전문성을 확립해야 했습니다.",
        action: "수업 후 핵심 내용을 보고서 형태로 정리하고, 스스로 문제를 만들어 풀이하며 오디오 스크립트로 이동 시간과 쉬는 시간, 식사 시간까지 알뜰하게 활용하여 반복 학습 하였습니다.",
        result: "1주차 보안 기초, 제로트러스트(9회차 86문항, 88.4%·최종 평가 100%)와 2주차 네트워크, 서브네팅(85.0%)에 이어, 4~5주차 심화 네트워크 평가에서도 1회차 43.3%(13/30)에서 오답 복기 후 2회차 96.7%(58/60)로 53.4%p 끌어올리며 전 과정 누적 196문항 기준 평균 정답률 83.7%를 달성했습니다.",
        evidence: "주차별 아카이빙 게시판의 학습 보고서 및 자체 문제 풀이 기록"
      },
      {
        title: "3. 반복 훈련을 통한 기본기 축적 (장기 지속력, 디테일)",
        situation: "단기간에 눈에 띄는 성과가 나기 어려운 기술, 기초 역량 훈련 과정의 반복으로 꾸준함의 중요성을 깨닫게 됨.",
        action: "중학교 시절 클래식 트럼펫 연주와 주짓수 수련에서 익힌 기초 반복 습관을 학습과 운동 루틴에 그대로 적용했습니다.",
        result: "흔들리는 날에도 정해진 학습·기록 단위를 이어가며 장기 과제를 완주할 수 있는 기준을 유지했습니다.",
        evidence: "장기 수련 경험과 주간 단위 학습·복기 기록 지속"
      }
    ]
  };

  let currentWeek = "all";
  let searchQuery = "";
  let allStrengthsExpanded = true;

  function loadPosts() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_POSTS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      // 저장소 접근 제한 시 기본값 사용
    }
    return Array.isArray(window.INITIAL_POSTS) ? [...window.INITIAL_POSTS] : [];
  }

  function savePosts(posts) {
    try {
      localStorage.setItem(STORAGE_KEY_POSTS, JSON.stringify(posts));
    } catch (e) {
      // 무시
    }
  }

  function loadPrologue() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PROLOGUE);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.strengths) && parsed.strengths.length === 3) {
          return parsed;
        }
      }
    } catch (e) {
      // 무시
    }
    return JSON.parse(JSON.stringify(DEFAULT_PROLOGUE));
  }

  function savePrologue(data) {
    try {
      localStorage.setItem(STORAGE_KEY_PROLOGUE, JSON.stringify(data));
    } catch (e) {
      // 무시
    }
  }

  let posts = loadPosts();
  let prologueData = loadPrologue();

  function enableKeyboardActivation(el, handler) {
    if (!el) return;
    el.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handler(event);
      }
    });
  }

  function updateStats() {
    const avgEl = document.getElementById("avg-accuracy");
    const totalQEl = document.getElementById("total-questions");
    const totalPEl = document.getElementById("total-posts");

    let sumCorrect = 0;
    let sumTotal = 0;
    let scoreCount = 0;
    let sumAccuracy = 0;

    posts.forEach(function (post) {
      const c = Number(post.correct);
      const t = Number(post.total);
      if (Number.isFinite(c) && Number.isFinite(t) && t > 0) {
        sumCorrect += c;
        sumTotal += t;
        sumAccuracy += (c / t) * 100;
        scoreCount += 1;
      }
    });

    if (avgEl) {
      const avg = scoreCount > 0 ? (sumAccuracy / scoreCount).toFixed(1) : "0.0";
      avgEl.textContent = avg + "%";
    }
    if (totalQEl) {
      totalQEl.textContent = sumCorrect + " / " + sumTotal;
    }
    if (totalPEl) {
      totalPEl.textContent = posts.length + "건";
    }
  }

  function renderCategories() {
    const listEl = document.getElementById("category-list");
    if (!listEl) return;

    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    posts.forEach(function (post) {
      const w = Number(post.week);
      if (counts[w] !== undefined) {
        counts[w] += 1;
      }
    });

    const items = [
      { key: "all", label: "전체보기", count: posts.length },
      { key: "1", label: "1주차", count: counts[1] },
      { key: "2", label: "2주차", count: counts[2] },
      { key: "3", label: "3주차", count: counts[3] },
      { key: "4", label: "4주차", count: counts[4] },
      { key: "5", label: "5주차", count: counts[5] },
      { key: "6", label: "6주차", count: counts[6] }
    ];

    listEl.innerHTML = "";
    items.forEach(function (item) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "category-btn" + (currentWeek === item.key ? " active" : "");
      btn.setAttribute("data-week", item.key);

      const leftSpan = document.createElement("span");
      leftSpan.textContent = item.label;

      const rightSpan = document.createElement("span");
      rightSpan.textContent = String(item.count);

      btn.appendChild(leftSpan);
      btn.appendChild(rightSpan);

      const selectWeek = function () {
        currentWeek = item.key;
        renderCategories();
        renderPosts();
      };

      btn.addEventListener("click", selectWeek);
      enableKeyboardActivation(btn, selectWeek);

      li.appendChild(btn);
      listEl.appendChild(li);
    });
  }

  function renderStrengths() {
    const section = document.getElementById("prologue-section");
    if (!section) return;

    const existingItems = section.querySelectorAll(".strength-item");
    existingItems.forEach(function (node) {
      node.remove();
    });

    const toggleBtn = document.getElementById("toggle-all-strengths-btn");
    if (toggleBtn) {
      toggleBtn.textContent = allStrengthsExpanded ? "전체 접기 ▲" : "전체 펼치기 ▼";
      toggleBtn.setAttribute("aria-expanded", String(allStrengthsExpanded));
    }

    prologueData.strengths.forEach(function (item, idx) {
      const article = document.createElement("article");
      article.className = "strength-item";

      const headerRow = document.createElement("div");
      headerRow.style.display = "flex";
      headerRow.style.justifyContent = "space-between";
      headerRow.style.alignItems = "center";
      headerRow.style.gap = "8px";

      const h3 = document.createElement("h3");
      h3.className = "strength-title";
      h3.style.margin = "0";
      h3.textContent = item.title;

      const singleToggle = document.createElement("button");
      singleToggle.type = "button";
      singleToggle.className = "btn-secondary";
      singleToggle.textContent = allStrengthsExpanded ? "접기" : "펼치기";

      const bodyWrap = document.createElement("div");
      bodyWrap.style.marginTop = "8px";
      bodyWrap.style.display = allStrengthsExpanded ? "block" : "none";

      const fields = [
        ["상황", item.situation],
        ["행동", item.action],
        ["결과", item.result],
        ["근거", item.evidence]
      ];

      fields.forEach(function (pair) {
        const p = document.createElement("p");
        const strong = document.createElement("strong");
        strong.textContent = pair[0] + ": ";
        p.appendChild(strong);
        p.appendChild(document.createTextNode(pair[1]));
        bodyWrap.appendChild(p);
      });

      const toggleSingle = function () {
        const isOpen = bodyWrap.style.display !== "none";
        bodyWrap.style.display = isOpen ? "none" : "block";
        singleToggle.textContent = isOpen ? "펼치기" : "접기";
      };

      singleToggle.addEventListener("click", toggleSingle);
      enableKeyboardActivation(singleToggle, toggleSingle);

      headerRow.appendChild(h3);
      headerRow.appendChild(singleToggle);
      article.appendChild(headerRow);
      article.appendChild(bodyWrap);
      section.appendChild(article);
    });
  }

  function renderPosts() {
    const container = document.getElementById("posts-container");
    const postsSection = document.getElementById("posts-section");
    if (!container) return;

    const q = searchQuery.trim().toLowerCase();

    const filtered = posts.filter(function (post) {
      const weekMatch = currentWeek === "all" || String(post.week) === String(currentWeek);
      if (!weekMatch) return false;
      if (!q) return true;
      const hay = [
        post.title || "",
        post.summary || "",
        post.topic || "",
        Array.isArray(post.content) ? post.content.join(" ") : (post.content || "")
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    if (postsSection) {
      const countLabel = postsSection.querySelector("p");
      if (countLabel) {
        countLabel.textContent = filtered.length + "개의 글";
      }
    }

    container.innerHTML = "";

    if (filtered.length === 0) {
      const empty = document.createElement("p");
      empty.className = "post-summary";
      empty.style.marginTop = "12px";
      empty.textContent = "조건에 맞는 학습 기록이 없습니다.";
      container.appendChild(empty);
      return;
    }

    filtered.forEach(function (post) {
      const article = document.createElement("article");
      article.className = "post-card";
      article.setAttribute("data-week", String(post.week));

      const meta = document.createElement("div");
      meta.className = "post-meta";

      const accText =
        post.total && Number(post.total) > 0
          ? " · 성취도 " + post.correct + "/" + post.total + " (" + ((Number(post.correct) / Number(post.total)) * 100).toFixed(1) + "%)"
          : "";

      const leftMeta = document.createElement("span");
      leftMeta.textContent = post.week + "주차 · " + (post.topic || "") + accText;

      const rightMeta = document.createElement("span");
      rightMeta.textContent = post.date || "";

      meta.appendChild(leftMeta);
      meta.appendChild(rightMeta);

      const h3 = document.createElement("h3");
      h3.className = "post-title";
      h3.textContent = post.title;

      const summary = document.createElement("p");
      summary.className = "post-summary";
      summary.textContent = post.summary;

      const detailBox = document.createElement("div");
      detailBox.style.display = "none";
      detailBox.style.marginTop = "10px";
      detailBox.style.paddingTop = "10px";
      detailBox.style.borderTop = "1px solid #e5e7eb";
      detailBox.style.fontSize = "14px";

      const paragraphs = Array.isArray(post.content) ? post.content : [post.content || ""];
      paragraphs.forEach(function (text) {
        if (!text) return;
        const p = document.createElement("p");
        p.style.margin = "0 0 8px 0";
        p.textContent = text;
        detailBox.appendChild(p);
      });

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "btn-secondary";
      toggleBtn.style.marginTop = "10px";
      toggleBtn.textContent = "본문 보기";

      const toggleDetail = function () {
        const open = detailBox.style.display !== "none";
        detailBox.style.display = open ? "none" : "block";
        toggleBtn.textContent = open ? "본문 보기" : "본문 접기";
      };

      toggleBtn.addEventListener("click", toggleDetail);
      enableKeyboardActivation(toggleBtn, toggleDetail);

      article.appendChild(meta);
      article.appendChild(h3);
      article.appendChild(summary);
      article.appendChild(toggleBtn);
      article.appendChild(detailBox);

      container.appendChild(article);
    });
  }

  function handleNewPost(isReview) {
    const weekInput = prompt("주차 번호를 입력하세요 (1~6):", "5");
    if (!weekInput) return;
    const weekNum = parseInt(weekInput, 10);
    if (!Number.isFinite(weekNum) || weekNum < 1 || weekNum > 6) return;

    const titleInput = prompt("글 제목을 입력하세요:", (isReview ? "[복습] " : "[" + weekNum + "주차] ") + "학습 기록");
    if (!titleInput) return;

    const summaryInput = prompt("한 줄 요약을 입력하세요:", "핵심 개념 및 퀴즈 복기 정리");
    if (summaryInput === null) return;

    const contentInput = prompt("본문 내용을 입력하세요:", "");
    if (contentInput === null) return;

    const newPost = {
      id: "post-" + Date.now(),
      week: weekNum,
      date: new Date().toISOString().slice(0, 10),
      topic: isReview ? "복습 기록" : weekNum + "주차 학습",
      title: titleInput.trim(),
      summary: summaryInput.trim(),
      correct: 0,
      total: 0,
      content: contentInput.trim() ? [contentInput.trim()] : []
    };

    posts.unshift(newPost);
    savePosts(posts);
    updateStats();
    renderCategories();
    renderPosts();
  }

  function handleEditPrologue() {
    const firstTitle = prompt("1번 장점 제목을 수정하려면 입력하세요:", prologueData.strengths[0].title);
    if (firstTitle && firstTitle.trim()) {
      prologueData.strengths[0].title = firstTitle.trim();
      savePrologue(prologueData);
      renderStrengths();
    }
  }

  function handleChangePhoto() {
    const img = document.getElementById("profile-img");
    if (!img) return;
    const nextSrc = prompt("프로필 이미지 경로를 입력하세요:", img.getAttribute("src") || "./d626f23c-c002-4d62-8ba9-7db3fcefd193.webp");
    if (nextSrc && nextSrc.trim()) {
      img.style.display = "";
      img.src = nextSrc.trim();
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    const searchInput = document.getElementById("search-input");
    if (searchInput) {
      searchInput.addEventListener("input", function (e) {
        searchQuery = e.target.value || "";
        renderPosts();
      });
    }

    const toggleAllBtn = document.getElementById("toggle-all-strengths-btn");
    if (toggleAllBtn) {
      const toggleAll = function () {
        allStrengthsExpanded = !allStrengthsExpanded;
        renderStrengths();
      };
      toggleAllBtn.addEventListener("click", toggleAll);
      enableKeyboardActivation(toggleAllBtn, toggleAll);
    }

    const editPrologueBtn = document.getElementById("edit-prologue-btn");
    if (editPrologueBtn) {
      editPrologueBtn.addEventListener("click", handleEditPrologue);
      enableKeyboardActivation(editPrologueBtn, handleEditPrologue);
    }

    const changePhotoBtn = document.getElementById("change-photo-btn");
    if (changePhotoBtn) {
      changePhotoBtn.addEventListener("click", handleChangePhoto);
      enableKeyboardActivation(changePhotoBtn, handleChangePhoto);
    }

    const writePostBtn = document.getElementById("write-post-btn");
    if (writePostBtn) {
      const openWrite = function () {
        handleNewPost(false);
      };
      writePostBtn.addEventListener("click", openWrite);
      enableKeyboardActivation(writePostBtn, openWrite);
    }

    const reviewWriteBtn = document.getElementById("review-write-btn");
    if (reviewWriteBtn) {
      const openReviewWrite = function () {
        handleNewPost(true);
      };
      reviewWriteBtn.addEventListener("click", openReviewWrite);
      enableKeyboardActivation(reviewWriteBtn, openReviewWrite);
    }

    updateStats();
    renderCategories();
    renderStrengths();
    renderPosts();
  });
})();
