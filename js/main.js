'use strict';

/* ================================================================
   README에 명시할 기준값 (필요하면 자유롭게 변경 후 README에 기록)
   - 스크롤 탑 버튼 표시: 300px 이상
   - 네비게이션 배경 변경: 60px 이상
   - Intersection Observer threshold: 0.2
================================================================ */
const CONFIG = {
  GITHUB_USERNAME: 'yuk128',
  FORMSPREE_ENDPOINT: '',                 // (선택) Formspree 폼 주소 예: https://formspree.io/f/abcdwxyz. 비워두면 전송 없이 성공 메시지만 표시
  TYPING_PHRASES: [
    '그림도 그리고, 코드도 쓰는 취미 부자 대학생입니다.',
    '만드는 건 뭐든 좋아하는 취미부자 예술가 입니다.',
    '개인 프로젝트를 만드는 것을 즐기는 어린 개발자입니다.',
  ],
  SCROLL_TOP_THRESHOLD: 300,
  NAV_SCROLL_THRESHOLD: 60,
  OBSERVER_THRESHOLD: 0.2,
  PROJECTS_PER_PAGE: 6,   // 처음에 보여줄 개수 = 더보기 한 번에 추가되는 개수
  THEME_KEY: 'theme',
};

// ---------- 요소 선택 ----------
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const rootEl = document.documentElement;
const header = $('#site-header');
const hamburger = $('#hamburger');
const navMenu = $('#nav-menu');
const themeToggle = $('#theme-toggle');
const scrollTopBtn = $('#scroll-top');

// HTML 삽입 시 XSS 방지용 이스케이프
const escapeHtml = (text = '') =>
  String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

/* ================================================================
   1. 다크 모드  (이벤트: 토글 클릭 → 상태: theme → 렌더: data-theme)
   + 보너스: prefers-color-scheme 시스템 설정 감지
================================================================ */
const themeState = { current: 'light' };
const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');

const renderTheme = () => {
  const { current } = themeState;
  rootEl.setAttribute('data-theme', current);
  themeToggle.textContent = current === 'dark' ? '☀️' : '🌙';
  themeToggle.setAttribute('aria-label', current === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
};

const setTheme = (theme, save = false) => {
  themeState.current = theme;
  if (save) {
    try { localStorage.setItem(CONFIG.THEME_KEY, theme); } catch (e) { /* 저장 불가 환경 무시 */ }
  }
  renderTheme();
};

const getSavedTheme = () => {
  try { return localStorage.getItem(CONFIG.THEME_KEY); } catch (e) { return null; }
};

// 저장값 > 시스템 설정 > 라이트 순으로 초기값 결정
setTheme(getSavedTheme() || (systemDarkQuery.matches ? 'dark' : 'light'));

themeToggle.addEventListener('click', () => {
  setTheme(themeState.current === 'dark' ? 'light' : 'dark', true);
});

// 사용자가 직접 고른 적이 없을 때만 시스템 설정 변경을 따라감
systemDarkQuery.addEventListener('change', (event) => {
  if (!getSavedTheme()) setTheme(event.matches ? 'dark' : 'light');
});

/* ================================================================
   2. 햄버거 메뉴 + 부드러운 스크롤
================================================================ */
const setMenu = (open) => {
  navMenu.classList.toggle('active', open);
  hamburger.classList.toggle('active', open);
  hamburger.setAttribute('aria-expanded', String(open));
  hamburger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
};

hamburger.addEventListener('click', () => setMenu(!navMenu.classList.contains('active')));

$$('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    const target = $(link.getAttribute('href'));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: 'smooth' });
    setMenu(false);
  });
});

/* ================================================================
   3. 스크롤 이벤트: 네비게이션 배경 / 스크롤 탑 버튼
================================================================ */
let ticking = false;
const handleScroll = () => {
  const { scrollY } = window;
  header.classList.toggle('scrolled', scrollY >= CONFIG.NAV_SCROLL_THRESHOLD);
  scrollTopBtn.classList.toggle('visible', scrollY >= CONFIG.SCROLL_TOP_THRESHOLD);
  ticking = false;
};

window.addEventListener('scroll', () => {
  if (!ticking) {
    window.requestAnimationFrame(handleScroll);
    ticking = true;
  }
});
handleScroll();

scrollTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

/* ================================================================
   4. 스크롤 애니메이션 (Intersection Observer)
================================================================ */
const revealObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach(({ isIntersecting, target }) => {
    if (isIntersecting) {
      target.classList.add('is-visible');
      observer.unobserve(target);
    }
  });
}, { threshold: CONFIG.OBSERVER_THRESHOLD });

const observeReveal = (root = document) => $$('.reveal:not(.is-visible)', root).forEach((el) => revealObserver.observe(el));
observeReveal();

