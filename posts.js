(function initArchiveApp() {
  const CATEGORIES = [
    "전체",
    "2주차 네트워크",
    "3주차 네트워크",
    "4주차 네트워크",
    "5주차 네트워크",
    "취약점·모의해킹"
  ];

  let posts = Array.isArray(window.ARCHIVE_POSTS) ? [...window.ARCHIVE_POSTS] : [];
  let selectedCategory = "전체";
  let isAdmin = false;
  let uploadedPostImageDataUrl = "";

  const categoryListEl = document.getElementById("categoryList");
  const postsListEl = document.getElementById("postsList");
  const togglePrologueBtn = document.getElementById("togglePrologueBtn");
  const prologueBodyEl = document.getElementById("prologueBody");
  const secretAdminBtn = document.getElementById("secretAdminTrigger");
  const openEditorBtn = document.getElementById("openEditorBtn");
  const editorModal = document.getElementById("editorModal");
  const closeEditorBtn = document.getElementById("closeEditorBtn");
  const postForm = document.getElementById("postForm");
  const postTitleInput = document.getElementById("postTitleInput");
  const postCategoryInput = document.getElementById("postCategoryInput");
  const postContentInput = document.getElementById("postContentInput");
  const postImageInput = document.getElementById("postImageInput");
  const postsJsPreview = document.getElementById("postsJsPreview");
  const copyPostsJsBtn = document.getElementById("copyPostsJsBtn");
  const avatarFileInput = document.getElementById("avatarFileInput");
  const bannerFileInput = document.getElementById("bannerFileInput");
  const profileAvatarEl = document.getElementById("profileAvatar");
  const profileBannerEl = document.getElementById("profileBanner");

  function setAdminMode(nextAdmin) {
    isAdmin = Boolean(nextAdmin);
    window.isAdminMode = isAdmin;
    document.body.classList.toggle("admin-mode", isAdmin);
    if (!isAdmin && editorModal) {
      editorModal.classList.remove("open");
    }
  }

  function renderCategories() {
    if (!categoryListEl) return;
    categoryListEl.innerHTML = "";
    CATEGORIES.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `category-btn${selectedCategory === cat ? " active" : ""}`;
      btn.textContent = cat;
      btn.addEventListener("click", () => {
        selectedCategory = cat;
        renderCategories();
        renderPosts();
      });
      categoryListEl.appendChild(btn);
    });
  }

  function renderPosts() {
    if (!postsListEl) return;
    const filtered =
      selectedCategory === "전체"
        ? posts
        : posts.filter((p) => p.category === selectedCategory);

    postsListEl.innerHTML = "";
    if (filtered.length === 0) {
      postsListEl.innerHTML = `<article class="card post-card"><p class="post-content">해당 카테고리에 등록된 글이 없습니다.</p></article>`;
      return;
    }

    filtered.forEach((post) => {
      const article = document.createElement("article");
      article.className = "card post-card";
      article.innerHTML = `
        <div class="post-meta">
          <span class="post-category-tag">${escapeHtml(post.category)}</span>
          <span>${escapeHtml(post.date || "")}</span>
        </div>
        <h2 class="post-title">${escapeHtml(post.title)}</h2>
        <p class="post-content">${escapeHtml(post.content)}</p>
        ${post.image ? `<img class="post-image" src="${post.image}" alt="${escapeHtml(post.title)}" />` : ""}
      `;
      postsListEl.appendChild(article);
    });
  }

  function buildPostsJsText() {
    return `window.ARCHIVE_POSTS = ${JSON.stringify(posts, null, 2)};\n`;
  }

  function updatePostsJsPreview() {
    if (postsJsPreview) {
      postsJsPreview.value = buildPostsJsText();
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function readFileAsDataUrl(file, cb) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => cb(String(reader.result || ""));
    reader.readAsDataURL(file);
  }

  if (secretAdminBtn) {
    secretAdminBtn.addEventListener("click", () => {
      setAdminMode(!isAdmin);
    });
  }

  if (togglePrologueBtn && prologueBodyEl) {
    togglePrologueBtn.addEventListener("click", () => {
      prologueBodyEl.classList.toggle("collapsed");
    });
  }

  if (openEditorBtn && editorModal) {
    openEditorBtn.addEventListener("click", () => {
      if (!isAdmin) return;
      updatePostsJsPreview();
      editorModal.classList.add("open");
      editorModal.setAttribute("aria-hidden", "false");
    });
  }

  if (closeEditorBtn && editorModal) {
    closeEditorBtn.addEventListener("click", () => {
      editorModal.classList.remove("open");
      editorModal.setAttribute("aria-hidden", "true");
    });
  }

  if (editorModal) {
    editorModal.addEventListener("click", (e) => {
      if (e.target === editorModal) {
        editorModal.classList.remove("open");
        editorModal.setAttribute("aria-hidden", "true");
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && editorModal && editorModal.classList.contains("open")) {
      editorModal.classList.remove("open");
      editorModal.setAttribute("aria-hidden", "true");
    }
  });

  if (postImageInput) {
    postImageInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      readFileAsDataUrl(file, (dataUrl) => {
        uploadedPostImageDataUrl = dataUrl;
      });
    });
  }

  if (postForm) {
    postForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!isAdmin) return;

      const today = new Date().toISOString().slice(0, 10);
      const newPost = {
        id: Date.now(),
        title: postTitleInput.value.trim(),
        category: postCategoryInput.value,
        date: today,
        content: postContentInput.value.trim(),
        image: uploadedPostImageDataUrl
      };

      posts = [newPost, ...posts];
      window.ARCHIVE_POSTS = posts;
      uploadedPostImageDataUrl = "";
      postForm.reset();
      renderPosts();
      updatePostsJsPreview();
    });
  }

  if (copyPostsJsBtn) {
    copyPostsJsBtn.addEventListener("click", () => {
      updatePostsJsPreview();
      const text = buildPostsJsText();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      if (postsJsPreview) {
        postsJsPreview.select();
        document.execCommand("copy");
      }
    });
  }

  if (avatarFileInput && profileAvatarEl) {
    avatarFileInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      readFileAsDataUrl(file, (url) => {
        profileAvatarEl.style.backgroundImage = `url("${url}")`;
        profileAvatarEl.textContent = "";
      });
    });
  }

  if (bannerFileInput && profileBannerEl) {
    bannerFileInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      readFileAsDataUrl(file, (url) => {
        profileBannerEl.style.backgroundImage = `url("${url}")`;
      });
    });
  }

  setAdminMode(false);
  renderCategories();
  renderPosts();
  updatePostsJsPreview();
})();