/* ================================================================
   5. Hero 타이핑 효과 (보너스)
================================================================ */
const typingEl = $('#typing-text');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const startTyping = (phrases) => {
  if (prefersReducedMotion) { typingEl.textContent = phrases[0]; return; }
  let phraseIndex = 0;
  let charCount = 0;
  let deleting = false;

  const tick = () => {
    const full = phrases[phraseIndex];
    charCount += deleting ? -1 : 1;
    typingEl.textContent = full.slice(0, charCount);

    let delay = deleting ? 40 : 90;
    if (!deleting && charCount === full.length) { deleting = true; delay = 1500; }
    else if (deleting && charCount === 0) { deleting = false; phraseIndex = (phraseIndex + 1) % phrases.length; delay = 400; }
    setTimeout(tick, delay);
  };
  tick();
};
startTyping(CONFIG.TYPING_PHRASES);

/* ================================================================
   6. Projects: GitHub API
      (이벤트: 로드/재시도/필터 클릭 → 상태: status, filter → 렌더: renderProjects)
================================================================ */
const projectState = {
  status: 'loading',   // 'loading' | 'success' | 'error'
  repos: [],
  filter: 'all',
  visibleCount: CONFIG.PROJECTS_PER_PAGE,   // 현재 화면에 보이는 카드 수
  errorMessage: '',
};

const statusBox = $('#project-status');
const projectGrid = $('#project-grid');
const filterBar = $('#filter-bar');
const loadMoreWrap = $('#load-more-wrap');
const loadMoreBtn = $('#load-more-btn');

const getFilteredRepos = () => {
  const { repos, filter } = projectState;
  return filter === 'all' ? repos : repos.filter(({ language }) => language === filter);
};

// 남은 카드가 있을 때만 '더보기' 버튼 표시
const renderLoadMore = () => {
  const total = getFilteredRepos().length;
  const shown = Math.min(projectState.visibleCount, total);
  loadMoreBtn.textContent = `더보기 (${shown}/${total})`;
  loadMoreWrap.classList.toggle('hidden', shown >= total);
};

const createCardHtml = ({ name, description, language, stargazers_count: stars, html_url: url, homepage }) => `
  <article class="project-card reveal">
    <h3>${escapeHtml(name)}</h3>
    <p>${escapeHtml(description || '(설명이 등록되지 않은 저장소입니다)')}</p>
    <div class="project-meta">
      <span>💻 ${escapeHtml(language || '언어 정보 없음')}</span>
      <span>⭐ ${stars}</span>
    </div>
    <div class="project-links">
      <a class="btn btn-small" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">GitHub</a>
      ${homepage ? `<a class="btn btn-small btn-outline" href="${escapeHtml(homepage)}" target="_blank" rel="noopener noreferrer">Demo</a>` : ''}
    </div>
  </article>`;

const createFilterHtml = (repos, activeFilter) => {
  const languages = [...new Set(repos.map(({ language }) => language).filter(Boolean))];
  return ['all', ...languages]
    .map((lang) => `<button type="button" class="filter-btn ${lang === activeFilter ? 'active' : ''}" data-filter="${escapeHtml(lang)}" aria-pressed="${lang === activeFilter}">${lang === 'all' ? '전체' : escapeHtml(lang)}</button>`)
    .join('');
};

const showStatus = (html, isError = false) => {
  statusBox.innerHTML = html;
  statusBox.classList.toggle('error', isError);
  statusBox.classList.remove('hidden');
};

const renderProjects = () => {
  const { status, repos, filter, errorMessage } = projectState;
  statusBox.classList.add('hidden');
  projectGrid.classList.add('hidden');
  filterBar.classList.add('hidden');
  loadMoreWrap.classList.add('hidden');

  if (status === 'loading') {
    showStatus('<div class="spinner" role="progressbar" aria-label="로딩 중"></div><p>로딩 중...</p>');
    return;
  }
  if (status === 'error') {
    showStatus(`<p>프로젝트를 불러올 수 없습니다.</p><p>${escapeHtml(errorMessage)}</p><button type="button" class="btn btn-small" id="retry-btn">다시 시도</button>`, true);
    return;
  }
  if (repos.length === 0) {
    showStatus('<p>표시할 프로젝트가 없습니다.</p>');
    return;
  }

  const visibleRepos = getFilteredRepos().slice(0, projectState.visibleCount);
  filterBar.innerHTML = createFilterHtml(repos, filter);
  projectGrid.innerHTML = visibleRepos.map(createCardHtml).join('');
  filterBar.classList.remove('hidden');
  projectGrid.classList.remove('hidden');
  observeReveal(projectGrid);
  renderLoadMore();
};