/* 심심풀이 네트워크 미니 퀴즈 + 위젯 내부 폭죽 모션 */
(function initMiniNetworkQuiz() {
  const widget = document.getElementById("miniQuizWidget");
  const canvas = document.getElementById("quizFireworkCanvas");
  const stepEl = document.getElementById("quizStepText");
  const questionEl = document.getElementById("quizQuestionText");
  const optionsEl = document.getElementById("quizOptionsBox");
  const feedbackEl = document.getElementById("quizFeedbackText");
  const nextBtn = document.getElementById("quizNextBtn");

  if (!widget || !canvas || !stepEl || !questionEl || !optionsEl || !feedbackEl || !nextBtn) {
    return;
  }

  const QUIZ_ITEMS = [
    {
      q: "PAgP 이더채널 협상이 성립하는 포트 모드 조합은?",
      options: ["auto + auto", "desirable + auto", "passive + passive", "on + auto"],
      answer: 1,
      note: "PAgP는 한쪽 이상이 desirable이어야 협상이 시작됩니다."
    },
    {
      q: "LACP에서 한쪽이 active일 때 상대편 협상 가능 모드는?",
      options: ["active 또는 passive", "desirable 전용", "auto 전용", "off 전용"],
      answer: 0,
      note: "LACP는 active + active 또는 active + passive에서 성립합니다."
    },
    {
      q: "포트 보안 위반 시 폐기·로그·카운터를 남기고 포트를 유지하는 모드는?",
      options: ["Shutdown", "Protect", "Restrict", "Sticky"],
      answer: 2,
      note: "Restrict는 카운터·로그를 남기고, Protect는 남기지 않으며, Shutdown은 err-disabled로 내립니다."
    },
    {
      q: "err-disabled 된 포트의 수동 복구 명령 순서는?",
      options: ["clear mac 후 reload", "shutdown 후 no shutdown", "mode trunk 후 no shutdown", "clear ip ospf process"],
      answer: 1,
      note: "원인 제거 후 인터페이스에서 shutdown → no shutdown 순서로 복구합니다."
    },
    {
      q: "서로 다른 VLAN 간 통신을 위해 필요한 기능은?",
      options: ["L3 라우팅(서브인터페이스·SVI)", "STP 루트 변경", "네이티브 VLAN 일치", "포트 보안 해제"],
      answer: 0,
      note: "VLAN은 브로드캐스트 도메인을 분리하므로 다른 VLAN 간 통신에는 L3 라우팅이 필요합니다."
    },
    {
      q: "802.1Q 트렁크에서 네이티브 VLAN 프레임 전송 방식은?",
      options: ["태그 없이 전송", "모든 포트 브로드캐스트", "GRE 캡슐화", "프레임 폐기"],
      answer: 0,
      note: "네이티브 VLAN 프레임은 트렁크 구간에서 태그 없이 전달됩니다."
    },
    {
      q: "STP 루트 스위치 선출 시 우선순위가 같으면 다음 비교 기준은?",
      options: ["더 낮은 MAC 주소", "더 높은 포트 번호", "더 큰 인터페이스 IP", "더 긴 가동 시간"],
      answer: 0,
      note: "우선순위가 같으면 더 낮은 MAC 주소가 루트 스위치가 됩니다."
    },
    {
      q: "OSPF router-id 변경 후 인접 관계와 LSDB를 재구성하는 명령은?",
      options: ["clear ip ospf process", "clear port-security all", "show ip interface brief", "ip nat inside"],
      answer: 0,
      note: "clear ip ospf process 실행으로 인접 관계와 LSDB를 재구축합니다."
    },
    {
      q: "프로토콜과 포트 번호까지 지정 가능한 ACL 유형은?",
      options: ["Standard ACL", "Extended ACL", "Static NAT", "Passive Interface"],
      answer: 1,
      note: "Extended ACL은 출발지·목적지 IP와 프로토콜·포트까지 제어합니다."
    },
    {
      q: "ACL 문장 끝에 별도 deny 구문이 없을 때 적용되는 기본 동작은?",
      options: ["묵시적 거부(모든 트래픽 차단)", "모든 트래픽 허용", "트렁크 우회 전달", "NAT 테이블 초기화"],
      answer: 0,
      note: "ACL 마지막에는 암묵적인 deny any 규칙이 적용됩니다."
    },
    {
      q: "다수 내부 사설 IP가 한 공인 IP를 공유하며 출발지 포트로 구분하는 방식은?",
      options: ["Static NAT", "PAT", "GRE 터널링", "802.1Q 트렁킹"],
      answer: 1,
      note: "PAT는 출발지 포트 번호를 매핑해 다수 호스트의 외부 통신을 구분합니다."
    },
    {
      q: "GRE 터널 트래픽의 암호화·인증·무결성을 위해 결합하는 기술은?",
      options: ["IPsec", "PAgP", "STP", "ARP"],
      answer: 0,
      note: "GRE가 패킷을 캡슐화하고 IPsec이 암호화·인증·무결성을 제공합니다."
    }
  ];

  let currentIdx = 0;
  let solvedCurrent = false;
  const ctx = canvas.getContext("2d");
  let particles = [];
  let animId = null;

  function resizeCanvas() {
    const rect = widget.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
  }

  function launchWidgetFireworks() {
    resizeCanvas();
    const colors = ["#03c75a", "#2563eb", "#f59e0b", "#ef4444", "#8b5cf6", "#10b981"];
    const bursts = [
      { x: canvas.width * 0.28, y: canvas.height * 0.35 },
      { x: canvas.width * 0.72, y: canvas.height * 0.32 },
      { x: canvas.width * 0.5, y: canvas.height * 0.25 }
    ];

    bursts.forEach((origin) => {
      for (let i = 0; i < 24; i++) {
        const angle = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.25;
        const speed = 1.5 + Math.random() * 2.6;
        particles.push({
          x: origin.x,
          y: origin.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.02 + Math.random() * 0.01,
          size: 2 + Math.random() * 2,
          color: colors[Math.floor(Math.random() * colors.length)]
        });
      }
    });

    if (!animId) {
      renderFireworks();
    }
  }

  function renderFireworks() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.05;
      p.alpha -= p.decay;
      if (p.alpha > 0) {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });

    particles = particles.filter((p) => p.alpha > 0);
    if (particles.length > 0) {
      animId = requestAnimationFrame(renderFireworks);
    } else {
      animId = null;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  function renderQuestion() {
    solvedCurrent = false;
    const item = QUIZ_ITEMS[currentIdx];
    stepEl.textContent = `${currentIdx + 1} / ${QUIZ_ITEMS.length}`;
    questionEl.textContent = item.q;
    feedbackEl.textContent = "";
    optionsEl.innerHTML = "";

    item.options.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-option-btn";
      btn.textContent = optText;

      btn.addEventListener("click", () => {
        if (solvedCurrent) return;
        solvedCurrent = true;

        const allBtns = optionsEl.querySelectorAll(".quiz-option-btn");
        allBtns.forEach((b, bIdx) => {
          b.disabled = true;
          if (bIdx === item.answer) b.classList.add("is-correct");
        });

        if (idx === item.answer) {
          feedbackEl.textContent = `정답! ${item.note}`;
          launchWidgetFireworks();
        } else {
          btn.classList.add("is-wrong");
          feedbackEl.textContent = `오답입니다. ${item.note}`;
        }
      });

      optionsEl.appendChild(btn);
    });
  }

  nextBtn.addEventListener("click", () => {
    currentIdx = (currentIdx + 1) % QUIZ_ITEMS.length;
    renderQuestion();
  });

  window.addEventListener("resize", resizeCanvas);
  renderQuestion();
})();