const fetchRepos = async () => {
  projectState.status = 'loading';
  renderProjects();
  try {
    const response = await fetch(`https://api.github.com/users/${CONFIG.GITHUB_USERNAME}/repos?sort=updated&per_page=100`);
    if (response.status === 403) throw new Error('GitHub API 요청 한도(시간당 60회)를 초과했습니다. 잠시 후 다시 시도해 주세요.');
    if (response.status === 404) throw new Error('GitHub 사용자를 찾을 수 없습니다. 아이디를 확인해 주세요.');
    if (!response.ok) throw new Error(`서버 응답 오류 (${response.status})`);
    projectState.repos = await response.json();
    projectState.filter = 'all';
    projectState.visibleCount = CONFIG.PROJECTS_PER_PAGE;
    projectState.status = 'success';
  } catch (error) {
    projectState.errorMessage = error.message.includes('Failed to fetch') ? '네트워크 연결을 확인해 주세요.' : error.message;
    projectState.status = 'error';
  }
  renderProjects();
};

// 이벤트 위임: 동적으로 생성되는 버튼 처리
statusBox.addEventListener('click', (event) => {
  if (event.target.closest('#retry-btn')) fetchRepos();
});
filterBar.addEventListener('click', (event) => {
  const button = event.target.closest('.filter-btn');
  if (!button) return;
  projectState.filter = button.dataset.filter;
  projectState.visibleCount = CONFIG.PROJECTS_PER_PAGE;   // 필터가 바뀌면 다시 6개부터
  renderProjects();
});

// 더보기: 기존 카드는 그대로 두고 다음 카드만 뒤에 추가
loadMoreBtn.addEventListener('click', () => {
  const previousCount = projectState.visibleCount;
  projectState.visibleCount += CONFIG.PROJECTS_PER_PAGE;
  const nextRepos = getFilteredRepos().slice(previousCount, projectState.visibleCount);
  projectGrid.insertAdjacentHTML('beforeend', nextRepos.map(createCardHtml).join(''));
  observeReveal(projectGrid);
  renderLoadMore();
});

fetchRepos();

/* ================================================================
   7. Contact 폼 검증
      (이벤트: input/submit → 상태: errors → 렌더: 에러 메시지 표시/숨김)
================================================================ */
const form = $('#contact-form');
const formResult = $('#form-result');
const submitBtn = $('#submit-btn');
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const validators = {
  name: (value) => (value.trim() ? '' : '이름을 입력해 주세요.'),
  email: (value) => {
    if (!value.trim()) return '이메일을 입력해 주세요.';
    return EMAIL_REGEX.test(value.trim()) ? '' : '올바른 이메일 형식이 아닙니다. (예: example@email.com)';
  },
  message: (value) => (value.trim().length >= 10 ? '' : '메시지는 10자 이상 입력해 주세요.'),
};

const formState = { errors: { name: '', email: '', message: '' }, touched: { name: false, email: false, message: false } };

const renderFormErrors = () => {
  Object.keys(formState.errors).forEach((field) => {
    const message = formState.touched[field] ? formState.errors[field] : '';
    $(`#error-${field}`).textContent = message;
    $(`#group-${field}`).classList.toggle('invalid', Boolean(message));
    $(`#${field}`).setAttribute('aria-invalid', String(Boolean(message)));
  });
};

const validateField = (field) => {
  formState.errors[field] = validators[field](form.elements[field].value);
};

Object.keys(validators).forEach((field) => {
  const input = form.elements[field];
  input.addEventListener('input', () => {
    formState.touched[field] = true;
    validateField(field);
    renderFormErrors();
    formResult.classList.add('hidden');
  });
  input.addEventListener('blur', () => {
    formState.touched[field] = true;
    validateField(field);
    renderFormErrors();
  });
});

const showFormResult = (text, type) => {
  formResult.textContent = text;
  formResult.className = `form-result ${type}`;
};

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  Object.keys(validators).forEach((field) => { formState.touched[field] = true; validateField(field); });
  renderFormErrors();

  const firstInvalid = Object.keys(formState.errors).find((field) => formState.errors[field]);
  if (firstInvalid) { form.elements[firstInvalid].focus(); return; }

  submitBtn.disabled = true;
  submitBtn.textContent = '보내는 중...';
  try {
    if (CONFIG.FORMSPREE_ENDPOINT) {   // 보너스: 실제 이메일 전송 (Formspree)
      const response = await fetch(CONFIG.FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form),
      });
      if (!response.ok) throw new Error('전송 실패');
    }
    showFormResult('메시지가 전송되었습니다. 감사합니다!', 'success');
    form.reset();
    Object.keys(formState.touched).forEach((field) => { formState.touched[field] = false; formState.errors[field] = ''; });
    renderFormErrors();
  } catch (error) {
    showFormResult('전송에 실패했습니다. 잠시 후 다시 시도해 주세요.', 'fail');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = '보내기';
  }
});

/* ================================================================
   8. Footer 연도
================================================================ */
$('#year').textContent = new Date().getFullYear();