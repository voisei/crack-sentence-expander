// ==UserScript==
// @name         크랙 문장 부풀리기 (Gemini) · 풀기능 모바일 수정판
// @namespace    https://crack.wrtn.ai
// @version      6.28.0
// @author       me
// @description  크랙 서버에서 최신 턴부터 거꾸로 정확히 불러오고, 채팅방별 장기기억(관계 변화·내 상태·할 일·있었던 일)을 자동 정리해 문장 부풀리기에 반영하는 경량판. Gemini 무료 키를 먼저 쓰고 한도를 다 쓰면 유료 키로 전환.
// @match        https://crack.wrtn.ai/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @grant        GM_xmlhttpRequest
// @connect      generativelanguage.googleapis.com
// @connect      crack-api.wrtn.ai
// @homepageURL  https://github.com/voisei/crack-sentence-expander
// @supportURL   https://github.com/voisei/crack-sentence-expander/issues
// @license      MIT
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    /*
     * v6.28.0
     * - 📏 결과는 무조건 2000자 미만: 길이·문체 규칙·다시 뽑기 피드백과 상관없이 공백까지 세어 1999자 이하로 나온다.
     *   · 처음부터 2000자 미만으로 쓰게 하고, 그래도 넘으면 한 번 줄여 달라고 한 번 더 요청한다(넘었을 때만).
     *   · 그래도 넘거나 요청이 실패하면 문장이 끝나는 자리에서 잘라 맞춘다.
     *   · 👤 NPC 프로필도 2000자 미만으로 맞춘다(추가 요청 없이 넘치는 뒷줄만 뺀다).
     *
     * v6.27.0
     * - 👤 NPC 프로필: 지금 상황에 맞는 NPC를 만들어 채팅방에 추가한다.
     *   · 메인 화면 🧠 옆 👤 NPC ➕ 버튼(또는 ⚙️ 설정 → 👤 NPC 프로필)에서 원하는 정보를 적고
     *     ✨ 버튼을 누르면, 최근 대화·장기기억·세계관을 읽어 이름·성격·말투·관계·등장 계기까지 채운다.
     *     비워 두고 누르면 지금 장면에 어울리는 인물을 알아서 정한다. 직접 쓰는 칸도 ➕로 추가할 수 있다.
     *   · 만든 NPC는 채팅방마다 따로 저장된다(최대 10명). 체크한 NPC만 늘리기에 들어간다.
     *   · NPC가 직접 말하는 것은 전지적 + 👥 조연 대사일 때만. 그 밖에는 겉모습·행동으로만 나온다.
     *   · 설정 동기화에서는 🧠 장기기억과 함께 "모든 채팅방" 항목으로 옮긴다.
     *
     * v6.26.0
     * - 🧹 키워드 지우기 버튼: ⚙️ 설정 맨 위 추천 페르소나의 키워드 입력 칸을 한 번에 비운다.
     *   (추천 결과 · 이름은 건드리지 않는다.)
     *   잘못 눌렀을 때를 위해 6초 동안 ↩️ 되돌리기로 바뀐다.
     *
     * v6.25.0
     * - 🌍 세계관 칸: 페르소나·문체처럼 ⚙️ 설정에서 칸을 ➕➖로 늘리고 빼며(최대 10칸),
     *   체크한 칸만 늘리기와 페르소나 추천에 들어간다. 쓰는 대로 자동 저장된다.
     *   · 세계관의 규칙·용어·분위기에 어긋나지 않게 쓰되, 설정을 설명하듯 늘어놓지 않는다.
     *   · 최근 대화와 충돌하면 최근 대화를 우선한다.
     *   · 설정 내보내기/가져오기에도 포함된다.
     *
     * v6.24.1
     * - 🎬 행동 칸을 크게: 기본 높이를 두 배쯤으로 키우고(대사 칸도 조금),
     *   글이 길어지면 칸이 내용에 맞춰 자동으로 늘어난다(행동 화면의 40%, 대사 30%까지).
     *   모바일에서 걸려 있던 105px 높이 상한을 두 칸에서는 풀었다.
     * - ⚡ 자주 쓰는 말 버튼 줄이 두 줄로 넘어가 자리를 차지하던 것을 한 줄로 줄였다.
     *   🧹 싹 지우기는 아이콘(🧹)만 남겼다.
     *
     * v6.24.0
     * - 🧹 싹 지우기 버튼: 대사 · 행동 칸에 쓴 글을 한 번에 지운다.
     *   잘못 눌렀을 때를 위해 6초 동안 ↩️ 되돌리기로 바뀐다.
     *
     * v6.23.0
     * - ⚡ 자주 쓰는 말 버튼: "며칠후," "스킵," "모든 행위가 끝난후," 를 한 번 눌러 넣는다(쉼표 포함).
     *   마지막으로 쓰던 칸(대사 · 행동 · 결과 수정 칸)에 들어가고, 쓰던 칸이 없으면 행동 칸에 들어간다.
     *   글을 쓰던 중이면 커서 자리에, 아니면 맨 뒤에 붙는다.
     *
     * v6.22.0
     * - ✏️ 수정 버튼: 나온 결과를 직접 고칠 수 있다. 누르면 결과가 글 쓰는 칸으로 바뀌고,
     *   고친 내용은 바로 반영된다(채팅창에 넣기·복사·나눠 보내기 모두 고친 글 그대로).
     * - 🔄 다시 뽑기 피드백: 다시 뽑기를 누르면 "왜 다시 뽑는지" 적는 칸이 열린다.
     *   적은 이유와 이전 결과를 함께 보내 그 점을 고쳐서 다시 쓴다. 비워 두면 예전처럼 그냥 다시 뽑는다.
     *
     * v6.21.0
     * - ✂️ 긴 글 나눠 보내기: 부풀린 글이 한 번에 보낼 수 있는 글자 수(기본 2000자)를 넘으면
     *   문단 단위로 고르게 나눠 2~3번에 걸쳐 차례로 보낸다.
     *   · 💬 버튼이 "✂️ N번에 나눠 보내기"로 바뀐다. 누르면 첫 조각을 보내고,
     *     상대 답장이 끝난 것을 확인한 뒤 다음 조각을 알아서 보낸다.
     *   · 보내는 동안 창은 접히고 ✨ 버튼에 1/3, 2/3… 진행 상황이 뜬다. 다시 누르면 ⏹ 멈출 수 있다.
     *   · 전송 버튼을 못 찾거나 답장 확인이 안 되면 멈추고, "남은 조각 이어 보내기"로 이어 갈 수 있다.
     *   · 대사·지문 문단은 쪼개지 않는다. 한 문단이 통째로 한도를 넘을 때만 문장 단위로 자른다.
     *   · ⚙️ 설정 → ✂️ 긴 글 나눠 보내기에서 끄거나 글자 수를 바꿀 수 있다.
     *
     * v6.20.0
     * - 👥 조연 대사 버튼: 전지적일 때 🗣️ 상대 대사 옆에 나타난다. 켜면 메인 상대 캐릭터가 아닌
     *   조연·NPC(점원, 동료, 가족, 행인 등)의 짧은 대사(1~3마디)까지 함께 쓴다.
     *   두 버튼은 따로 켜고 끌 수 있다. 조연이 줄거리를 바꾸는 결정·새 정보를 내놓는 것은 막는다.
     *
     * v6.19.0
     * - 👁️ 전지적 시점을 더 전지적으로: 서술자가 상대 캐릭터의 반응(2~3문장)과
     *   속마음까지 짧게 서술할 수 있다. (기록에 드러난 성격·감정선에 근거해서만)
     * - 🗣️ 상대 대사 버튼: 전지적을 고르면 나타난다. 켜면 상대 캐릭터의 짧은 대사(1~3마디)까지
     *   함께 쓴다. 꺼 두면 예전처럼 상대 대사는 쓰지 않는다.
     *   켜도 상대의 큰 결정(수락·거절·고백·떠남 등)은 대신 정하지 않는다.
     *
     * v6.18.0
     * - 👁️ 전지적 작가 시점 추가 (1인칭 · 3인칭 · 전지적)
     *   · 서술자가 장면 전체를 내려다보며 분위기·공간을 묘사하고,
     *     상대 캐릭터의 겉으로 드러나는 작은 반응(시선·숨·손끝 등)을 1~2문장까지 그릴 수 있다.
     *   · 상대 속마음은 "~듯했다" 수준의 짐작만, 복선·암시는 짧게 한 줄까지.
     *   · 상대 캐릭터의 대사·대답·결정·다음 행동은 여전히 쓰지 않는다(탈취 금지).
     *
     * v6.17.0
     * - ➕➖ 페르소나·문체 칸을 원하는 만큼 늘리고 뺄 수 있다(각 최대 10칸).
     *   칸에 쓰는 내용은 손을 멈추면 자동 저장된다. 꺼 둔 칸은 흐리게 보인다.
     * - 📱 모바일 버벅임 줄이기
     *   · 첫 턴 전 화면을 계속 지켜보던 감시(MutationObserver)를 없앴다.
     *     턴 번호가 없는 채팅방에서는 이 감시가 끝나지 않고, 답장이 올라오는 동안
     *     1.5초마다 화면 배치를 다시 계산시키고 있었다. 이제 필요할 때 한 번만 읽는다.
     *   · 스크롤로 주소창이 접힐 때마다 위치를 다시 계산하던 것을 묶어서 한 번만 하고,
     *     화면 크기가 그대로면 건너뛴다. 의미 없던 visualViewport 스크롤 감시는 뺐다.
     *   · 창 끌기를 프레임당 한 번만 처리한다.
     *   · 패널에서 치는 글자가 크랙 페이지의 단축키 처리로 새지 않게 막는다.
     *   · 시간 계산용 날짜 포맷터를 매번 새로 만들지 않고 재사용한다.
     * - 🔄 설정 내보내기 코드 짧게
     *   · 압축 코드(CSE2) + 모델 목록 제외 + 장기기억·비용 기록·API 키는 체크로 선택.
     *   · 코드를 화면 칸에 쏟아내지 않고 바로 복사한다. 휴대폰이 막으면 한 번 더 누르면 복사.
     *   · 💾 파일로 저장 / 📂 파일 불러오기. 칸이 비어 있으면 📥 가져오기가 클립보드에서 바로 읽는다.
     *   · 예전 코드(CSE1)도 그대로 가져올 수 있다.
     *
     * v6.16.0
     * - 🧠 장기기억 적용 체크: 끄면 늘리기·페르소나 추천에 장기기억을 넣지 않고 자동 정리도 쉰다.
     * - 🚫 구글이 막은 요청(PROHIBITED_CONTENT 등)을 기록해, 같은 대화·기억·설정으로 다시 누르면
     *   보내기 전에 물어본다. 자동 장기기억 정리는 막혔던 구간을 다시 보내지 않는다.
     *   막힌 요청에 쓰인 토큰도 비용 기록에 남기고, 키·크레딧 문제가 아니라고 알려 준다.
     *
     * v6.15.1
     * - ✍️ 문체 칸을 크게: 기본 높이를 넉넉하게 잡고(모바일 105px 상한 해제),
     *   글이 길어지면 칸이 내용에 맞춰 자동으로 늘어난다(화면 높이의 60%까지).
     *   손으로 늘린 크기는 줄이지 않는다.
     *
     * v6.15.0
     * - 🆓 무료 키를 먼저 쓰고, 그 모델의 하루 무료 한도를 다 쓰면 💳 유료 키로 자동 전환한다.
     *   분당 한도는 잠깐 기다렸다 무료로 다시 시도한다. 무료 요청은 비용 ₩0으로 기록한다.
     *
     * v6.14.0
     * - 턴 불러오기: 크랙 서버에서 최신 메시지부터 거꾸로(역순) 페이지를 넘기며
     *   "유저 메시지 N개 = N턴"을 정확히 맞춰 가져온다. 첫 턴 바로 앞 캐릭터 메시지도 함께.
     *   서버에서 못 불러오면 화면(DOM)에서 읽는 기존 방식으로 자동 전환한다.
     * - 장기기억: 채팅방마다 관계 변화 / 내 캐릭터의 현재 상태 / 해야 할 일 / 있었던 일을
     *   저장하고, 새 대화가 일정 턴 쌓이면 ✨늘리기 뒤에 자동으로 정리한다.
     *   정리된 기억은 프롬프트에 들어가 관계 단계·현재 상태에 맞게 문장이 바뀐다.
     *   기본 페르소나 칸은 건드리지 않고, 기억이 페르소나보다 우선하도록 지시한다.
     *
     * v6.13.0 성능 개선 메모
     * - 채팅 화면이 바뀔 때마다 "전체 메시지"를 다시 읽던 백그라운드 감시를 없앴다.
     *   이제 ✨늘리기 / 🔍미리보기 / 페르소나 추천 버튼을 누를 때만 최신 턴 몇 개를 읽는다.
     * - 턴 방향(최신이 위인지 아래인지) 판정은 목록 양 끝 일부만 표본으로 읽는다.
     * - innerText(화면 배치를 강제로 다시 계산시킴) 대신 textContent를 쓴다.
     * - 메시지마다 입력창을 다시 찾던 중복 계산을 없앴다.
     * - 채팅방마다 최대 300개씩 쌓이던 맥락 캐시를 "현재 방 40개"로 줄이고,
     *   예전 캐시는 한 번 정리한다.
     * - 화면 크기 변화 대응은 프레임당 한 번만 실행하고, 위치가 같으면 스타일을 다시 쓰지 않는다.
     */

    /* =========================
     * 저장 키
     * ========================= */
    const K_APIKEY = 'se_gemini_key';            /* 💳 유료(또는 기본) 키 */
    const K_APIKEY_FREE = 'se_gemini_key_free';  /* 🆓 무료 키 · 먼저 사용 */
    const K_FREE_STATE = 'se_free_state_v1';
    const K_MODEL = 'se_gemini_model';
    const K_MODELLIST = 'se_model_list';

    const K_PERSONAS = 'se_personas';
    const K_PERSONA_HINT = 'se_persona_hint';
    const K_STYLES = 'se_styles';
    const K_WORLDS = 'se_worlds';                /* 🌍 세계관 칸 */
    const K_NPC_BASE = 'se_npc_v1';              /* 👤 NPC 프로필 칸 (채팅방별) */
    const K_NPC_HINT = 'se_npc_hint';

    const K_NAME = 'se_name';
    const K_POV = 'se_pov';
    const K_LENGTH = 'se_length';
    const K_OMNI_TALK = 'se_omni_talk';          /* 전지적 시점에서 상대 대사까지 쓸지 */
    const K_OMNI_NPC = 'se_omni_npc';            /* 전지적 시점에서 조연·NPC 대사까지 쓸지 */

    const K_POS = 'se_panel_pos';
    const K_FABPOS = 'se_fab_pos2';
    const K_OPEN = 'se_panel_open';

    const K_CTX_ON = 'se_ctx_on';
    const K_CTX_N = 'se_ctx_n';
    const K_CTX_LITE = 'se_ctx_lite_v1';
    const K_STORY_BOOTSTRAP_BASE = 'se_ctx_story_bootstrap_v5';
    const K_CLEANUP = 'se_storage_cleanup_v1';
    const LEGACY_CTX_PREFIX = 'se_ctx_cache';
    const LEGACY_BOOTSTRAP_PREFIX = 'se_ctx_story_bootstrap';

    const K_COST_ON = 'se_cost_on';
    const K_COST_USDKRW = 'se_cost_usdkrw';
    const K_COST_TOTAL_USD = 'se_cost_total_usd';
    const K_COST_TOTAL_IN = 'se_cost_total_input_tokens';
    const K_COST_TOTAL_OUT = 'se_cost_total_output_tokens';
    const K_COST_REQ_COUNT = 'se_cost_request_count';
    const K_COST_LOG = 'se_cost_log';

    const K_SYNC_OPTS = 'se_sync_opts_v1';       /* 내보내기 체크(키·기억·비용) */

    /* ✂️ 긴 글 나눠 보내기 */
    const K_SPLIT_ON = 'se_split_on';
    const K_SPLIT_MAX = 'se_split_max';
    const SPLIT_DEFAULT_MAX = 2000;              /* 한 번에 보낼 수 있는 글자 수 */
    const OUTPUT_MAX = 1999;                     /* 부풀린 글·NPC 프로필은 무조건 2000자 미만 */
    const SPLIT_LIMIT_MIN = 200;
    const SPLIT_LIMIT_MAX = 20000;
    const SPLIT_POLL_MS = 700;                   /* 답장이 끝났는지 살피는 간격 */
    const SPLIT_QUIET_MS = 3500;                 /* 화면 글자가 이만큼 안 변하면 답장이 멈춘 것으로 본다 */
    const SPLIT_API_POLL_MS = 2500;
    const SPLIT_DOM_MIN_WAIT_MS = 6000;
    const SPLIT_REPLY_TIMEOUT_MS = 5 * 60 * 1000;
    const SPLIT_SEND_CONFIRM_MS = 8000;          /* 전송 뒤 입력창이 비워지길 기다리는 시간 */
    const SPLIT_FIRST_BUTTON_WAIT_MS = 6000;
    const SPLIT_BUTTON_WAIT_MS = 30000;

    const PANEL_ID = 'se-panel';
    const FAB_ID = 'se-fab';
    const EDGE = 12;
    const SLOT_MAX = 10;                         /* 페르소나·문체 칸 최대 개수 */
    const CTX_CACHE_LIMIT = 40;
    const STORY_BOOTSTRAP_LIMIT = 6;
    const TURN_SAMPLE = 8;
    const CTX_MAX_TURNS = 100;
    const FREE_RECHECK_MS = 30 * 60 * 1000;
    const FREE_MINUTE_WAIT_MAX = 20;

    /* 크랙 서버 / 장기기억 */
    const CRACK_API_BASE = 'https://crack-api.wrtn.ai/crack-gen/v3/chats';
    const K_MEM_BASE = 'se_mem_v1';
    const K_MEM_AUTO = 'se_mem_auto';
    const K_MEM_USE = 'se_mem_use';              /* 장기기억을 프롬프트에 넣을지 */
    const K_BLOCK_GUARD = 'se_block_guard_v1';   /* 구글에 막힌 요청 기록 */
    const BLOCK_GUARD_TTL = 12 * 60 * 60 * 1000;
    const BLOCK_GUARD_LIMIT = 40;
    const BLOCK_REASONS = new Set([
        'PROHIBITED_CONTENT', 'SAFETY', 'BLOCKLIST', 'SPII', 'IMAGE_SAFETY'
    ]);
    const K_MEM_EVERY = 'se_mem_every';
    const MEM_CHUNK_TURNS = 15;
    const MEM_FIRST_TURNS = 20;
    const MEM_AUTO_MAX_TURNS = 30;
    const MEM_MANUAL_MAX_TURNS = 60;
    const MEM_PROMPT_RECENT_EVENTS = 12;
    const MEM_PROMPT_RELATED_EVENTS = 6;
    const MEM_LIMITS = {
        relationships: 15,
        userState: 12,
        todosOpen: 20,
        todosDone: 5,
        events: 120
    };

    /* 설정 동기화에 넣을 항목.
     * 모델 목록은 다시 불러오면 되므로 빼서 코드를 짧게 한다. */
    const SYNC_BASE_KEYS = [
        K_MODEL, K_PERSONAS, K_PERSONA_HINT, K_STYLES, K_WORLDS,
        K_NAME, K_POV, K_OMNI_TALK, K_OMNI_NPC, K_LENGTH, K_CTX_N,
        K_COST_ON, K_COST_USDKRW,
        K_MEM_AUTO, K_MEM_EVERY, K_MEM_USE,
        K_SPLIT_ON, K_SPLIT_MAX
    ];
    const SYNC_SECRET_KEYS = [K_APIKEY, K_APIKEY_FREE];
    const SYNC_COST_KEYS = [
        K_COST_TOTAL_USD, K_COST_TOTAL_IN, K_COST_TOTAL_OUT,
        K_COST_REQ_COUNT, K_COST_LOG
    ];
    /* 가져오기는 예전 코드에 들어 있던 항목까지 받아 준다. */
    const SYNC_IMPORT_KEYS = [
        ...SYNC_BASE_KEYS, ...SYNC_SECRET_KEYS, ...SYNC_COST_KEYS,
        K_MODELLIST, K_CTX_ON
    ];

    const DEFAULT_MODELS = [
        { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
        { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
        { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite' }
    ];

    const LENGTHS = {
        three: {
            label: '세줄',
            guide: '대사와 서술을 합쳐 3문장 안팎으로 짧고 압축적으로.'
        },
        short: {
            label: '짧게',
            guide: '간결하게 핵심만 자연스럽게 살을 붙여서.'
        },
        medium: {
            label: '중간',
            guide: '감각 묘사와 감정을 적당히 풀어 자연스러운 분량으로.'
        },
        long: {
            label: '길게',
            guide: '풍부한 문학적 묘사와 내면 묘사를 충분히 펼쳐 길게. 단, 1,600자 안팎에서 마무리한다.'
        }
    };

    let bootstrapTimer = null;
    let routeTimer = null;
    let lastUrl = location.href;
    let lastCtxSaveSig = '';
    let memoryBusy = false;
    let refreshMemoryUI = null;
    let refreshNpcUI = null;

    /* =========================
     * 공통 유틸
     * ========================= */
    function isVisible(el) {
        if (!el || !el.getBoundingClientRect) return false;

        const rect = el.getBoundingClientRect();
        const style = getComputedStyle(el);

        return (
            rect.width > 2 &&
            rect.height > 2 &&
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            style.opacity !== '0'
        );
    }

    let stableViewportHeight = window.visualViewport
        ? window.visualViewport.height
        : window.innerHeight;

    function isTypingElement(element) {
        if (!element) return false;

        const tag = String(element.tagName || '').toLowerCase();

        return (
            tag === 'textarea' ||
            tag === 'input' ||
            element.isContentEditable
        );
    }

    function isSoftKeyboardOpen() {
        const vv = window.visualViewport;
        if (!vv) return false;

        const focused = isTypingElement(document.activeElement);
        const heightLoss = stableViewportHeight - vv.height;

        /* 키보드가 닫힌 상태에서만 기준 높이를 갱신한다. */
        if (!focused && vv.height > stableViewportHeight - 40) {
            stableViewportHeight = Math.max(stableViewportHeight, vv.height);
        }

        return focused && heightLoss > 120;
    }

    function getViewport() {
        const vv = window.visualViewport;

        /*
         * position: fixed의 left/top은 레이아웃 뷰포트의 0,0을 기준으로 한다.
         * 모바일 키보드가 열릴 때 변하는 visualViewport.offsetTop/offsetLeft를
         * 다시 더하면 브라우저의 화면 이동값과 중복되어 패널이 아래로 밀릴 수 있다.
         */
        return {
            left: 0,
            top: 0,
            width: vv ? vv.width : window.innerWidth,
            height: vv ? vv.height : window.innerHeight
        };
    }

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    /* 화면에 안 보이는 임시 칸으로 복사하는 예비 방법 (iOS 포함) */
    function copyByTextarea(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText =
            'position:fixed;top:0;left:0;width:1px;height:1px;' +
            'opacity:0;font-size:16px;border:0;padding:0;';
        document.body.appendChild(ta);

        let ok = false;
        try {
            ta.focus();
            ta.select();
            try {
                ta.setSelectionRange(0, text.length);
            } catch (_) {}
            ok = document.execCommand('copy');
        } catch (_) {
            ok = false;
        } finally {
            ta.remove();
        }

        return ok;
    }

    function copyToClipboard(text) {
        const fallback = () => copyByTextarea(text)
            ? Promise.resolve()
            : Promise.reject(new Error('복사 실패'));

        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text).catch(fallback);
        }

        return fallback();
    }

    /* 긴 목록에서 앞쪽 size개 + 뒤쪽 size개의 인덱스만 고른다. */
    function sampleIndexes(length, size) {
        if (length <= 0) return [];
        if (length <= size * 2) {
            return Array.from({ length }, (_, index) => index);
        }

        const out = [];
        for (let i = 0; i < size; i++) out.push(i);
        for (let i = length - size; i < length; i++) out.push(i);
        return out;
    }

    /* =========================
     * 설정 코드 압축 / 풀기
     * ========================= */
    function bytesToBase64(bytes, urlSafe) {
        let binary = '';
        const CHUNK = 0x8000;

        for (let i = 0; i < bytes.length; i += CHUNK) {
            binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
        }

        const b64 = btoa(binary);
        return urlSafe
            ? b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
            : b64;
    }

    function base64ToBytes(text) {
        /* 메신저가 끼워 넣은 줄바꿈·공백 등은 버린다. 일반/URL용 base64 둘 다 읽는다. */
        let b64 = String(text || '')
            .replace(/[^A-Za-z0-9+/=_-]/g, '')
            .replace(/-/g, '+')
            .replace(/_/g, '/')
            .replace(/=+$/, '');

        while (b64.length % 4) b64 += '=';

        const binary = atob(b64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return bytes;
    }

    function canCompress() {
        return (
            typeof CompressionStream === 'function' &&
            typeof DecompressionStream === 'function' &&
            typeof Blob === 'function' &&
            typeof Response === 'function' &&
            typeof Blob.prototype.stream === 'function'
        );
    }

    async function pipeBytes(bytes, stream) {
        const piped = new Blob([bytes]).stream().pipeThrough(stream);
        return new Uint8Array(await new Response(piped).arrayBuffer());
    }

    async function encodeSyncCode(payload) {
        const bytes = new TextEncoder().encode(JSON.stringify(payload));

        if (canCompress()) {
            try {
                const packed = await pipeBytes(bytes, new CompressionStream('deflate'));
                return 'CSE2:' + bytesToBase64(packed, true);
            } catch (_) {}
        }

        /* 압축을 못 하는 브라우저는 예전 형식으로 (예전 버전에서도 읽힘) */
        return 'CSE1:' + bytesToBase64(bytes, false);
    }

    async function decodeSyncCode(raw) {
        const text = String(raw || '')
            .trim()
            .replace(/^```(?:txt|json|js)?/i, '')
            .replace(/```$/i, '')
            .trim();

        const prefix = text.slice(0, 5).toUpperCase();

        if (prefix === 'CSE2:') {
            if (!canCompress()) {
                throw new Error('이 브라우저는 압축 코드를 못 풀어요');
            }
            const bytes = base64ToBytes(text.slice(5));
            const unpacked = await pipeBytes(bytes, new DecompressionStream('deflate'));
            return JSON.parse(new TextDecoder().decode(unpacked));
        }

        if (prefix === 'CSE1:') {
            return JSON.parse(new TextDecoder().decode(base64ToBytes(text.slice(5))));
        }

        return JSON.parse(text);
    }

    function downloadTextFile(filename, text) {
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = filename;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();

        setTimeout(() => {
            link.remove();
            URL.revokeObjectURL(url);
        }, 4000);
    }

    function readFileText(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('파일을 읽지 못했어요.'));
            reader.readAsText(file);
        });
    }

    /* =========================
     * 예전 저장소 정리 (한 번만)
     * ========================= */
    function cleanupLegacyStorage() {
        try {
            if (GM_getValue(K_CLEANUP, false)) return;
            if (
                typeof GM_listValues !== 'function' ||
                typeof GM_deleteValue !== 'function'
            ) {
                return;
            }

            const keys = GM_listValues() || [];

            for (const key of keys) {
                const name = String(key);
                const legacyCache = name.startsWith(LEGACY_CTX_PREFIX);
                const legacyBootstrap =
                    name.startsWith(LEGACY_BOOTSTRAP_PREFIX) &&
                    !name.startsWith(K_STORY_BOOTSTRAP_BASE);

                if (legacyCache || legacyBootstrap) {
                    GM_deleteValue(name);
                }
            }

            GM_setValue(K_CLEANUP, true);
        } catch (_) {}
    }

    /* =========================
     * 페르소나 / 문체 칸 (개수 자유, 최대 SLOT_MAX)
     * ========================= */
    function normalizeSlots(raw, minCount) {
        const list = Array.isArray(raw) ? raw.slice(0, SLOT_MAX) : [];
        const result = list.map(item => ({
            on: !!(item && item.on),
            name: item && item.name != null ? String(item.name) : '',
            text: item && item.text != null ? String(item.text) : ''
        }));

        while (result.length < minCount) {
            result.push({ on: false, name: '', text: '' });
        }

        return result;
    }

    /* 0번 칸은 맨 위 "추천 페르소나" 자리라서 항상 있다. */
    function getPersonaSlots() {
        return normalizeSlots(GM_getValue(K_PERSONAS, null), 1);
    }

    function getStyleSlots() {
        const raw = GM_getValue(K_STYLES, null);
        /* 한 번도 저장한 적 없으면 빈 칸 하나를 보여 준다. 다 뺐으면 0칸 그대로. */
        return normalizeSlots(raw, Array.isArray(raw) ? 0 : 1);
    }

    function getWorldSlots() {
        const raw = GM_getValue(K_WORLDS, null);
        return normalizeSlots(raw, Array.isArray(raw) ? 0 : 1);
    }

    /* 내보내기용: 내용이 빈 칸은 뺀다(앞쪽 keepFirst칸은 자리 유지). */
    function compactSlots(list, keepFirst) {
        return normalizeSlots(list, 0).filter((item, index) =>
            index < keepFirst || item.text.trim()
        );
    }

    /* 체크했고 내용이 있는 칸만 프롬프트용 글로 묶는다. */
    function joinActiveSlots(slots) {
        return slots
            .filter(item => item.on && item.text.trim())
            .map(item => {
                const name = item.name.trim();
                return (name ? '【' + name + '】\n' : '') + item.text.trim();
            })
            .join('\n\n');
    }

    function getActivePersona() {
        return joinActiveSlots(getPersonaSlots());
    }

    function getActiveWorld() {
        return joinActiveSlots(getWorldSlots());
    }

    function getActiveStyle() {
        return joinActiveSlots(getStyleSlots());
    }

    /* =========================
     * 👤 NPC 프로필 (채팅방별)
     * 지금 장면에 맞춰 만든 인물이라, 다른 방에 섞이지 않게 방마다 따로 저장한다.
     * ========================= */
    function getStoryNpcKey() {
        const storyId = getStoryId();
        return storyId ? K_NPC_BASE + '::story:' + storyId : '';
    }

    /* 채팅방이 아직 없는 시작 화면에서는 작품 단위로 잠시 보관한다. */
    function getNpcKey() {
        const chatId = getCrackChatId();
        if (chatId) return K_NPC_BASE + '::' + chatId;
        return getStoryNpcKey() || K_NPC_BASE + '::' + getCurrentRoomKey();
    }

    function isNpcStorageKey(key) {
        return String(key).startsWith(K_NPC_BASE + '::');
    }

    function getNpcSlots(key) {
        return normalizeSlots(GM_getValue(key || getNpcKey(), null), 0);
    }

    function saveNpcSlots(key, slots) {
        if (!key) return;

        if (slots.length) {
            GM_setValue(key, slots.map(item => ({ ...item })));
        } else if (GM_getValue(key, null) !== null) {
            /* NPC가 없는 방마다 빈 값이 쌓이지 않게 지운다. */
            if (typeof GM_deleteValue === 'function') GM_deleteValue(key);
            else GM_setValue(key, []);
        }
    }

    /* 시작 화면에서 만든 NPC를, 그 작품으로 처음 들어간 채팅방으로 옮긴다. */
    function adoptStoryNpcs() {
        const storyKey = getStoryNpcKey();
        const roomKey = getNpcKey();
        if (!storyKey || storyKey === roomKey) return;
        if (GM_getValue(roomKey, null) !== null) return;

        const slots = getNpcSlots(storyKey);
        if (!slots.length) return;

        saveNpcSlots(roomKey, slots);
        saveNpcSlots(storyKey, []);
    }

    function getActiveNpc() {
        return joinActiveSlots(getNpcSlots());
    }

    /* =========================
     * 맥락 캐시 (현재 채팅방 1개만, 가볍게)
     * ========================= */
    function getCurrentRoomKey() {
        return (location.pathname || '') +
            (location.search || '') +
            (location.hash || '');
    }

    function getCtxCache() {
        const stored = GM_getValue(K_CTX_LITE, null);
        if (!stored || typeof stored !== 'object') return [];
        if (stored.room !== getCurrentRoomKey()) return [];
        if (!Array.isArray(stored.records)) return [];

        return stored.records.filter(item => {
            return item && typeof item === 'object' &&
                typeof item.id === 'string' &&
                typeof item.text === 'string';
        });
    }

    function saveCtxCache(records) {
        const list = (Array.isArray(records) ? records : [])
            .slice(-CTX_CACHE_LIMIT)
            .map(item => ({
                id: String(item.id || ''),
                role: item.role || 'unknown',
                text: String(item.text || ''),
                turnNumber: Number.isFinite(item.turnNumber) ? item.turnNumber : null
            }));

        GM_setValue(K_CTX_LITE, {
            room: getCurrentRoomKey(),
            records: list
        });
    }

    function clearCtxCache() {
        lastCtxSaveSig = '';
        saveCtxCache([]);
    }

    function cleanContextLine(text) {
        const uiOnly = new Set([
            '복사', '다시 생성', '삭제', '수정', '공유',
            '좋아요', '싫어요', '더보기'
        ]);

        return String(text || '')
            .replace(/\/stories\/[^\s]+\/episodes\/[^\s]+/g, ' ')
            .replace(/^\s*\[\s*턴\s*\d+\s*[|｜][^\]]*\]\s*/gim, '')
            .replace(/^\s*\[[^\]]*\d+\s*일차[^\]]*\]\s*/gim, '')
            .replace(/\r/g, '')
            .split('\n')
            .map(line => line.replace(/[\t ]+/g, ' ').trim())
            .filter(line => line && !uiOnly.has(line))
            .join('\n')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
    }

    function isBadContextLine(line) {
        if (!line || line.length < 2 || line.length > 12000) return true;

        const exact = new Set([
            '문장 부풀리기', '대사', '행동', '1인칭', '3인칭', '전지적',
            '세줄', '짧게', '중간', '길게', '문학적으로 늘리기',
            '채팅창에 바로 넣기', '복사', '다시 뽑기', '설정',
            '저장', '닫기', '확인', '취소', '삭제', '수정', '뒤로',
            '추가', '최신순', '오래된순', '이 채팅방 캐시 지우기'
        ]);

        if (exact.has(line)) return true;
        if (/^✨?\s*문장 부풀리기/.test(line)) return true;
        if (/Gemini API|API 키|사용 가능한 모델|페르소나 자동추천/.test(line)) return true;
        if (/최근 대화 맥락 참고|맥락 미리보기/.test(line)) return true;
        if (/설정 동기화|내보내기|가져오기/.test(line)) return true;
        /* 글자·숫자가 하나도 없는 기호뿐인 줄만 버린다.
         * (예전 /^[\s\W_]+$/는 한글을 기호로 취급해 숫자 없는 한글 메시지를 통째로 버렸다.) */
        if (!/[\p{L}\p{N}]/u.test(line)) return true;
        return false;
    }

    function hashContextId(value) {
        let hash = 2166136261;
        const text = String(value || '');
        for (let i = 0; i < text.length; i++) {
            hash ^= text.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        return (hash >>> 0).toString(36);
    }

    function extractTurnNumber(value) {
        const text = String(value || '');
        const matches = [];

        /* [턴7 | ...], [턴 7|...], 턴#7, 턴: 7을 모두 인식한다. */
        const pattern = /(?:^|[\n\r\[【(])\s*턴\s*(?:#|:|-)?\s*(\d{1,6})(?=\s|[|｜\]】)>,.:;!?/\\-]|$)/gim;
        let match;

        while ((match = pattern.exec(text))) {
            const number = parseInt(match[1], 10);
            if (Number.isFinite(number)) matches.push(number);
        }

        return matches.length ? Math.max(...matches) : null;
    }

    function compareContextOrder(a, b) {
        const aTurn = Number.isFinite(a && a.turnNumber) ? a.turnNumber : null;
        const bTurn = Number.isFinite(b && b.turnNumber) ? b.turnNumber : null;

        if (aTurn !== null && bTurn !== null && aTurn !== bTurn) {
            return aTurn - bTurn;
        }

        if (aTurn !== null && bTurn === null) return 1;
        if (aTurn === null && bTurn !== null) return -1;

        const aTop = Number.isFinite(a && a.top) ? a.top : 0;
        const bTop = Number.isFinite(b && b.top) ? b.top : 0;
        if (aTop !== bTop) return aTop - bTop;

        const aDom = Number.isFinite(a && a.domIndex) ? a.domIndex : -1;
        const bDom = Number.isFinite(b && b.domIndex) ? b.domIndex : -1;
        return aDom - bDom;
    }

    function pickLatestContextRecord(records) {
        const list = (Array.isArray(records) ? records : []).filter(Boolean);
        if (!list.length) return null;

        const numbered = list.filter(item => Number.isFinite(item.turnNumber));
        if (numbered.length) {
            return numbered.reduce((latest, item) => {
                if (!latest || item.turnNumber > latest.turnNumber) return item;
                if (item.turnNumber === latest.turnNumber && item.distanceToInput < latest.distanceToInput) {
                    return item;
                }
                return latest;
            }, null);
        }

        const aboveInput = list.filter(item => item.nearInput || item.distanceToInput < 2600);
        const candidates = aboveInput.length ? aboveInput : list;

        return candidates.reduce((latest, item) => {
            if (!latest) return item;
            if (item.distanceToInput < latest.distanceToInput) return item;
            if (item.distanceToInput === latest.distanceToInput && item.top > latest.top) return item;
            return latest;
        }, null);
    }

    function normalizeContextRecord(record) {
        if (!record || typeof record !== 'object') return null;
        const text = cleanContextLine(record.text);
        if (isBadContextLine(text)) return null;

        return {
            id: String(record.id || ('fallback-' + hashContextId(text))),
            role: record.role === 'user' || record.role === 'assistant'
                ? record.role
                : 'unknown',
            text,
            turnNumber: Number.isFinite(record.turnNumber)
                ? record.turnNumber
                : null,
            nearInput: !!record.nearInput,
            domIndex: Number.isFinite(record.domIndex) ? record.domIndex : -1,
            top: Number.isFinite(record.top) ? record.top : 0,
            bottom: Number.isFinite(record.bottom) ? record.bottom : 0,
            distanceToInput: Number.isFinite(record.distanceToInput)
                ? record.distanceToInput
                : Number.POSITIVE_INFINITY
        };
    }

    /* 버튼을 눌러 읽은 최신 맥락만 저장한다(과거→최신 순서).
     * 예전처럼 화면이 바뀔 때마다 300개를 읽고 쓰지 않는다. */
    function rememberCtxLines(records) {
        const fresh = (Array.isArray(records) ? records : [])
            .filter(item => item && typeof item.text === 'string' && item.text);
        if (!fresh.length) return;

        const sig = getCurrentRoomKey() + '|' +
            fresh.map(item => item.id + ':' + item.text.length).join(',');
        if (sig === lastCtxSaveSig) return;

        lastCtxSaveSig = sig;
        saveCtxCache(fresh);
    }

    function getMessageSignature(group, contentEl) {
        const parts = [];
        let node = contentEl || group;

        for (let depth = 0; node && depth < 7; depth++, node = node.parentElement) {
            if (node === document.body) break;

            [
                'data-role', 'data-author', 'data-message-role',
                'data-testid', 'aria-label', 'data-side'
            ].forEach(name => {
                const value = node.getAttribute && node.getAttribute(name);
                if (value) parts.push(name + '=' + value);
            });

            if (node.id) parts.push('id=' + node.id);
            if (typeof node.className === 'string') parts.push('class=' + node.className);
            if (node === group) break;
        }

        return parts.join(' ').toLowerCase();
    }

    function detectMessageRole(group, contentEl) {
        const signature = getMessageSignature(group, contentEl);

        if (
            /(?:data-role|data-author|data-message-role)=(?:user|human|me)\b/.test(signature) ||
            /(?:data-testid|aria-label)=[^ ]*(?:user|human|mine)[^ ]*/.test(signature) ||
            /(?:user-message|message-user|chat-user|human-message|from-user|is-user)/.test(signature) ||
            /(?:사용자|내 메시지|나의 메시지)/.test(signature)
        ) return 'user';

        if (
            /(?:data-role|data-author|data-message-role)=(?:assistant|ai|bot|character|agent)\b/.test(signature) ||
            /(?:data-testid|aria-label)=[^ ]*(?:assistant|character|bot|agent)[^ ]*/.test(signature) ||
            /(?:assistant-message|message-assistant|ai-message|bot-message|character-message|from-assistant)/.test(signature) ||
            /(?:캐릭터 메시지|AI 메시지|어시스턴트)/.test(signature)
        ) return 'assistant';

        const target = contentEl || group;
        const rect = target && target.getBoundingClientRect
            ? target.getBoundingClientRect()
            : null;
        const style = target ? getComputedStyle(target) : null;

        if (style) {
            if (style.alignSelf === 'flex-end' || style.marginLeft === 'auto') return 'user';
            if (style.alignSelf === 'flex-start' || style.marginRight === 'auto') return 'assistant';
        }

        if (rect && rect.width > 0) {
            const viewport = getViewport();
            const center = rect.left + rect.width / 2;
            const viewportCenter = viewport.left + viewport.width / 2;
            if (center > viewportCenter + viewport.width * 0.10 && rect.width < viewport.width * 0.82) {
                return 'user';
            }
        }

        /* wrtn-markdown은 유저/캐릭터 양쪽에 쓰일 수 있으므로 역할 근거로 삼지 않는다. */
        return 'unknown';
    }

    const MESSAGE_NODE_SELECTORS = [
        '[data-role="user"]', '[data-role="assistant"]',
        '[data-message-role]', '[data-author]',
        '[data-testid*="user"]', '[data-testid*="assistant"]',
        '[data-testid*="message"]', '.wrtn-markdown',
        '[class*="whitespace-pre-wrap"]', '[class*="break-words"]'
    ].join(',');

    function getBestMessageNode(group) {
        const panelSelector = '#' + PANEL_ID;
        let best = null;
        let bestScore = Number.NEGATIVE_INFINITY;

        for (const el of group.querySelectorAll(MESSAGE_NODE_SELECTORS)) {
            if (el.closest(panelSelector)) continue;
            if (el.querySelector('textarea, input, select, button')) continue;

            /* 후보마다 텍스트 정리는 딱 한 번만 한다. */
            const text = cleanContextLine(getRawNodeText(el));
            if (text.length < 1 || text.length > 12000) continue;

            let score = Math.min(text.length, 5000);
            if (el.hasAttribute('data-role')) score += 12000;
            if (el.hasAttribute('data-message-role')) score += 12000;
            if (el.hasAttribute('data-author')) score += 12000;
            if ((el.getAttribute('data-testid') || '').toLowerCase().includes('message')) score += 7000;
            if (el.classList.contains('wrtn-markdown')) score += 4000;

            /* innerText는 화면 밖 메시지까지 배치 계산을 강제하므로 쓰지 않는다. */
            let equivalentChild = false;
            for (const child of el.children) {
                const childText = cleanContextLine(getRawNodeText(child));
                if (childText && childText.length >= text.length * 0.88) {
                    equivalentChild = true;
                    break;
                }
            }
            if (equivalentChild) score -= 8000;

            if (score > bestScore) {
                bestScore = score;
                best = el;
            }
        }

        return best || group;
    }

    function formatContextMessage(role, text) {
        const label = role === 'user'
            ? '유저'
            : role === 'assistant'
                ? '상대 캐릭터'
                : '역할 미확인';
        return '[' + label + ']\n' + text;
    }

    function getRawNodeText(node) {
        if (!node) return '';

        /* 크랙은 화면 밖 메시지에 content-visibility를 사용하기 때문에
         * innerText는 일부만 반환되거나 배치 계산을 강제한다. textContent만 쓴다. */
        return String(node.textContent || '');
    }

    function getInputTop() {
        const input = findChatInput();
        return input ? input.getBoundingClientRect().top : window.innerHeight;
    }

    /* 실제 채팅 목록을 최신→과거 순서로 반환한다.
     * 크랙의 실제 구조는 다음과 같다.
     *   <div class="flex flex-col-reverse ...">
     *     <div data-message-group-id>턴 7</div>  ← DOM 첫 번째, 실제 최신
     *     <div data-message-group-id>유저</div>
     *     <div data-message-group-id>턴 6</div>
     *     ...
     * 같은 부모의 직계 자식 메시지 그룹만 골라 DOM 방향을 판정한다.
     * 성능: 턴 번호는 목록 양 끝 TURN_SAMPLE개씩만 읽는다.
     * 최신 턴은 항상 목록의 한쪽 끝에 있으므로 이것으로 충분하다. */
    function getLiveMessageGroupsNewestFirst(inputTopHint) {
        const panel = document.getElementById(PANEL_ID);

        const allGroups = Array.from(
            document.querySelectorAll('[data-message-group-id]')
        ).filter(group => {
            if (!group || !group.isConnected || !group.parentElement) return false;
            if (panel && panel.contains(group)) return false;
            return true;
        });

        if (!allGroups.length) return [];

        const turnCache = new Map();
        const turnOf = group => {
            if (!turnCache.has(group)) {
                turnCache.set(group, extractTurnNumber(getRawNodeText(group)));
            }
            return turnCache.get(group);
        };

        const readSampledTurns = groups => {
            let numbered = sampleIndexes(groups.length, TURN_SAMPLE)
                .map(index => ({
                    group: groups[index],
                    index,
                    turn: turnOf(groups[index])
                }))
                .filter(item => Number.isFinite(item.turn));

            /* 표본에서 번호를 2개 미만 찾으면 방향을 판정할 수 없으므로
             * 그때만 전체를 읽는다(드문 경우). */
            if (numbered.length < 2 && groups.length > TURN_SAMPLE * 2) {
                numbered = groups
                    .map((group, index) => ({ group, index, turn: turnOf(group) }))
                    .filter(item => Number.isFinite(item.turn));
            }

            return numbered;
        };

        let inputTop = Number.isFinite(inputTopHint) ? inputTopHint : null;
        const resolveInputTop = () => {
            if (inputTop === null) inputTop = getInputTop();
            return inputTop;
        };

        const parents = new Set(allGroups.map(group => group.parentElement));
        const candidates = [];

        for (const parent of parents) {
            /* querySelectorAll이 아니라 직계 자식만 사용한다.
             * 사이드바·숨은 복제 목록·중첩 그룹이 섞이는 것을 차단한다. */
            const groups = Array.from(parent.children || []).filter(child => {
                return child &&
                    child.nodeType === 1 &&
                    child.hasAttribute('data-message-group-id') &&
                    (!panel || !panel.contains(child));
            });

            if (groups.length < 2) continue;

            const numbered = readSampledTurns(groups);
            if (!numbered.length) continue;

            let maxItem = numbered[0];
            let minItem = numbered[0];

            for (const item of numbered) {
                if (item.turn > maxItem.turn) maxItem = item;
                if (item.turn < minItem.turn) minItem = item;
            }

            const maxRect = maxItem.group.getBoundingClientRect();

            candidates.push({
                parent,
                groups,
                maxTurn: maxItem.turn,
                minTurn: minItem.turn,
                maxIndex: maxItem.index,
                minIndex: minItem.index,
                distanceToInput: Math.abs(resolveInputTop() - maxRect.bottom)
            });
        }

        if (!candidates.length) {
            /* 구조가 바뀐 경우에만 전체 그룹을 보조값으로 쓴다. */
            const fallback = allGroups.slice();
            const numbered = readSampledTurns(fallback);

            if (numbered.length >= 2) {
                const maxItem = numbered.reduce((a, b) =>
                    !a || b.turn > a.turn ? b : a, null);
                const minItem = numbered.reduce((a, b) =>
                    !a || b.turn < a.turn ? b : a, null);
                if (maxItem.index > minItem.index) fallback.reverse();
            }

            return fallback;
        }

        /* 가장 큰 턴 번호가 있는 실제 대화 컨테이너를 우선한다.
         * 같은 턴이면 입력창에 가까운 컨테이너, 그다음 메시지가 많은 컨테이너. */
        candidates.sort((a, b) => {
            if (a.maxTurn !== b.maxTurn) return b.maxTurn - a.maxTurn;
            if (a.distanceToInput !== b.distanceToInput) {
                return a.distanceToInput - b.distanceToInput;
            }
            return b.groups.length - a.groups.length;
        });

        const picked = candidates[0];
        let groups = picked.groups.slice();

        /* 턴 번호 위치로 DOM 방향을 자동 보정한다. */
        const domIsNewestFirst = picked.maxIndex < picked.minIndex;
        if (!domIsNewestFirst) groups.reverse();

        /* 최신 턴보다 앞에 광고·시스템 그룹이 끼어 있을 경우 제거한다.
         * 최신 턴은 앞쪽 표본 범위 안에 있으므로 그 범위만 찾는다. */
        const searchLimit = Math.min(groups.length, TURN_SAMPLE * 2 + 2);
        let latestIndex = -1;

        for (let i = 0; i < searchLimit; i++) {
            if (turnOf(groups[i]) === picked.maxTurn) {
                latestIndex = i;
                break;
            }
        }

        if (latestIndex > 0) groups = groups.slice(latestIndex);

        return groups;
    }

    function recordFromMessageGroup(group, index, inputTop) {
        if (!group) return null;

        const contentEl = getBestMessageNode(group);
        const rawGroupText = getRawNodeText(group);
        const rawContentText = contentEl === group
            ? rawGroupText
            : getRawNodeText(contentEl);

        /* 최신 턴은 아직 스트리밍 중이거나 내부 후보 노드가 비어 있을 수 있다.
         * 이때 해당 턴을 통째로 버리지 말고 메시지 그룹 전체 텍스트로 복구한다. */
        let text = cleanContextLine(rawContentText);
        if (isBadContextLine(text) && contentEl !== group) {
            text = cleanContextLine(rawGroupText);
        }
        if (isBadContextLine(text)) return null;

        const baseTop = Number.isFinite(inputTop) ? inputTop : getInputTop();
        const rect = group.getBoundingClientRect();
        const rawId = group.getAttribute('data-message-group-id') || '';

        return normalizeContextRecord({
            id: rawId || ('group-' + hashContextId(text + '|' + index)),
            text,
            turnNumber: extractTurnNumber(rawGroupText) ?? extractTurnNumber(rawContentText),
            role: detectMessageRole(group, contentEl),
            top: Number.isFinite(rect.top) ? rect.top : index,
            bottom: Number.isFinite(rect.bottom) ? rect.bottom : index,
            distanceToInput: Number.isFinite(rect.bottom)
                ? Math.abs(baseTop - rect.bottom)
                : Number.POSITIVE_INFINITY,
            domIndex: index,
            nearInput: true
        });
    }

    /* 최신 메시지부터 필요한 만큼만 읽는다.
     * turnCount개의 턴과 minRecords개의 메시지를 모으면 즉시 멈춘다. */
    function scanRecentRecords(turnCount, minRecords) {
        const wantTurns = clamp(parseInt(turnCount, 10) || 6, 1, CTX_MAX_TURNS);
        const wantRecords = Math.max(1, parseInt(minRecords, 10) || 1);
        const inputTop = getInputTop();
        const groups = getLiveMessageGroupsNewestFirst(inputTop);
        const cap = Math.min(groups.length, wantTurns * 4 + 12);
        const records = [];
        const seenTurns = new Set();

        for (let i = 0; i < cap; i++) {
            const record = recordFromMessageGroup(groups[i], i, inputTop);
            if (!record) continue;

            records.push(record);

            if (Number.isFinite(record.turnNumber)) {
                seenTurns.add(record.turnNumber);
            }

            if (seenTurns.size >= wantTurns && records.length >= wantRecords) break;
        }

        /* records는 최신→과거 순서 */
        return { groups, records, inputTop };
    }

    function inferMissingRoles(entries) {
        const hasKnownRole = entries.some(item => item.role !== 'unknown');
        if (!hasKnownRole && entries.length) {
            let role = 'assistant';
            for (let i = entries.length - 1; i >= 0; i--) {
                entries[i].role = role;
                role = role === 'assistant' ? 'user' : 'assistant';
            }
            return entries;
        }

        for (let i = entries.length - 1; i >= 0; i--) {
            if (entries[i].role !== 'unknown') continue;
            const next = i + 1 < entries.length ? entries[i + 1].role : 'unknown';
            if (next === 'assistant') entries[i].role = 'user';
            else if (next === 'user') entries[i].role = 'assistant';
        }
        for (let i = 0; i < entries.length; i++) {
            if (entries[i].role !== 'unknown') continue;
            const prev = i > 0 ? entries[i - 1].role : 'unknown';
            if (prev === 'assistant') entries[i].role = 'user';
            else if (prev === 'user') entries[i].role = 'assistant';
        }

        return entries;
    }

    /* 메시지 그룹 구조를 못 찾았을 때만 쓰는 보조 경로.
     * .wrtn-markdown 노드를 양 끝 일부만 읽어 과거→최신으로 정렬한다. */
    function collectVisibleChatLines() {
        const panelSelector = '#' + PANEL_ID;
        const nodes = document.querySelectorAll('.wrtn-markdown');

        const entries = sampleIndexes(nodes.length, 30)
            .map(index => {
                const el = nodes[index];
                if (!el || el.closest(panelSelector)) return null;

                const text = cleanContextLine(getRawNodeText(el));
                if (isBadContextLine(text)) return null;

                const owner = el.closest('[data-message-group-id]') || el.parentElement;
                const rect = el.getBoundingClientRect();

                return normalizeContextRecord({
                    id: 'markdown-' + hashContextId(text),
                    text,
                    turnNumber: extractTurnNumber(owner ? getRawNodeText(owner) : text),
                    role: detectMessageRole(el.parentElement || el, el),
                    top: Number.isFinite(rect.top) ? rect.top : index,
                    bottom: Number.isFinite(rect.bottom) ? rect.bottom : index,
                    distanceToInput: Number.POSITIVE_INFINITY,
                    domIndex: index,
                    nearInput: true
                });
            })
            .filter(Boolean);

        entries.sort(compareContextOrder);
        return inferMissingRoles(entries);
    }

    function getStoryId() {
        const match = (location.pathname || '').match(/\/stories\/([^/?#]+)/i);
        return match ? match[1] : '';
    }

    function getStoryBootstrapKey() {
        const storyId = getStoryId();
        return storyId ? K_STORY_BOOTSTRAP_BASE + '::' + storyId : '';
    }

    function getStoryBootstrap() {
        const key = getStoryBootstrapKey();
        if (!key) return [];
        const value = GM_getValue(key, []);
        if (!Array.isArray(value)) return [];

        return value
            .map(item => cleanContextLine(
                item && typeof item === 'object' ? item.text : item
            ))
            .filter(text => text && !isBadContextLine(text));
    }

    function saveStoryBootstrap(lines) {
        const key = getStoryBootstrapKey();
        if (!key) return;

        const old = getStoryBootstrap();
        const merged = [];

        for (const raw of [...old, ...(Array.isArray(lines) ? lines : [])]) {
            const text = cleanContextLine(raw);
            if (!text || isBadContextLine(text)) continue;

            /* 부모 카드와 자식 카드가 둘 다 잡히면 더 구체적인 짧은 카드만 남긴다. */
            const same = merged.findIndex(item => item === text);
            if (same >= 0) continue;

            const containedByNew = merged.findIndex(item =>
                text.length >= item.length * 1.15 && text.includes(item)
            );
            if (containedByNew >= 0) continue;

            for (let i = merged.length - 1; i >= 0; i--) {
                if (
                    merged[i].length >= text.length * 1.15 &&
                    merged[i].includes(text)
                ) {
                    merged.splice(i, 1);
                }
            }

            merged.push(text);
        }

        const next = merged.slice(-STORY_BOOTSTRAP_LIMIT);
        const changed =
            next.length !== old.length ||
            next.some((text, index) => text !== old[index]);

        /* 내용이 바뀌었을 때만 저장소에 쓴다. */
        if (changed) GM_setValue(key, next);
    }

    /* 대화가 이미 시작됐는지 가볍게 판단한다.
     * 메시지 묶음이 2개 이상(첫 인사 + 유저 메시지)이면 시작된 것으로 본다.
     * 예전에는 "턴 N" 표시만 찾아서, 그 표시가 없는 채팅방에서는 끝없이 "시작 전"으로 판단했다. */
    function hasAnyChatTurn() {
        const groups = document.querySelectorAll('[data-message-group-id]');
        if (!groups.length) return false;
        if (groups.length >= 2) return true;

        return Number.isFinite(extractTurnNumber(getRawNodeText(groups[0])));
    }

    function collectStoryBootstrap() {
        if (!getStoryId()) return [];

        /* 채팅 턴이 이미 존재하면 시작 카드 수집을 중단한다.
         * 사이드바의 채팅방 설정/유저 노트 같은 UI가 시작 상황으로 섞이는 것을 막는다. */
        if (hasAnyChatTurn()) return getStoryBootstrap();

        const panel = document.getElementById(PANEL_ID);
        const found = [];

        const selectors = [
            '#story-detail-scroll .wrtn-markdown',
            '[data-testid*="prologue"] .wrtn-markdown',
            '[data-testid*="scenario"] .wrtn-markdown',
            '[data-testid*="play-guide"] .wrtn-markdown',
            '[class*="prologue"] .wrtn-markdown',
            '[class*="scenario"] .wrtn-markdown',
            '[class*="play-guide"] .wrtn-markdown'
        ];

        for (const selector of selectors) {
            let nodes = [];
            try {
                nodes = Array.from(document.querySelectorAll(selector));
            } catch (_) {
                continue;
            }

            for (const el of nodes) {
                if (panel && panel.contains(el)) continue;
                if (el.closest('[data-message-group-id]')) continue;
                if (!isVisible(el)) continue;

                const text = cleanContextLine(getRawNodeText(el));
                if (text.length < 20 || text.length > 14000 || isBadContextLine(text)) continue;
                if (/채팅방 설정|플레이 가이드|대화 프로필|유저 노트|키보드 단축키|전체 설정|업데이트 정보|시작설정|기본 설정|나의 크래커/.test(text)) continue;
                found.push(text);
            }
        }

        saveStoryBootstrap(found);
        return getStoryBootstrap();
    }

    /* 시작 장면은 화면을 계속 지켜보지 않고, 페이지가 자리 잡은 뒤 한가할 때 한 번만 읽는다.
     * (버튼을 누를 때도 필요하면 다시 읽는다.) */
    function scheduleStoryBootstrap(delay) {
        if (bootstrapTimer) clearTimeout(bootstrapTimer);

        bootstrapTimer = setTimeout(() => {
            bootstrapTimer = null;

            const job = () => {
                try {
                    if (getStoryId() && !hasAnyChatTurn()) collectStoryBootstrap();
                } catch (_) {}
            };

            if (typeof requestIdleCallback === 'function') {
                requestIdleCallback(job, { timeout: 3000 });
            } else {
                job();
            }
        }, Number.isFinite(delay) ? delay : 2000);
    }

    function deriveContextRecords(newestFirst, maxN) {
        const n = clamp(parseInt(maxN, 10) || 6, 1, CTX_MAX_TURNS);
        const picked = [];
        const seenTurns = new Set();

        /* 설정값은 메시지 개수가 아니라 실제 턴 개수다.
         * 최신 턴부터 세어 n개 턴이 포함될 때까지 유저 메시지도 함께 담는다. */
        for (const item of newestFirst) {
            picked.push(item);

            if (Number.isFinite(item.turnNumber)) {
                seenTurns.add(item.turnNumber);
                if (seenTurns.size >= n) break;
            }
        }

        /* 번호가 없는 구조에서는 메시지 n개를 사용한다. */
        const recentNewestFirst = seenTurns.size
            ? picked
            : newestFirst.slice(0, n);

        return recentNewestFirst.slice().reverse();
    }

    function getRecentContextRecords(maxN, scan) {
        const n = clamp(parseInt(maxN, 10) || 6, 1, CTX_MAX_TURNS);
        const result = scan || scanRecentRecords(n, 3);

        if (result.records.length) {
            const recent = deriveContextRecords(result.records, n);
            rememberCtxLines(recent);
            return recent;
        }

        /* 화면 DOM을 못 잡았을 때만 저장된 최근 맥락을 사용한다. */
        return getCtxCache().slice(-n);
    }

    function getUnifiedContext(maxN, scan) {
        const records = getRecentContextRecords(maxN, scan);
        const hasNumberedChat = records.some(item => Number.isFinite(item.turnNumber));
        const recent = records.map(item => formatContextMessage(item.role, item.text));

        if (hasNumberedChat) return recent;

        collectStoryBootstrap();
        const story = getStoryBootstrap()
            .slice(-2)
            .map(text => '[시작 상황/플레이 가이드]\n' + text);

        return [...story, ...recent];
    }

    function collectChatContext(maxN, scan) {
        return getUnifiedContext(maxN, scan);
    }

    function collectLatestSceneSnapshot(scan) {
        const result = scan || scanRecentRecords(1, 3);
        const newestFirst = result.records;

        /* DOM 첫 항목을 무조건 믿지 않는다.
         * 읽은 레코드 중 가장 큰 턴 번호를 직전 턴으로 고정한다. */
        const directLatest = pickLatestContextRecord(newestFirst);

        if (directLatest) {
            const latestIndex = newestFirst.findIndex(item =>
                item === directLatest ||
                (item.id && directLatest.id && item.id === directLatest.id)
            );
            const start = latestIndex >= 0 ? latestIndex : 0;
            const nearby = newestFirst
                .slice(start, start + 3)
                .reverse()
                .map(item => formatContextMessage(item.role, item.text))
                .join('\n\n');

            return {
                text: directLatest.text || '',
                nearby,
                source: Number.isFinite(directLatest.turnNumber)
                    ? '감지된 최대 턴 번호 · 턴 ' + directLatest.turnNumber
                    : '현재 채팅에서 가장 최신 메시지',
                role: directLatest.role || 'unknown',
                id: directLatest.id || '',
                turnNumber: directLatest.turnNumber
            };
        }

        const visible = collectVisibleChatLines();
        if (visible.length) {
            const picked = visible[visible.length - 1];
            return {
                text: picked.text || '',
                nearby: visible
                    .slice(-3)
                    .map(item => formatContextMessage(item.role, item.text))
                    .join('\n\n'),
                source: '현재 DOM 최종 메시지 보조 판정',
                role: picked.role || 'unknown',
                id: picked.id || '',
                turnNumber: picked.turnNumber
            };
        }

        const story = getStoryBootstrap();
        if (story.length) {
            return {
                text: story[story.length - 1],
                nearby: '',
                source: '첫 시작 장면',
                role: 'assistant',
                id: '',
                turnNumber: null
            };
        }

        return { text: '', nearby: '', source: '판별 실패', role: 'unknown', id: '', turnNumber: null };
    }

    function extractSceneKeywords(text) {
        const stop = new Set([
            '그렇지', '여보', '알겠습니다', '말씀', '하시죠', '하겠습니다',
            '하십시오', '합니다', '있습니다', '없습니다', '그러면', '그리고',
            '하지만', '당신', '제가', '나는', '내가', '우리', '저희',
            '정말', '바로', '당장', '이제', '오늘도', '그냥', '조금',
            '완벽한', '완벽하게', '확실하게', '사항', '임무', '조건',
            '그가', '그녀가', '그는', '그녀는', '하며', '했다', '하였다'
        ]);

        const tokens = String(text || '')
            .replace(/```상태창[\s\S]*?```/g, ' ')
            .replace(/[^0-9A-Za-z가-힣 ]+/g, ' ')
            .split(/\s+/)
            .map(token => token.trim())
            .filter(token => token.length >= 2 && !stop.has(token));

        const out = [];
        for (const token of tokens) {
            const stem = token
                .replace(/(으십시오|십시오|해주세요|해라|하라|한다|합니다|하세요|하자|하죠|겠습니까|습니까|입니다|이라고|라고|부터|까지|으로|에서|에게|한테|에는|은|는|이|가|을|를|도|만)$/g, '')
                .trim();
            const value = stem.length >= 2 ? stem : token;
            if (!out.includes(value)) out.push(value);
        }

        return out.slice(0, 12);
    }

    function isContextGroundedOutput(output, sceneFocus) {
        const normalized = String(output || '').replace(/\s+/g, ' ');
        const generic = /(?:말씀하신 사항|어떤 임무든|맡겨만 주시면|완벽하게 완수|확실하게 완수|악으로|깡으로|최선을 다하|문제없이 해내|명령대로 하)/;

        /* 자동 재교정은 마지막 문장을 못 따라갔다는 이유로 발동하지 않는다.
         * 어느 장면에도 붙일 수 있는 범용 복종문만 나온 경우에 한해,
         * 직전 장면 전체에서 뽑은 단서가 하나라도 반영됐는지 확인한다. */
        if (!generic.test(normalized)) return true;

        const keywords = Array.isArray(sceneFocus && sceneFocus.keywords)
            ? sceneFocus.keywords
            : [];
        if (!keywords.length) return false;

        return keywords.some(word => normalized.includes(word));
    }


    /* =========================
     * 지문 이탤릭 형식 보정
     * ========================= */
    function isDialogueParagraph(text) {
        const value = String(text || '').trim();
        if (!value) return false;

        /* 대사는 반드시 따옴표로 출력하도록 프롬프트에서 요구한다.
         * 혹시 앞에 화자명이나 대시가 붙어도 대사로 인식한다. */
        return (
            /^(?:[-–—]\s*)?["“‘「『]/.test(value) ||
            /^(?:[^\n:：]{1,24}\s*[:：]\s*)["“‘「『]/.test(value)
        );
    }

    function stripOuterAsterisks(text) {
        let value = String(text || '').trim();

        /* **굵게**, ***혼합*** 등 잘못 붙은 외곽 별표도 제거한 뒤
         * 지문에는 정확히 한 쌍만 다시 붙인다. */
        value = value
            .replace(/^\*{1,3}\s*/, '')
            .replace(/\s*\*{1,3}$/, '')
            .trim();

        return value;
    }

    function normalizeRoleplayItalics(text) {
        const source = String(text || '')
            .replace(/^```(?:markdown|md|txt)?\s*/i, '')
            .replace(/\s*```$/, '')
            .replace(/\r/g, '')
            .trim();

        if (!source) return '';

        const paragraphs = source
            .split(/\n\s*\n+/)
            .map(item => item.trim())
            .filter(Boolean);

        const normalized = [];

        for (const paragraph of paragraphs) {
            /* 한 문단 안에 대사와 지문이 줄바꿈으로 섞여 나온 경우도
             * 줄 단위로 분리해 각각 정확한 형식으로 맞춘다. */
            const lines = paragraph
                .split('\n')
                .map(line => line.trim())
                .filter(Boolean);

            for (const line of lines) {
                if (isDialogueParagraph(line)) {
                    /* 대사는 이탤릭 밖에 둔다. */
                    normalized.push(stripOuterAsterisks(line));
                    continue;
                }

                const narration = stripOuterAsterisks(line);
                if (!narration) continue;

                normalized.push('*' + narration + '*');
            }
        }

        return normalized.join('\n\n');
    }

    /* =========================
     * 📏 결과 글자 수 제한 (무조건 OUTPUT_MAX 이하)
     * ========================= */
    /* 넘치는 문단에서 room 글자 안에 온전히 들어가는 문장까지만 남긴다. */
    function cutAtSentence(paragraph, room) {
        if (room < 20) return '';

        /* 잘린 대사에 닫는 따옴표를 붙일 한 글자를 남겨 둔다. */
        let part = splitLongParagraph(paragraph, room - 1)[0] || '';
        if (!/[.!?…。]["”’」』)]*\*?$/.test(part)) return '';

        if (!part.startsWith('*')) {
            const count = mark => part.split(mark).length - 1;
            if (count('"') % 2) part += '"';
            else if (count('“') > count('”')) part += '”';
        }

        return part;
    }

    function trimToLimit(text, limit) {
        const source = String(text || '').trim();
        if (source.length <= limit) return source;

        const kept = [];
        let room = limit;

        for (const paragraph of source.split(/\n\s*\n+/).map(item => item.trim()).filter(Boolean)) {
            if (kept.length) room -= 2;

            if (paragraph.length > room) {
                const part = cutAtSentence(paragraph, room);
                if (part) kept.push(part);
                break;
            }

            kept.push(paragraph);
            room -= paragraph.length;
        }

        /* 첫 문단부터 문장 끝을 못 찾을 만큼 길면 글자 수로 자른다. */
        return kept.join('\n\n') || cutByLength(source, limit)[0].trim();
    }

    /* 줄 단위 프로필: 넘치는 뒷줄을 빼고, 내용 없이 남은 제목도 뺀다. */
    function trimProfile(text, limit) {
        const source = String(text || '').trim();
        if (source.length <= limit) return source;

        const lines = source.split('\n');
        while (lines.length && lines.join('\n').length > limit) lines.pop();
        while (lines.length && /^\s*(?:#+\s.*)?$/.test(lines[lines.length - 1])) lines.pop();

        return lines.join('\n') || cutByLength(source, limit)[0].trim();
    }

    function buildShortenPrompt(text) {
        return {
            system: [
                '너는 롤플레이 본문을 내용은 그대로 두고 분량만 줄이는 편집자다.',
                '- 공백·줄바꿈·별표·따옴표를 모두 포함해 1,500자 안팎으로 줄인다. 1,800자를 절대 넘기지 않는다.',
                '- 시점, 말투, 사건 순서, 감정선, 마지막 장면을 그대로 유지한다. 새 내용을 더하지 않는다.',
                '- 대사는 되도록 그대로 살리고, 겹치는 묘사와 수식어부터 덜어 낸다.',
                '- 지문 문단은 앞뒤에 별표 하나씩 붙인 *지문* 형식, 대사는 큰따옴표로 감싼 별도 문단이라는 형식을 지킨다. 문단 사이는 빈 줄로 띄운다.',
                '- 문장을 중간에 끊지 않는다. 설명, 머리말, 글자 수 표기 없이 줄인 본문만 출력한다.'
            ].join('\n'),
            user: '[줄일 본문 — 현재 ' + text.length + '자]\n' + text
        };
    }

    /* =========================
     * 크랙 서버에서 대화 불러오기 (정확한 턴 수, 최신부터 역순)
     * ========================= */
    function getCrackChatId() {
        const match = (location.pathname || '').match(/\/episodes\/([A-Za-z0-9_-]+)/);
        return match ? match[1] : '';
    }

    function getCrackToken() {
        const match = String(document.cookie || '').match(/(?:^|;\s*)access_token=([^;]+)/);
        return match ? match[1] : '';
    }

    function crackApiGet(path) {
        const token = getCrackToken();
        const chatId = getCrackChatId();

        if (!token || !chatId) {
            return Promise.reject(new Error('크랙 로그인 정보나 채팅방 주소를 찾지 못했어요.'));
        }

        const url = CRACK_API_BASE + '/' + encodeURIComponent(chatId) + path;
        const headers = {
            Authorization: 'Bearer ' + token,
            'Content-Type': 'application/json'
        };

        /* 페이지 fetch가 막히는 환경(일부 모바일 확장)에서는 GM 요청으로 한 번 더 시도한다. */
        const viaGM = () => new Promise((resolve, reject) => {
            if (typeof GM_xmlhttpRequest !== 'function') {
                reject(new Error('크랙 서버에 연결하지 못했어요.'));
                return;
            }

            GM_xmlhttpRequest({
                method: 'GET',
                url,
                headers,
                timeout: 20000,
                onload(response) {
                    if (response.status < 200 || response.status >= 300) {
                        reject(new Error('크랙 서버 오류 (' + response.status + ')'));
                        return;
                    }
                    try {
                        resolve(JSON.parse(response.responseText || '{}'));
                    } catch (_) {
                        reject(new Error('크랙 서버 응답을 읽지 못했어요.'));
                    }
                },
                onerror() {
                    reject(new Error('크랙 서버 네트워크 오류예요.'));
                },
                ontimeout() {
                    reject(new Error('크랙 서버 응답 시간이 초과됐어요.'));
                }
            });
        });

        if (typeof fetch !== 'function') return viaGM();

        return fetch(url, { method: 'GET', headers })
            .then(async response => {
                const raw = await response.text();
                if (!response.ok) {
                    const error = new Error('크랙 서버 오류 (' + response.status + ')');
                    error.httpStatus = response.status;
                    throw error;
                }
                return raw ? JSON.parse(raw) : {};
            })
            .catch(error => {
                if (error && error.httpStatus) throw error;
                return viaGM();
            });
    }

    function crackMessageId(message) {
        return String((message && (message.id || message._id || message.messageId)) || '');
    }

    function crackMessageTime(message) {
        const raw = message && (
            message.createdAt || message.created_at || message.timestamp || message.sentAt
        ) || '';
        const value = Date.parse(raw);
        return Number.isFinite(value) ? value : 0;
    }

    function crackRole(message) {
        const role = String(message && message.role || '').toLowerCase();
        if (role === 'user' || role === 'human') return 'user';
        if (role === 'system') return 'system';
        return 'assistant';
    }

    function dedupeCrackMessages(list) {
        const out = [];
        const seen = new Set();

        for (const message of list) {
            if (!message) continue;
            const key = crackMessageId(message) || [
                message.role || '',
                message.createdAt || message.created_at || '',
                String(message.content || '').slice(0, 200)
            ].join('::');

            if (seen.has(key)) continue;
            seen.add(key);
            out.push(message);
        }

        return out;
    }

    /* 크랙 API는 최신 → 과거 순으로 준다. 시간 정보가 충분하면 시간순으로,
     * 아니면 받은 순서를 뒤집어 과거 → 최신으로 맞춘다. */
    function orderCrackMessages(list) {
        const unique = dedupeCrackMessages(list);
        const timed = unique.filter(message => crackMessageTime(message) > 0).length;

        if (timed >= Math.max(2, Math.floor(unique.length * 0.6))) {
            return unique
                .map((message, index) => ({ message, index }))
                .sort((a, b) =>
                    (crackMessageTime(a.message) - crackMessageTime(b.message)) ||
                    (b.index - a.index)
                )
                .map(item => item.message);
        }

        return unique.reverse();
    }

    /* 최신 페이지부터 거꾸로 넘기며 필요한 만큼만 가져온다.
     * turns: 필요한 유저 턴 수(0 = 전체), stopAtId: 이 메시지를 만나면 멈춤. */
    async function fetchCrackMessages(options) {
        const wantTurns = Math.max(0, parseInt(options && options.turns, 10) || 0);
        const stopAtId = String(options && options.stopAtId || '');
        const all = [];
        let cursor = null;

        for (let page = 0; page < 400; page++) {
            let path = '/messages?limit=50';
            if (cursor) path += '&cursor=' + encodeURIComponent(cursor);

            const response = await crackApiGet(path);
            const data = response && response.data;
            const list = data && Array.isArray(data.messages) ? data.messages : [];
            if (!list.length) break;

            all.push(...list);

            if (stopAtId && list.some(message => crackMessageId(message) === stopAtId)) break;

            if (wantTurns > 0) {
                const users = dedupeCrackMessages(all)
                    .filter(message => crackRole(message) === 'user').length;
                /* 요청 턴보다 하나 더 모이면 멈춘다.
                 * 첫 턴 바로 앞의 캐릭터 메시지(상황)까지 확보하기 위해서다. */
                if (users > wantTurns) break;
            }

            if (data.hasNext && data.nextCursor) cursor = data.nextCursor;
            else break;
        }

        return orderCrackMessages(all).filter(message => crackRole(message) !== 'system');
    }

    function crackMessagesToRecords(messages) {
        const records = [];

        messages.forEach((message, index) => {
            const raw = String(message.content || message.text || message.message || '');
            const record = normalizeContextRecord({
                id: crackMessageId(message) || ('api-' + hashContextId(raw + '|' + index)),
                role: crackRole(message),
                text: raw.length > 11000 ? raw.slice(-11000) : raw,
                turnNumber: extractTurnNumber(raw),
                domIndex: index,
                nearInput: true
            });
            if (record) records.push(record);
        });

        return records;
    }

    /* 과거→최신 목록에서 마지막 유저 메시지 N개(=N턴)를 정확히 자른다.
     * 첫 턴 바로 앞이 캐릭터 메시지면 상황 파악용으로 함께 넣는다. */
    function sliceLatestTurns(records, turns) {
        if (!turns) return records.slice();

        let found = 0;
        let start = 0;

        for (let i = records.length - 1; i >= 0; i--) {
            if (records[i].role === 'user') {
                found++;
                if (found === turns) {
                    start = i;
                    break;
                }
            }
        }

        if (found < turns) start = 0;
        if (start > 0 && records[start - 1].role !== 'user') start--;
        return records.slice(start);
    }

    function countRecordTurns(records) {
        const users = records.filter(item => item.role === 'user').length;
        if (users) return users;
        const numbered = new Set(
            records.map(item => item.turnNumber).filter(Number.isFinite)
        ).size;
        return numbered || Math.ceil(records.length / 2);
    }

    /* 미리보기용 라벨: 최신 턴부터 거꾸로 센다. */
    function turnAgoLabels(records) {
        const labels = new Array(records.length).fill('');
        const totalUsers = records.filter(item => item.role === 'user').length;
        let turn = 1;

        for (let i = records.length - 1; i >= 0; i--) {
            const item = records[i];
            if (Number.isFinite(item.turnNumber)) labels[i] = '턴 ' + item.turnNumber;
            else if (!totalUsers) labels[i] = '';
            else if (turn > totalUsers) labels[i] = '앞 장면';
            else labels[i] = '최근 ' + turn + '번째 턴';

            if (item.role === 'user') turn++;
        }

        return labels;
    }

    function snapshotFromRecords(records, sourceLabel) {
        for (let i = records.length - 1; i >= 0; i--) {
            if (records[i].role !== 'assistant') continue;

            const latest = records[i];
            return {
                text: latest.text,
                nearby: records
                    .slice(Math.max(0, i - 2), i + 1)
                    .map(item => formatContextMessage(item.role, item.text))
                    .join('\n\n'),
                source: sourceLabel +
                    (Number.isFinite(latest.turnNumber) ? ' · 턴 ' + latest.turnNumber : ''),
                role: 'assistant',
                id: latest.id,
                turnNumber: latest.turnNumber
            };
        }

        return null;
    }

    /* 문장 부풀리기 / 미리보기 / 페르소나 추천이 함께 쓰는 대화 불러오기.
     * 1순위 크랙 서버(정확한 턴 수), 실패하면 화면 읽기. */
    async function loadRecentChat(turnCount) {
        const n = clamp(parseInt(turnCount, 10) || 6, 1, CTX_MAX_TURNS);
        let apiError = '';

        if (getCrackChatId() && getCrackToken()) {
            try {
                const ordered = await fetchCrackMessages({ turns: n });
                const records = sliceLatestTurns(crackMessagesToRecords(ordered), n);
                const snapshot = snapshotFromRecords(records, '크랙 서버의 최신 캐릭터 메시지');

                if (records.length && snapshot) {
                    return {
                        source: 'api',
                        requested: n,
                        actualTurns: records.filter(item => item.role === 'user').length,
                        records,
                        context: records.map(item => formatContextMessage(item.role, item.text)),
                        snapshot
                    };
                }

                apiError = '서버에 캐릭터 메시지가 없음';
            } catch (error) {
                apiError = error && error.message ? error.message : String(error);
            }
        } else {
            apiError = '크랙 로그인 정보나 채팅방 주소를 찾지 못함';
        }

        const scan = scanRecentRecords(n, 3);
        const records = getRecentContextRecords(n, scan);
        const context = getUnifiedContext(n, scan);
        const snapshot = collectLatestSceneSnapshot(scan);
        const numberedTurns = new Set(
            records.map(item => item.turnNumber).filter(Number.isFinite)
        ).size;

        return {
            source: 'dom',
            requested: n,
            actualTurns: numberedTurns || records.filter(item => item.role === 'user').length,
            records,
            context,
            snapshot,
            apiError,
            scan
        };
    }

    /* =========================
     * 장기기억 (채팅방별)
     * - relationships: 관계와 최근 변화
     * - userState: 내 캐릭터의 현재 상태(페르소나와 달라진 점)
     * - todos: 해야 할 일 (시킨 사람, 기한, 완료 여부)
     * - events: 있었던 일
     * ========================= */
    function getMemoryKey() {
        return K_MEM_BASE + '::' + (getCrackChatId() || getCurrentRoomKey());
    }

    function isMemoryStorageKey(key) {
        return String(key).startsWith(K_MEM_BASE + '::');
    }

    function cleanMemText(value, max) {
        return String(value == null ? '' : value)
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, max || 300);
    }

    function memKey(value) {
        return String(value || '').replace(/[\s.,!?·~'"“”‘’()\[\]-]+/g, '').toLowerCase();
    }

    function emptyMemory() {
        return {
            v: 1,
            updatedAt: '',
            lastMessageId: '',
            processedTurns: 0,
            relationships: [],
            userState: [],
            todos: [],
            events: []
        };
    }

    function sanitizeMemory(raw) {
        const mem = emptyMemory();
        if (!raw || typeof raw !== 'object') return mem;

        mem.updatedAt = cleanMemText(raw.updatedAt, 60);
        mem.lastMessageId = String(raw.lastMessageId || '');
        mem.processedTurns = Math.max(0, parseInt(raw.processedTurns, 10) || 0);

        const relationships = new Map();
        (Array.isArray(raw.relationships) ? raw.relationships : []).forEach(item => {
            if (!item || typeof item !== 'object') return;
            const name = cleanMemText(item.name, 40);
            if (!name) return;
            relationships.delete(memKey(name));
            relationships.set(memKey(name), {
                name,
                relation: cleanMemText(item.relation, 120),
                change: cleanMemText(item.change, 200)
            });
        });
        mem.relationships = Array.from(relationships.values()).slice(-MEM_LIMITS.relationships);

        const states = [];
        const stateKeys = new Set();
        (Array.isArray(raw.userState) ? raw.userState : []).forEach(item => {
            const text = cleanMemText(
                typeof item === 'string' ? item : item && item.text,
                200
            );
            if (!text || stateKeys.has(memKey(text))) return;
            stateKeys.add(memKey(text));
            states.push(text);
        });
        mem.userState = states.slice(-MEM_LIMITS.userState);

        const todos = new Map();
        (Array.isArray(raw.todos) ? raw.todos : []).forEach(item => {
            if (!item) return;
            const isText = typeof item === 'string';
            const text = cleanMemText(isText ? item : item.text, 200);
            if (!text) return;
            todos.set(memKey(text), {
                text,
                from: isText ? '' : cleanMemText(item.from, 40),
                due: isText ? '' : cleanMemText(item.due, 60),
                done: isText ? false : !!item.done
            });
        });
        const todoList = Array.from(todos.values());
        const openTodos = todoList.filter(item => !item.done).slice(-MEM_LIMITS.todosOpen);
        const doneTodos = todoList.filter(item => item.done).slice(-MEM_LIMITS.todosDone);
        const keep = new Set([...openTodos, ...doneTodos]);
        mem.todos = todoList.filter(item => keep.has(item));

        mem.events = (Array.isArray(raw.events) ? raw.events : [])
            .map(item => item && typeof item === 'object'
                ? {
                    title: cleanMemText(item.title, 40),
                    summary: cleanMemText(item.summary, 400)
                }
                : null)
            .filter(item => item && (item.title || item.summary))
            .slice(-MEM_LIMITS.events);

        return mem;
    }

    function isMemoryEmpty(mem) {
        return !mem ||
            (!mem.relationships.length && !mem.userState.length &&
                !mem.todos.length && !mem.events.length);
    }

    function getMemory() {
        return sanitizeMemory(GM_getValue(getMemoryKey(), null));
    }

    function saveMemory(mem) {
        GM_setValue(getMemoryKey(), sanitizeMemory(mem));
    }

    function clearMemory() {
        if (typeof GM_deleteValue === 'function') {
            try {
                GM_deleteValue(getMemoryKey());
                return;
            } catch (_) {}
        }
        GM_setValue(getMemoryKey(), emptyMemory());
    }

    function pickMemoryEvents(events, sceneText) {
        const list = Array.isArray(events) ? events : [];
        if (list.length <= MEM_PROMPT_RECENT_EVENTS) return list.slice();

        const recentStart = list.length - MEM_PROMPT_RECENT_EVENTS;
        const keywords = extractSceneKeywords(sceneText);
        const related = [];

        if (keywords.length) {
            for (let i = 0; i < recentStart; i++) {
                const haystack = list[i].title + ' ' + list[i].summary;
                const hits = keywords.filter(word => haystack.includes(word)).length;
                if (hits) related.push({ index: i, hits });
            }
        }

        const picked = related
            .sort((a, b) => (b.hits - a.hits) || (b.index - a.index))
            .slice(0, MEM_PROMPT_RELATED_EVENTS)
            .map(item => item.index)
            .sort((a, b) => a - b);

        return [...picked.map(index => list[index]), ...list.slice(recentStart)];
    }

    /* 프롬프트에 넣을 장기기억 블록. 오래된 사건은 지금 장면과 관련된 것만 골라 넣는다. */
    function memoryToPrompt(mem, sceneText) {
        if (!mem) return '';

        const lines = [];

        if (mem.relationships.length) {
            lines.push('(현재 관계)');
            mem.relationships.forEach(item => {
                lines.push(
                    '- ' + item.name + ': ' + (item.relation || '관계 미정') +
                    (item.change ? ' / 최근 변화: ' + item.change : '')
                );
            });
        }

        if (mem.userState.length) {
            lines.push('(유저 캐릭터의 현재 상태 · 기본 페르소나보다 우선)');
            mem.userState.forEach(item => lines.push('- ' + item));
        }

        const openTodos = mem.todos.filter(item => !item.done);
        if (openTodos.length) {
            lines.push('(유저 캐릭터가 아직 하지 않은 할 일)');
            openTodos.forEach(item => {
                lines.push(
                    '- ' + item.text +
                    (item.from ? ' (시킨 사람: ' + item.from + ')' : '') +
                    (item.due ? ' (기한: ' + item.due + ')' : '')
                );
            });
        }

        const events = pickMemoryEvents(mem.events, sceneText);
        if (events.length) {
            lines.push('(있었던 일 · 위가 과거, 아래가 최근)');
            events.forEach(item => {
                lines.push('- ' + (item.title ? '[' + item.title + '] ' : '') + item.summary);
            });
        }

        return lines.join('\n');
    }

    function buildMemoryPrompt(mem, chunkRecords, chunkIndex, chunkTotal) {
        const name = String(GM_getValue(K_NAME, '') || '').trim();
        const persona = getActivePersona();

        const system = [
            '너는 롤플레이 캐릭터 채팅의 장기기억 정리 담당이다.',
            '[기존 기억]과 [새 대화 로그]를 읽고, 유저 캐릭터 입장에서 기억을 갱신한 JSON 하나만 출력한다.',
            '',
            '[누가 유저인가]',
            '- [유저] 메시지는 유저 캐릭터' + (name ? '(이름: ' + name + ')' : '') + '의 말과 행동이다.',
            '- [캐릭터] 메시지는 상대 캐릭터·NPC·내레이터의 출력이다.',
            persona ? '- 유저 캐릭터 기본 설정:\n' + persona.slice(0, 1500) : '',
            '',
            '[relationships] 유저 캐릭터와 다른 인물의 현재 관계 전체 목록',
            '- name: 인물 이름. 기존 인물은 이름을 글자 그대로 유지한다.',
            '- relation: 지금 시점의 관계를 짧게 현재형으로. 예: "조금 의지하기 시작한 직장 상사"',
            '- change: 가장 최근 관계 변화와 그 계기 한 줄. 이번 로그에 변화가 없으면 기존 값을 그대로 둔다.',
            '- 로그에 근거한 변화만 반영한다. 새 인물은 유저와 의미 있는 상호작용이 있을 때만 추가한다.',
            '',
            '[userState] 유저 캐릭터의 현재 상태 중 기본 설정과 달라졌거나 새로 생긴 사실',
            '- 부상, 소지품, 직책, 거처, 소속, 외모 변화, 알게 된 비밀, 남에게 숨기고 있는 것 등. 각 1문장.',
            '- 해소되었거나 더 이상 사실이 아닌 상태는 목록에서 뺀다.',
            '',
            '[todos] 유저 캐릭터가 해야 할 일',
            '- 다른 인물의 지시·부탁·명령, 유저가 한 약속, 유저가 스스로 정한 목표를 모두 포함한다.',
            '- text: 할 일 한 문장. 기존 할 일은 text를 글자 그대로 유지한다.',
            '- from: 시킨 사람(스스로 정했으면 ""), due: 언급된 기한(없으면 "").',
            '- done: 로그에서 완료가 확인되거나 취소·무효가 되면 true. 기존 할 일을 목록에서 빼지 말고 done으로 표시한다.',
            '',
            '[newEvents] 새 대화 로그 안에서 일어난 중요한 사건만 시간순으로 새로 작성',
            '- 기존 기억에 이미 있는 사건은 다시 쓰지 않는다.',
            '- 장소, 시간대, 주요 인물 구성이 바뀌면 사건을 나눈다.',
            '- title: 공백 포함 20자 이내. 관련 인물명과 핵심 소재. 유저 이름은 빼고 조사는 피한다.',
            '- summary: 200자 이내 요약체(~함). 행동 → 상대 반응 → 변화의 인과를 쓰고, 대명사 대신 이름을 쓴다.',
            '- 결정적 약속, 거짓말, 숨긴 것, 받은 물건, 중요한 대사는 짧게 보존한다.',
            '- 사소한 잡담은 생략한다. 로그에 없는 사실이나 의도를 만들지 않는다.',
            '',
            '[출력 형식 — 설명 없이 JSON만]',
            '{"relationships":[{"name":"","relation":"","change":""}],' +
                '"userState":[""],' +
                '"todos":[{"text":"","from":"","due":"","done":false}],' +
                '"newEvents":[{"title":"","summary":""}]}',
            '- 모든 값은 한국어로 쓴다.'
        ].filter(line => line !== null).join('\n');

        const oldMemory = {
            relationships: mem.relationships,
            userState: mem.userState,
            todos: mem.todos,
            recentEvents: mem.events.slice(-8)
        };

        const log = chunkRecords.map(item => {
            const label = item.role === 'user'
                ? '유저'
                : item.role === 'assistant'
                    ? '캐릭터'
                    : '역할 미확인';
            return '[' + label + ']\n' + item.text;
        }).join('\n\n');

        const user = [
            chunkTotal > 1 ? '[진행] 전체 ' + chunkTotal + '구간 중 ' + chunkIndex + '번째 구간' : '',
            '[기존 기억]',
            JSON.stringify(oldMemory, null, 1),
            '',
            '[새 대화 로그 — 위가 과거, 아래가 최신]',
            log,
            '',
            '새 대화 로그를 반영해 갱신된 기억을 지정한 JSON 형식으로만 출력해.'
        ].filter(Boolean).join('\n');

        return { system, user };
    }

    function parseJsonLoose(text) {
        const source = String(text || '')
            .replace(/^\s*```(?:json)?\s*/i, '')
            .replace(/\s*```\s*$/, '')
            .trim();

        try {
            return JSON.parse(source);
        } catch (_) {}

        const start = source.indexOf('{');
        const end = source.lastIndexOf('}');
        if (start >= 0 && end > start) {
            try {
                return JSON.parse(source.slice(start, end + 1));
            } catch (_) {}
        }

        throw new Error('기억 정리 결과(JSON)를 읽지 못했어요.');
    }

    /* 모델이 목록 일부를 빠뜨려도 기존 기억이 사라지지 않도록 합친다. */
    function applyMemoryUpdate(memInput, out) {
        const mem = sanitizeMemory(memInput);
        if (!out || typeof out !== 'object') return mem;

        if (Array.isArray(out.relationships)) {
            const merged = new Map(mem.relationships.map(item => [memKey(item.name), item]));
            sanitizeMemory({ relationships: out.relationships }).relationships.forEach(item => {
                const key = memKey(item.name);
                const old = merged.get(key);
                merged.delete(key);
                merged.set(key, {
                    name: item.name,
                    relation: item.relation || (old && old.relation) || '',
                    change: item.change || (old && old.change) || ''
                });
            });
            mem.relationships = Array.from(merged.values());
        }

        if (Array.isArray(out.userState)) {
            const states = sanitizeMemory({ userState: out.userState }).userState;
            if (states.length || !mem.userState.length) mem.userState = states;
        }

        if (Array.isArray(out.todos)) {
            const merged = new Map(mem.todos.map(item => [memKey(item.text), item]));
            sanitizeMemory({ todos: out.todos }).todos.forEach(item => {
                const key = memKey(item.text);
                const old = merged.get(key);
                merged.set(key, {
                    text: item.text,
                    from: item.from || (old && old.from) || '',
                    due: item.due || (old && old.due) || '',
                    done: !!item.done
                });
            });
            mem.todos = Array.from(merged.values());
        }

        const newEvents = Array.isArray(out.newEvents)
            ? out.newEvents
            : Array.isArray(out.events) ? out.events : [];
        const recentKeys = new Set(mem.events.slice(-20).map(item => memKey(item.title + item.summary)));

        sanitizeMemory({ events: newEvents }).events.forEach(item => {
            const key = memKey(item.title + item.summary);
            if (recentKeys.has(key)) return;
            recentKeys.add(key);
            mem.events.push(item);
        });

        return sanitizeMemory(mem);
    }

    function splitRecordsByTurns(records, maxTurns) {
        const hasUsers = records.some(item => item.role === 'user');
        const chunks = [];
        let current = [];
        let turns = 0;

        for (const item of records) {
            const startsTurn = hasUsers ? item.role === 'user' : current.length >= maxTurns * 2;
            if (startsTurn && (hasUsers ? turns >= maxTurns : true) && current.length) {
                chunks.push(current);
                current = [];
                turns = 0;
            }
            current.push(item);
            if (item.role === 'user') turns++;
        }

        if (current.length) chunks.push(current);
        return chunks;
    }

    async function loadMessagesForMemory(capTurns, stopAtId) {
        if (getCrackChatId() && getCrackToken()) {
            try {
                const ordered = await fetchCrackMessages({ turns: capTurns, stopAtId });
                const records = crackMessagesToRecords(ordered);
                if (records.length) return { source: 'api', records };
            } catch (_) {}
        }

        const turns = Math.min(capTurns || CTX_MAX_TURNS, CTX_MAX_TURNS);
        const scan = scanRecentRecords(turns, 1);
        return { source: 'dom', records: scan.records.slice().reverse() };
    }

    function requestGeminiAsync(system, user, label, options) {
        return new Promise((resolve, reject) => {
            requestGemini(
                system,
                user,
                label,
                (text, cost) => resolve({ text, cost }),
                (error, info) => reject(Object.assign(new Error(error), { info: info || null })),
                options
            );
        });
    }

    /* mode: 'auto' | 'manual' | 'rebuild' */
    async function runMemoryUpdate(mode, options, onProgress) {
        if (memoryBusy) throw new Error('이미 기억을 정리하는 중이에요.');
        memoryBusy = true;

        try {
            const roomKey = getMemoryKey();
            let mem = mode === 'rebuild' ? emptyMemory() : getMemory();
            const every = clamp(parseInt(GM_getValue(K_MEM_EVERY, 5), 10) || 5, 1, 50);
            let records;

            if (mode === 'rebuild') {
                const turns = Math.max(0, parseInt(options && options.turns, 10) || 0);
                const loaded = await loadMessagesForMemory(turns, '');
                records = turns ? sliceLatestTurns(loaded.records, turns) : loaded.records;
            } else {
                const cap = mode === 'auto' ? MEM_AUTO_MAX_TURNS : MEM_MANUAL_MAX_TURNS;
                const loaded = await loadMessagesForMemory(cap, mem.lastMessageId);
                const all = loaded.records;
                const lastIndex = mem.lastMessageId
                    ? all.findIndex(item => item.id === mem.lastMessageId)
                    : -1;

                if (lastIndex >= 0) {
                    records = all.slice(lastIndex + 1);
                } else {
                    records = sliceLatestTurns(all, mem.lastMessageId ? cap : MEM_FIRST_TURNS);
                }

                const pending = countRecordTurns(records);
                if (!records.length || (mode === 'auto' && pending < every)) {
                    return { skipped: true, pendingTurns: records.length ? pending : 0, mem };
                }
            }

            if (!records.length) return { skipped: true, pendingTurns: 0, mem };

            const chunks = splitRecordsByTurns(records, MEM_CHUNK_TURNS);
            let lastCost = null;

            for (let i = 0; i < chunks.length; i++) {
                if (typeof onProgress === 'function') onProgress(i + 1, chunks.length);

                const prompt = buildMemoryPrompt(mem, chunks[i], i + 1, chunks.length);
                const result = await requestGeminiAsync(
                    prompt.system,
                    prompt.user,
                    mode === 'rebuild' ? '장기기억 다시 만들기' : '장기기억 정리',
                    /* 자동 정리는 예전에 막힌 구간을 다시 보내지 않고 조용히 건너뛴다. */
                    { json: true, repeatGuard: mode === 'auto' ? 'skip' : 'confirm' }
                );

                /* 정리 도중 다른 채팅방으로 옮겼으면 엉뚱한 방에 저장하지 않는다. */
                if (getMemoryKey() !== roomKey) {
                    throw new Error('채팅방이 바뀌어서 정리를 멈췄어요.');
                }

                mem = applyMemoryUpdate(mem, parseJsonLoose(result.text));
                mem.lastMessageId = chunks[i][chunks[i].length - 1].id;
                mem.processedTurns += countRecordTurns(chunks[i]);
                mem.updatedAt = new Date().toLocaleString('ko-KR');
                saveMemory(mem);
                lastCost = result.cost || lastCost;
            }

            return { skipped: false, chunks: chunks.length, mem, cost: lastCost };
        } finally {
            memoryBusy = false;
        }
    }

    /* 직접 편집용 텍스트 형식 */
    function memoryToEditText(mem) {
        const lines = ['# 관계 (이름 | 지금 관계 | 최근 변화)'];
        mem.relationships.forEach(item => {
            lines.push('- ' + [item.name, item.relation, item.change].join(' | '));
        });

        lines.push('', '# 내 상태 (기본 설정과 달라진 점)');
        mem.userState.forEach(item => lines.push('- ' + item));

        lines.push('', '# 할 일 ([ ] 안 함 · [x] 완료 · 할 일 | 시킨 사람 | 기한)');
        mem.todos.forEach(item => {
            lines.push(
                '- [' + (item.done ? 'x' : ' ') + '] ' +
                [item.text, item.from, item.due].join(' | ').replace(/(\s\|\s)+$/, '')
            );
        });

        lines.push('', '# 있었던 일 ([제목] 내용 · 위가 과거)');
        mem.events.forEach(item => {
            lines.push('- ' + (item.title ? '[' + item.title + '] ' : '') + item.summary);
        });

        return lines.join('\n');
    }

    function editTextToMemory(text, base) {
        const mem = sanitizeMemory(base);
        const out = { relationships: [], userState: [], todos: [], events: [] };
        let section = '';

        String(text || '').split('\n').forEach(rawLine => {
            const line = rawLine.trim();
            if (!line) return;

            if (line.startsWith('#')) {
                if (/관계/.test(line)) section = 'rel';
                else if (/상태/.test(line)) section = 'state';
                else if (/할\s*일/.test(line)) section = 'todo';
                else if (/있었던|사건/.test(line)) section = 'event';
                else section = '';
                return;
            }

            const item = line.replace(/^[-*•]\s*/, '').trim();
            if (!item) return;

            if (section === 'rel') {
                const [name, relation, change] = item.split('|').map(part => part.trim());
                out.relationships.push({ name, relation, change });
            } else if (section === 'state') {
                out.userState.push(item);
            } else if (section === 'todo') {
                const match = item.match(/^\[\s*([xXvV✓✔])?\s*\]\s*(.*)$/);
                const body = match ? match[2] : item;
                const [todoText, from, due] = body.split('|').map(part => part.trim());
                out.todos.push({ text: todoText, from, due, done: !!(match && match[1]) });
            } else if (section === 'event') {
                const match = item.match(/^\[([^\]]*)\]\s*(.*)$/);
                out.events.push(match
                    ? { title: match[1], summary: match[2] }
                    : { title: '', summary: item });
            }
        });

        return sanitizeMemory({ ...mem, ...out });
    }

    /* =========================
     * 설정 동기화 (내보내기 / 가져오기)
     * ========================= */
    function getSyncOpts() {
        const saved = GM_getValue(K_SYNC_OPTS, null);
        return {
            keys: !saved || saved.keys !== false,
            mem: !!(saved && saved.mem),
            cost: !!(saved && saved.cost)
        };
    }

    async function buildExportCode(opts) {
        const data = {};
        const put = key => {
            const value = GM_getValue(key, null);
            if (value === null || value === undefined || value === '') return;
            data[key] = value;
        };

        SYNC_BASE_KEYS.forEach(put);
        if (opts.keys) SYNC_SECRET_KEYS.forEach(put);
        if (opts.cost) SYNC_COST_KEYS.forEach(put);

        if (Array.isArray(data[K_PERSONAS])) data[K_PERSONAS] = compactSlots(data[K_PERSONAS], 1);
        if (Array.isArray(data[K_STYLES])) data[K_STYLES] = compactSlots(data[K_STYLES], 0);
        if (Array.isArray(data[K_WORLDS])) data[K_WORLDS] = compactSlots(data[K_WORLDS], 0);

        let rooms = 0;
        let npcRooms = 0;
        if (opts.mem && typeof GM_listValues === 'function') {
            try {
                const keys = GM_listValues() || [];

                keys.filter(isMemoryStorageKey).forEach(key => {
                    const mem = sanitizeMemory(GM_getValue(key, null));
                    if (isMemoryEmpty(mem)) return;
                    data[key] = mem;
                    rooms++;
                });

                keys.filter(isNpcStorageKey).forEach(key => {
                    const slots = compactSlots(GM_getValue(key, null), 0);
                    if (!slots.length) return;
                    data[key] = slots;
                    npcRooms++;
                });
            } catch (_) {}
        }

        const code = await encodeSyncCode({ version: 2, app: 'crack-se', data });
        return { code, rooms, npcRooms };
    }

    function applySyncData(parsed) {
        if (!parsed || typeof parsed !== 'object' || !parsed.data || typeof parsed.data !== 'object') {
            throw new Error('설정 데이터가 없어요');
        }

        const data = parsed.data;
        let settingsCount = 0;
        let rooms = 0;
        let npcRooms = 0;

        SYNC_IMPORT_KEYS.forEach(key => {
            if (Object.prototype.hasOwnProperty.call(data, key)) {
                GM_setValue(key, data[key]);
                settingsCount++;
            }
        });

        Object.keys(data).filter(isMemoryStorageKey).forEach(key => {
            GM_setValue(key, sanitizeMemory(data[key]));
            rooms++;
        });

        Object.keys(data).filter(isNpcStorageKey).forEach(key => {
            GM_setValue(key, normalizeSlots(data[key], 0));
            npcRooms++;
        });

        return { settingsCount, rooms, npcRooms };
    }

    /* =========================
     * 프롬프트
     * ========================= */
    function extractSceneFocus(text) {
        const cleaned = String(text || '')
            .replace(/\[\/\/\]:\s*#\s*\([^\n]*\)/g, ' ')
            .replace(/```상태창[\s\S]*?```/g, ' ')
            .replace(/```[\s\S]*?```/g, ' ')
            .trim();

        if (!cleaned) {
            return {
                recentDialogue: [],
                tail: '',
                keywords: []
            };
        }

        const quotes = [];
        const quotePattern = /"([^"\n]{1,2000})"/g;
        let match;

        while ((match = quotePattern.exec(cleaned))) {
            quotes.push(match[1].trim());
        }

        const tail = cleaned.slice(-3000).trim();

        return {
            recentDialogue: quotes.slice(-4),
            tail,
            keywords: extractSceneKeywords(tail)
        };
    }

    function buildPrompt(dialogue, action, context, latestSnapshot, memoryBlock) {
        const pov = GM_getValue(K_POV, 'first');
        const omni = pov === 'omni';
        const omniTalk = omni && GM_getValue(K_OMNI_TALK, false) === true;
        const omniNpc = omni && GM_getValue(K_OMNI_NPC, false) === true;
        const name = String(GM_getValue(K_NAME, '') || '').trim();

        /* 전지적 시점 첫머리 규칙: 켜 둔 대사 버튼에 따라 달라진다. */
        const omniHeadRule =
            '전지적 서술자로서 상대 캐릭터와 주변 인물의 반응·속마음은 [시점] 규칙 범위 안에서 쓸 수 있다. ' +
            (omniTalk && omniNpc
                ? '상대 캐릭터와 조연·NPC의 짧은 대사도 쓸 수 있다. 다만 누구의 것이든 큰 결정이나 장면의 결말은 대신 정하지 않는다.'
                : omniTalk
                    ? '상대 캐릭터의 짧은 대사도 쓸 수 있다. 조연·NPC의 대사는 쓰지 않는다. 다만 상대의 큰 결정이나 장면의 결말은 대신 정하지 않는다.'
                    : omniNpc
                        ? '조연·NPC의 짧은 대사도 쓸 수 있다. 다만 메인 상대 캐릭터의 대사, 결정, 다음 행동은 절대 쓰지 않는다.'
                        : '다만 상대 캐릭터와 조연·NPC의 대사, 결정, 다음 행동은 절대 쓰지 않는다.');
        const length = GM_getValue(K_LENGTH, 'medium');
        const persona = getActivePersona();
        const world = getActiveWorld();
        const npc = getActiveNpc();
        const style = getActiveStyle();

        const lines = [
            '너는 롤플레이 캐릭터 채팅에서 유저 캐릭터의 이번 대사와 행동을 문학적으로 확장하는 글쓰기 보조다.',
            '직전 상대 캐릭터 출력에 이어지는 유저 캐릭터의 현재 반응을 작성한다.',
            '이미 진행 중인 행동을 시작 전으로 되감지 않는다.',
            omni
                ? omniHeadRule
                : '상대 캐릭터의 다음 대사, 행동, 속마음, 감정, 반응을 새로 쓰지 않는다.',
            '새 사건과 설정을 입력 범위 밖으로 크게 만들지 않는다.'
        ];

        if (world) {
            lines.push('');
            lines.push('[세계관 · 배경 설정]');
            lines.push(world);
            lines.push('- 이 세계의 규칙·용어·시대상·분위기에 어긋나지 않게 쓴다. 세계관에 없는 설정·기술·제도·지명을 지어내지 않는다.');
            lines.push('- 세계관은 배경으로만 쓴다. 설정을 설명하듯 늘어놓지 않고, 지금 장면과 관련된 것만 자연스럽게 묻어나게 한다.');
            lines.push('- 최근 대화에서 드러난 사실과 충돌하면 최근 대화를 우선한다.');
        }

        if (persona) {
            lines.push('');
            lines.push('[유저 캐릭터 페르소나]');
            lines.push(persona);
            lines.push('- 기본 성격과 말투에 활용하되 최근 맥락과 충돌하면 최근 맥락을 우선한다.');
            lines.push('- 평소 옷차림이나 상태를 현재 사실처럼 억지로 되살리지 않는다.');
        }

        if (npc) {
            lines.push('');
            lines.push('[NPC 프로필 — 유저가 이 채팅방에 추가한 주변 인물]');
            lines.push(npc);
            lines.push('- 유저 캐릭터도 메인 상대 캐릭터도 아닌 별개의 인물이다. 서로 혼동하거나 합치지 않는다.');
            lines.push('- [이번 유저 대사]나 [이번 유저 행동]에 이 인물이 나오면 반드시 장면에 등장시킨다.');
            lines.push('- 입력에 나오지 않으면 지금 장소와 상황에 어울릴 때만 자연스럽게 등장시키거나 스치듯 언급한다. 어울리지 않으면 쓰지 않고, 한 번에 여러 명을 몰아넣지 않는다.');
            lines.push('- 성격·말투·호칭·관계는 프로필을 따르되, 프로필을 설명하듯 늘어놓지 않고 행동과 분위기로 드러낸다.');
            lines.push('- 프로필의 등장 계기는 대화 기록에 아직 나오지 않은 인물이 처음 등장할 때만 참고한다. 이미 나온 인물은 최근 대화의 상태를 우선한다.');
            lines.push(omniNpc
                ? '- 이 인물의 대사는 [시점] 규칙의 조연·NPC 대사 범위 안에서 쓴다.'
                : omni
                    ? '- 이 인물의 대사는 쓰지 않고 표정·몸짓·반응으로만 그린다.'
                    : '- 이 인물의 대사와 속마음은 쓰지 않는다. 유저 캐릭터가 보고 느끼는 범위에서 겉모습·몸짓·행동만 짧게 그린다.');
        }

        if (style) {
            lines.push('');
            lines.push('[문체 규칙]');
            lines.push(style);
            lines.push('- 위 문체 규칙을 적극 반영한다.');
        }

        if (memoryBlock) {
            lines.push('');
            lines.push('[장기기억 — 이 채팅방에서 자동 정리된 관계·현재 상태·할 일·있었던 일]');
            lines.push(memoryBlock);
            lines.push('- 우선순위: 최근 대화 > 장기기억의 현재 상태·관계 > 페르소나 기본 설정.');
            lines.push('- 장기기억의 현재 상태·관계가 페르소나와 다르면 장기기억을 따른다.');
            lines.push('- 지금 관계 단계에 맞는 거리감·호칭·말투로 반응한다. 가까워졌으면 그만큼 편하게, 틀어졌으면 그만큼 경계하거나 서먹하게.');
            lines.push('- 유저 캐릭터의 현재 상태(부상, 소지품, 처지, 숨기는 것 등)를 행동과 내면 묘사에 자연스럽게 반영한다.');
            lines.push('- 아직 하지 않은 할 일은 지금 장면과 관련 있을 때만 자연스럽게 떠올리거나 언급한다. 억지로 꺼내지 않는다.');
            lines.push('- 있었던 일은 회상이나 감정의 근거로만 쓰고, 기록에 없는 과거 사건을 지어내지 않는다.');
        }

        let latestAssistant = String(
            latestSnapshot && latestSnapshot.text || ''
        ).trim();
        let latestSceneSource = latestAssistant
            ? String(latestSnapshot && latestSnapshot.source || '현재 화면의 실제 마지막 메시지')
            : '';
        let priorContext = Array.isArray(context) ? context.slice() : [];

        /* 실제 화면의 마지막 메시지를 최우선으로 사용한다. 동일 내용은 이전 기록에서
         * 제거해 프롬프트가 같은 턴을 중복 강조하지 않게 한다. */
        if (latestAssistant) {
            for (let i = priorContext.length - 1; i >= 0; i--) {
                const plain = priorContext[i]
                    .replace(/^\[(?:유저|상대 캐릭터|역할 미확인|시작 상황\/플레이 가이드)\]\s*/, '')
                    .trim();
                if (plain === latestAssistant) {
                    priorContext.splice(i, 1);
                    break;
                }
            }
        }

        /* 화면 마지막 메시지를 못 찾은 경우에만 역할 라벨 기반 캐시를 사용한다. */
        if (!latestAssistant) {
            for (let i = priorContext.length - 1; i >= 0; i--) {
                if (/^\[상대 캐릭터\]/.test(priorContext[i])) {
                    latestAssistant = priorContext[i]
                        .replace(/^\[상대 캐릭터\]\s*/, '')
                        .trim();
                    latestSceneSource = '직전 상대 캐릭터 출력';
                    priorContext.splice(i, 1);
                    break;
                }
            }
        }

        /* 첫 턴에는 채팅 메시지 그룹이 없고 시작 카드만 존재할 수 있다.
         * 이때 시작 상황 카드를 직전 장면으로 직접 승격한다. */
        if (!latestAssistant) {
            for (let i = priorContext.length - 1; i >= 0; i--) {
                if (/^\[시작 상황\/플레이 가이드\]/.test(priorContext[i])) {
                    latestAssistant = priorContext[i]
                        .replace(/^\[시작 상황\/플레이 가이드\]\s*/, '')
                        .trim();
                    latestSceneSource = '첫 시작 장면';
                    priorContext.splice(i, 1);
                    break;
                }
            }
        }

        const sceneFocus = extractSceneFocus(latestAssistant);

        if (priorContext.length) {
            lines.push('');
            lines.push('[이전 대화 기록: 위가 과거, 아래가 최신]');
            priorContext.forEach(item => lines.push('· ' + item));
        }

        if ((context && context.length) || latestAssistant) {
            lines.push('');
            lines.push('[문맥 판정 규칙]');
            lines.push('- 먼저 현재 장면에서 장소, 함께 있는 인물, 제삼자의 질문이나 의심, 서로의 자세, 신체 접촉, 거리, 시선, 감정과 위기를 내부적으로 판정한다.');
            lines.push('- 상대 캐릭터가 방금 시작한 연기, 거짓말, 위장, 협조 요청, 질문 또는 행동 신호가 있다면 유저 반응은 그 의도를 즉시 이어받아야 한다.');
            lines.push('- 직전 출력 전체의 흐름을 읽고, 지금 유저가 가장 자연스럽게 반응해야 할 지점을 스스로 고른다.');
            lines.push('- 마지막 문장은 여러 단서 중 하나일 뿐이다. 마지막 문장만 기계적으로 받아치거나 그 표현을 반복하지 않는다.');
            lines.push('- 마지막 발화가 단순한 마무리, 확인, 호칭, 전환 문구라면 그 앞의 사건·감정·행동 변화에 반응해도 된다.');
            lines.push('- 질문·명령·제안이 있더라도 장면 전체의 감정선과 관계 변화까지 함께 고려하며, 반드시 첫 문장에서 직접 답할 필요는 없다.');
            lines.push('- 다만 "알겠습니다", "완수하겠습니다", "맡겨만 주십시오"처럼 어느 장면에도 붙일 수 있는 일반론만으로 끝내지 않는다.');
            lines.push('- 직전 장면의 장소, 행동, 감정, 관계, 문제 중 자연스러운 단서를 반영하되 특정 단어를 억지로 복창하지 않는다.');
            lines.push('- 현재 장면의 공동 목표와 당장 해결해야 할 위기를 페르소나와 평소 말투보다 우선한다.');
            lines.push('- 페르소나는 상황에 맞는 반응을 선택한 뒤 그 반응의 말투와 표현 방식에만 적용한다.');
            lines.push('- 첫 턴에는 [시작 상황/플레이 가이드] 안의 마지막 장면을 현재 시점으로 사용한다. 일반 턴에는 직전 상대 캐릭터 출력을 현재 시점으로 사용한다.');
            lines.push('- 입력된 대사나 행동이 현재 장면의 목적과 충돌하면, 입력의 핵심 정서나 의도만 살리고 장면에 맞게 자연스럽게 수정한다.');
            lines.push('- 입력 문장을 그대로 반복하거나 단순히 수식어만 붙이지 말고, 직전 장면에 직접 반응하도록 재구성한다.');
            lines.push('- 과거 상태와 현재 장면이 충돌하면 현재 장면의 상태가 사실이다.');
            lines.push('- [유저]와 [상대 캐릭터]의 역할을 절대 뒤바꾸지 않는다.');
            lines.push(omni
                ? '- 상대 캐릭터와 조연·NPC의 반응·대사는 [시점] 규칙에서 허용한 범위까지만 쓴다. 누구의 것이든 큰 결정이나 장면의 결말은 대신 진행하지 않는다.'
                : '- 상대 캐릭터의 다음 행동이나 반응을 대신 진행하지 않는다.');
            lines.push('- 완성문에는 직전 상대 캐릭터 메시지의 구체적인 상황·행동·감정·질문 중 최소 하나가 자연스럽게 드러나야 한다. 어느 장면에도 붙일 수 있는 일반적인 답변만 쓰지 않는다.');
            lines.push('- 맥락을 요약하거나 그대로 재진술하지 않는다.');
        }

        lines.push('');
        lines.push('[시점]');

        if (omni) {
            lines.push('- 3인칭 전지적 작가 시점으로 쓴다. 서술자는 장면 전체를 내려다보는 위치에 있다.');
            lines.push(
                name
                    ? '- 유저 캐릭터를 "' + name + '" 또는 자연스러운 3인칭 표현으로 지칭한다. 나/내가로 쓰지 않는다.'
                    : '- 유저 캐릭터를 그/그녀 등 자연스러운 3인칭 표현으로 지칭한다. 나/내가로 쓰지 않는다.'
            );
            lines.push('- 서술자는 장면 속 모든 인물의 겉과 속을 아는 위치에서 쓴다. 한 사람의 눈에 갇히지 않고 인물 사이를 자연스럽게 오간다.');
            lines.push('- 서술의 중심은 유저 캐릭터다. 분량의 6할 이상은 유저 캐릭터의 말·행동·내면에 쓴다.');
            lines.push('- [허용] 공간, 빛, 소리, 공기, 거리감 같은 장면 분위기를 서술자의 눈으로 묘사한다.');
            lines.push('- [허용] 유저 캐릭터의 말과 행동이 상대 캐릭터에게 닿는 순간의 반응을 2~3문장까지 그린다. 표정, 시선, 몸짓, 숨, 자세의 변화 등.');
            lines.push('- [허용] 상대 캐릭터의 속마음·감정을 서술자의 목소리로 짧게 드러낼 수 있다. 단, 직전 출력과 대화 기록에 드러난 성격·감정선에 근거해야 하며 새 비밀이나 새 설정을 지어내지 않는다.');
            lines.push('- [허용] 두 사람이 서로 모르는 엇갈림, 복선, 아이러니를 서술자만 아는 시선으로 한두 줄 넣을 수 있다. 단, 기록에 없는 사실을 확정하지 않는다.');

            if (omniTalk) {
                lines.push('- [허용] 상대 캐릭터의 대사를 1~3마디까지 쓴다. 각 대사는 짧게, 방금 유저 캐릭터의 말·행동에 대한 즉각적인 반응 범위 안에서만 쓴다.');
                lines.push('- 상대 캐릭터의 대사는 대화 기록에 나온 그 인물의 말투·호칭·성격을 그대로 따른다. 큰따옴표로 감싸고, 누가 한 말인지 바로 앞이나 뒤의 지문으로 분명히 알 수 있게 한다.');
                lines.push('- 유저 캐릭터의 대사와 상대 캐릭터의 대사가 헷갈리지 않게 한다. [이번 유저 대사]는 반드시 유저 캐릭터의 입에서 나와야 한다.');
                lines.push('- [금지] 상대 캐릭터의 긴 독백, 설명조 대사, 대사만 줄줄이 이어지는 주고받기.');
                lines.push('- [금지] 상대 캐릭터가 수락·거절·고백·약속·떠남 같은 큰 결정을 확정하는 것. 그런 결정은 상대 캐릭터의 다음 차례로 남긴다.');
            } else {
                lines.push('- [금지] 상대 캐릭터의 대사(따옴표 발화, 혼잣말, 속삭임 포함)를 쓰지 않는다.');
                lines.push('- [금지] 상대 캐릭터의 대답, 결정, 선택, 다음 행동을 진행하지 않는다. 상대가 무엇을 할지는 상대 캐릭터의 몫으로 남긴다.');
            }

            lines.push('- [인물 구분] 메인 상대 캐릭터는 대화 기록에서 유저 캐릭터와 주로 상대하는 중심 인물이다. 조연·NPC는 그 밖의 주변 인물(점원, 동료, 부하, 가족, 친구, 행인 등)이다.');

            if (omniNpc) {
                lines.push('- [허용] 조연·NPC의 대사를 장면 전체에서 1~3마디까지 쓴다. 각 대사는 짧게, 지금 벌어지는 일에 대한 자연스러운 반응·끼어들기·수군거림·안내 정도로만 쓴다.');
                lines.push('- 조연·NPC는 대화 기록이나 직전 장면에 이미 나왔거나, ' +
                    (npc ? '[NPC 프로필]에 있거나, ' : '') +
                    '그 장소에 당연히 있을 법한 인물만 쓴다. 기록에 나온 인물은 그 말투·호칭·유저 캐릭터와의 관계를 그대로 따른다.');
                lines.push('- 조연·NPC의 대사도 큰따옴표로 감싸고, 누가 한 말인지 바로 앞이나 뒤의 지문으로 분명히 알 수 있게 한다. 메인 상대 캐릭터의 대사와 섞이지 않게 한다.');
                lines.push('- [금지] 조연·NPC가 줄거리를 바꾸는 결정, 새 비밀·새 정보 폭로, 새 사건을 일으키는 것. 조연은 장면에 생기를 더하는 역할에 머문다.');
                lines.push('- [금지] 이름과 설정을 가진 새 주요 인물을 지어내는 것. ' +
                    (npc ? '[NPC 프로필]의 인물은 지어낸 인물이 아니므로 써도 된다. ' : '') +
                    '이름 없는 단역(점원, 행인 등)은 장소에 자연스러울 때만 쓴다.');
                lines.push('- [금지] 큰 사건, 장면 전환, 시간 건너뛰기.');
            } else {
                lines.push('- [금지] 조연·NPC의 대사를 쓰지 않는다. 주변 인물은 겉으로 보이는 반응과 분위기로만 그린다.');
                lines.push('- [금지] ' + (npc ? '[NPC 프로필]에 없는 ' : '') +
                    '새 인물 등장, 큰 사건, 장면 전환, 시간 건너뛰기.');
            }

            lines.push('- 마지막 문단은 상대 캐릭터가 이어서 반응할 여지를 남긴 채 끝낸다.');
        } else if (pov === 'third') {
            lines.push('- 3인칭 시점으로 쓴다.');
            lines.push(
                name
                    ? '- 유저 캐릭터를 "' + name + '" 또는 자연스러운 3인칭 표현으로 지칭한다.'
                    : '- 유저 캐릭터를 그/그녀 등 자연스러운 3인칭 표현으로 지칭한다.'
            );
            lines.push('- 나/내가로 쓰지 않는다.');
        } else {
            lines.push('- 1인칭 시점으로 쓰며 나/내가를 사용한다.');
        }

        lines.push('');
        lines.push('[대사와 행동 처리]');
        lines.push('- 대사 입력은 완성본이 아니라 상황에 맞게 고쳐 쓸 수 있는 초안으로 취급한다. 핵심 의도는 살리되 직전 장면과 충돌하는 표현은 자연스럽게 바꾼다.');
        lines.push('- 행동 입력도 초안으로 취급하며, 직전 장면의 자세·접촉·거리와 모순되지 않게 이어 쓴다.');
        lines.push('- 모든 행동·표정·감각·내면·상황 서술은 문단 전체의 맨 앞과 맨 뒤에 별표를 정확히 하나씩 붙여 반드시 *지문* 형식으로 출력한다.');
        lines.push('- 대사는 반드시 큰따옴표로 감싸고 별표 밖에 둔다. 예: "괜찮아."');
        lines.push('- 지문 예시: *나는 잠시 시선을 피한 채 손끝을 말아 쥐었다.*');
        lines.push('- **굵게**, ***굵은 이탤릭***, 밑줄 이탤릭은 쓰지 않는다. 지문에는 오직 단일 별표 한 쌍만 사용한다.');
        lines.push('- 한 문단 안에 대사와 지문을 섞지 않는다. 대사 문단과 지문 문단을 서로 다른 줄에 쓰고 사이에 빈 줄을 넣는다.');
        lines.push('- 진행형/상태형 행동은 이미 진행 중인 현재 순간부터 이어 쓴다.');
        lines.push('- 같은 표현, 같은 감정, 같은 행동을 반복하지 않는다.');
        lines.push('- 설명, 머리말, 코드블록 없이 완성된 본문만 출력한다.');
        lines.push('- 길이: ' + (LENGTHS[length] || LENGTHS.medium).guide);
        lines.push('- [절대 규칙] 완성문 전체는 공백·줄바꿈·별표·따옴표를 모두 포함해 반드시 2000자 미만이다. 문체 규칙이나 피드백이 더 긴 분량을 요구해도 이 규칙이 우선한다. 분량이 넘칠 것 같으면 묘사를 줄여 장면을 온전히 마무리하고, 문장을 중간에 끊지 않는다.');

        const user = [
            '[현재 장면의 기준 — ' + (latestSceneSource || '판별 실패') + ']',
            latestAssistant || '(현재 장면을 찾지 못함)',
            '',
            '[직전 장면 바로 앞뒤 맥락]',
            String(latestSnapshot && latestSnapshot.nearby || '').trim() || '(없음)',
            '',
            '[직전 장면의 최근 대화]',
            sceneFocus.recentDialogue.length
                ? sceneFocus.recentDialogue.map(item => '· ' + item).join('\n')
                : '(직접 발화 없음)',
            '',
            '[직전 장면의 최근 흐름]',
            sceneFocus.tail || latestAssistant || '(없음)',
            '',
            '[장면 전체 참고 단서 — 복창 의무 없음]',
            sceneFocus.keywords.join(', ') || '(없음)',
            '',
            '[이번 유저 대사]',
            dialogue.trim() || '(없음)',
            '',
            '[이번 유저 행동]',
            action.trim() || '(없음)',
            '',
            '직전 장면 전체의 흐름을 먼저 이해하고, 가장 자연스러운 반응 지점을 골라 현재 장면과 페르소나에 맞게 확장해. 마지막 문장만 기계적으로 받아치거나 특정 단어를 억지로 반복하지 마. 입력 초안이 장면과 충돌하면 핵심 의도만 살려 자연스럽게 고쳐 써. 완성문은 공백 포함 2000자 미만으로 끝내.'
        ].join('\n');

        return {
            system: lines.join('\n'),
            user
        };
    }

    /* 🔄 다시 뽑기 피드백: 왜 다시 뽑는지와 이전 결과를 요청 끝에 붙인다. */
    function buildRerollNote(previous, feedback) {
        const prev = String(previous || '').trim();
        const why = String(feedback || '').trim().slice(0, 1000);

        return [
            '[다시 쓰기 요청]',
            '유저가 아래 [이전 결과]가 마음에 들지 않아 다시 뽑는다.',
            '',
            '[이전 결과]',
            prev ? (prev.length > 6000 ? prev.slice(0, 6000) + '…' : prev) : '(없음)',
            '',
            '[유저 피드백 — 왜 다시 뽑는지]',
            why,
            '',
            '위 피드백을 가장 먼저 반영해서 같은 [이번 유저 대사]·[이번 유저 행동]을 처음부터 새로 써.',
            '- 피드백이 지적한 문제는 반드시 고친다. 피드백이 문제 삼지 않은 부분은 살려도 되지만, 이전 결과의 문장을 그대로 베끼지는 않는다.',
            '- 피드백이 분량·말투·분위기·내용을 지정하면 길이 설정이나 문체 규칙보다 피드백을 우선한다. 단, 공백 포함 2000자 미만이라는 규칙은 피드백보다 우선한다.',
            '- 지문은 *별표*, 대사는 큰따옴표라는 출력 형식과 [시점] 규칙은 그대로 지킨다.',
            '- 피드백에 대한 대답이나 설명 없이 완성된 본문만 출력한다.'
        ].join('\n');
    }

    function collectStoryDetail() {
        const texts = [];
        const seen = new Set();

        const roots = Array.from(document.querySelectorAll(
            '#story-detail-scroll .wrtn-markdown,' +
            '#story-detail-scroll,' +
            '[data-testid*="story-detail"],' +
            '[class*="story-detail"]'
        )).filter(isVisible);

        for (const el of roots) {
            let text = cleanContextLine(el.innerText || el.textContent || '');

            if (!text || text.length < 10 || seen.has(text)) continue;
            if (text.length > 12000) text = text.slice(0, 12000) + '…';

            seen.add(text);
            texts.push(text);
        }

        return texts.join('\n\n---\n\n');
    }

    function buildPersonaPrompt(keywords, storyDetail, recentContext, memoryBlock) {
        const system = [
            '너는 롤플레이 캐릭터 채팅용 유저 캐릭터 페르소나를 만드는 설정 보조다.',
            '제작자 설정, 상세 설명, 프롤로그와 최근 상황을 읽고 세계관에 자연스럽게 맞는 유저 캐릭터를 만든다.',
            '장기기억에 관계 변화나 현재 상태가 있으면 지금 시점 기준으로 반영한다.',
            '사용자가 적어 둔 세계관이 있으면 그 규칙·용어·시대상에 맞는 캐릭터로 만든다.',
            '상대 캐릭터나 NPC의 설정과 반응을 대신 확정하지 않는다.',
            '한국어로 작성한다.',
            '',
            '[출력 형식]',
            '# 캐릭터 이름 또는 한 줄 제목',
            '## 기본 정보',
            '## 성격',
            '## 말투',
            '## 배경',
            '## 관계 · 목표',
            '## 주의',
            '- 각 항목은 문장 또는 - 불릿으로 작성한다.',
            '- 코드블록, 표, 머리말, 설명은 쓰지 않는다.',
            '- 현재 장면에서 바뀔 수 있는 옷차림·청결·자세·소지품은 고정 사실로 과도하게 단정하지 않는다.'
        ].join('\n');

        const user = [
            '[사용자 키워드]',
            keywords.trim() || '(없음)',
            '',
            '[세계관 · 사용자가 적어 둔 배경 설정]',
            getActiveWorld() || '(없음)',
            '',
            '[제작자 설정 / 상세 설명]',
            storyDetail.trim() || '(읽은 설정 없음)',
            '',
            '[최근 채팅 맥락]',
            recentContext.length
                ? recentContext.map(item => '· ' + item).join('\n')
                : '(없음)',
            '',
            '[장기기억 — 관계·상태 변화]',
            memoryBlock || '(없음)',
            '',
            '위 자료를 바탕으로 페르소나 칸에 바로 넣을 완성형 페르소나만 출력해줘.'
        ].join('\n');

        return { system, user };
    }

    /* data: { hint, storyDetail, context, scene, memoryBlock, existing } */
    function buildNpcPrompt(data) {
        const name = String(GM_getValue(K_NAME, '') || '').trim();

        const system = [
            '너는 롤플레이 캐릭터 채팅에 추가할 NPC(주변 인물)의 프로필을 만드는 설정 보조다.',
            '최근 대화와 지금 장면을 읽고, 이 장면이나 바로 다음 장면에 자연스럽게 등장할 수 있는 인물을 만든다.',
            '',
            '[유저가 적은 정보]',
            '- 유저가 적은 이름·성별·직업·성격·관계는 바꾸거나 빼지 않고 모두 반영한다. 비어 있는 부분만 맥락에 맞게 채운다.',
            '- 유저가 아무것도 적지 않았으면 지금 장소와 사건에 가장 필요하거나 어울리는 인물을 하나 정한다.',
            '- 유저가 대화에 이미 나온 인물을 적었으면 새로 지어내지 말고, 기록에 나온 모습에 맞춰 그 인물의 프로필을 정리한다.',
            '- 한 명만 만든다. 유저가 여러 명을 적었을 때만 그 인원만큼 같은 형식으로 이어서 쓴다.',
            '',
            '[맥락 맞추기]',
            '- 세계관·시대상·장소·말투·이름 짓는 방식을 이 이야기에 맞춘다.',
            '- 유저 캐릭터, 메인 상대 캐릭터, 이미 추가된 NPC와 이름·역할이 겹치지 않게 한다.',
            '- 조연에 맞는 비중으로 만든다. 유저가 적지 않은 출생의 비밀, 숨은 정체, 줄거리를 뒤집는 설정은 넣지 않는다.',
            '- 유저 캐릭터와 메인 상대 캐릭터의 감정·과거·결정을 새로 확정하지 않는다.',
            '- 장기기억의 관계와 현재 상태를 지금 시점의 사실로 본다.',
            '',
            '[출력 형식]',
            '# NPC 이름',
            '## 기본 정보',
            '(나이대, 성별, 직업·역할, 눈에 띄는 겉모습)',
            '## 성격',
            '## 말투',
            '(말버릇과 호칭, 예시 대사 2개)',
            '## 관계',
            '(유저 캐릭터와의 관계, 메인 상대 캐릭터와의 관계)',
            '## 등장 계기',
            '(지금 장면에 어떻게 끼어들 수 있는지 1~2문장)',
            '- 괄호 안 설명은 출력하지 않는다. 각 항목은 짧은 문장이나 - 불릿으로 쓴다.',
            '- 한 명당 700자 안팎으로 쓴다. 매번 참고 자료로 쓰이므로 군더더기를 넣지 않는다.',
            '- 여러 명이어도 전체를 합쳐 공백 포함 2000자 미만으로 쓴다.',
            '- 한국어로 쓴다. 코드블록, 표, 머리말, 설명은 쓰지 않는다.'
        ].join('\n');

        const user = [
            '[유저가 적은 NPC 정보]',
            data.hint.trim() || '(없음 · 상황에 맞게 알아서)',
            '',
            '[세계관 · 유저가 적어 둔 배경 설정]',
            getActiveWorld() || '(없음)',
            '',
            '[제작자 설정 / 상세 설명]',
            data.storyDetail.trim() || '(읽은 설정 없음)',
            '',
            '[유저 캐릭터' + (name ? ' · 이름: ' + name : '') + ']',
            getActivePersona() || '(없음)',
            '',
            '[이미 추가된 NPC]',
            data.existing.trim() || '(없음)',
            '',
            '[장기기억 — 관계·상태 변화]',
            data.memoryBlock || '(없음)',
            '',
            '[최근 채팅 맥락 — 위가 과거, 아래가 최신]',
            data.context.length
                ? data.context.map(item => '· ' + item).join('\n')
                : '(없음)',
            '',
            '[지금 장면]',
            data.scene.trim() || '(최근 채팅 맥락의 마지막 부분을 지금 장면으로 본다)',
            '',
            '위 자료를 바탕으로 NPC 칸에 바로 넣을 완성형 프로필만 출력해줘.'
        ].join('\n');

        return { system, user };
    }

    /* 만들어진 프로필에서 "# 이름"을 찾아 칸 이름으로 쓴다. */
    function parseNpcProfile(text) {
        const body = String(text || '')
            .trim()
            .replace(/^```[a-z]*\s*/i, '')
            .replace(/\s*```$/, '')
            .trim();

        const names = Array.from(body.matchAll(/^#\s+(.+)$/gm))
            .map(match => cleanMemText(
                match[1]
                    .replace(/[*_#]/g, '')
                    .replace(/^\s*(?:NPC\s*)?이름\s*[:：]\s*/i, ''),
                40
            ))
            .filter(Boolean);

        return { name: names.join(', '), text: trimProfile(body, OUTPUT_MAX) };
    }

    /* =========================
     * 무료 키 우선 사용
     * - 무료 등급 한도는 "프로젝트 · 모델" 단위이고, 하루 한도는 미국 태평양 시간 자정에 다시 채워진다.
     * - 무료 키(결제 연결 안 된 프로젝트)를 먼저 쓰고, 하루 한도를 다 쓰면 유료 키로 넘어간다.
     * - 분당 한도에 걸리면 잠깐 기다렸다가 무료 키로 한 번 더 시도한다.
     * ========================= */
    function getFreeKey() {
        return String(GM_getValue(K_APIKEY_FREE, '') || '').trim();
    }

    function getPaidKey() {
        return String(GM_getValue(K_APIKEY, '') || '').trim();
    }

    function getCurrentModel() {
        return String(
            GM_getValue(K_MODEL, DEFAULT_MODELS[0].id) ||
            DEFAULT_MODELS[0].id
        ).trim();
    }

    /* 날짜 포맷터는 만들 때 비용이 커서 한 번만 만들어 재사용한다. */
    let pacificFormatter = null;

    function pacificDate(time) {
        const when = new Date(Number.isFinite(time) ? time : Date.now());
        try {
            if (!pacificFormatter) {
                pacificFormatter = new Intl.DateTimeFormat('en-CA', {
                    timeZone: 'America/Los_Angeles',
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit'
                });
            }
            return pacificFormatter.format(when);
        } catch (_) {
            return new Date(when.getTime() - 8 * 3600000).toISOString().slice(0, 10);
        }
    }

    /* 다음 충전 시각(태평양 자정)을 사용자 시간대로 보여준다. 한국은 오후 4시 또는 5시. */
    function nextFreeResetText() {
        const now = Date.now();
        const today = pacificDate(now);
        let low = now;
        let high = now + 26 * 3600000;

        for (let i = 0; i < 26; i++) {
            const mid = (low + high) / 2;
            if (pacificDate(mid) === today) low = mid;
            else high = mid;
        }

        /* high는 자정 직후 몇 ms 이내라서 가장 가까운 분으로 반올림한다. */
        const reset = new Date(Math.round(high / 60000) * 60000);
        try {
            return reset.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
        } catch (_) {
            return reset.getHours() + ':' + String(reset.getMinutes()).padStart(2, '0');
        }
    }

    function getFreeState() {
        const today = pacificDate();
        const saved = GM_getValue(K_FREE_STATE, null);

        if (!saved || typeof saved !== 'object' || saved.date !== today) {
            return { date: today, exhausted: {}, used: {} };
        }

        return {
            date: today,
            exhausted: saved.exhausted && typeof saved.exhausted === 'object' ? saved.exhausted : {},
            used: saved.used && typeof saved.used === 'object' ? saved.used : {}
        };
    }

    function saveFreeState(state) {
        GM_setValue(K_FREE_STATE, state);
    }

    /* 소진 표시는 30분마다 한 번씩 다시 확인한다.
     * 분당 한도를 하루 한도로 잘못 읽었을 때 하루 종일 유료로 새는 것을 막기 위해서다. */
    function isFreeExhausted(model) {
        const markedAt = getFreeState().exhausted[model];
        return Number.isFinite(markedAt) && Date.now() - markedAt < FREE_RECHECK_MS;
    }

    function markFreeExhausted(model) {
        const state = getFreeState();
        state.exhausted[model] = Date.now();
        saveFreeState(state);
    }

    function noteFreeSuccess(model) {
        const state = getFreeState();
        delete state.exhausted[model];
        state.used[model] = (parseInt(state.used[model], 10) || 0) + 1;
        saveFreeState(state);
        return state.used[model];
    }

    function freeUsedToday() {
        return Object.values(getFreeState().used)
            .reduce((sum, value) => sum + (parseInt(value, 10) || 0), 0);
    }

    /* 지금 요청을 보낼 수 있는 키가 있는지(자동 기억 정리 전에 확인). */
    function canRequestGemini() {
        const free = getFreeKey();
        return !!getPaidKey() || (!!free && !isFreeExhausted(getCurrentModel()));
    }

    function parseGeminiError(response) {
        let parsed = null;
        try {
            parsed = JSON.parse(response.responseText || '{}');
        } catch (_) {}

        const error = parsed && parsed.error ? parsed.error : {};
        const details = Array.isArray(error.details) ? error.details : [];
        let quota = null;
        let retrySec = null;
        let freeTier = false;

        details.forEach(detail => {
            const type = String(detail && detail['@type'] || '');

            if (type.includes('QuotaFailure') && Array.isArray(detail.violations)) {
                detail.violations.forEach(violation => {
                    const id = String(violation.quotaId || '') + ' ' + String(violation.quotaMetric || '');
                    if (/free_?tier/i.test(id)) freeTier = true;
                    if (/PerDay/i.test(id)) quota = 'day';
                    else if (/PerMinute/i.test(id) && quota !== 'day') quota = 'minute';
                });
            }

            if (type.includes('RetryInfo') && detail.retryDelay) {
                const seconds = parseFloat(String(detail.retryDelay));
                if (Number.isFinite(seconds)) retrySec = seconds;
            }
        });

        if (!freeTier && /free[_ ]?tier/i.test(String(error.message || ''))) freeTier = true;

        return {
            status: response.status,
            quota,
            retrySec,
            freeTier,
            message: 'API 오류 (' + response.status + ')' + (error.message ? ': ' + error.message : '')
        };
    }

    function geminiPost(apiKey, model, body, handlers) {
        GM_xmlhttpRequest({
            method: 'POST',
            url:
                'https://generativelanguage.googleapis.com/v1beta/models/' +
                encodeURIComponent(model) +
                ':generateContent?key=' +
                encodeURIComponent(apiKey),
            headers: { 'Content-Type': 'application/json' },
            data: body,
            timeout: 60000,
            onload(response) {
                if (response.status < 200 || response.status >= 300) {
                    handlers.fail(parseGeminiError(response));
                    return;
                }

                let data;
                try {
                    data = JSON.parse(response.responseText);
                } catch (_) {
                    handlers.fail({ status: 0, message: 'API 응답을 읽지 못했어요.' });
                    return;
                }
                handlers.ok(data);
            },
            onerror() {
                handlers.fail({ status: 0, message: '네트워크 오류예요.' });
            },
            ontimeout() {
                handlers.fail({ status: 0, message: '요청 시간이 초과됐어요.' });
            }
        });
    }

    /* =========================
     * Gemini / 모델
     * ========================= */
    function fetchModels(onDone, onError) {
        const apiKey = getFreeKey() || getPaidKey();

        if (!apiKey) {
            onError('API 키를 먼저 저장해 주세요.');
            return;
        }

        GM_xmlhttpRequest({
            method: 'GET',
            url:
                'https://generativelanguage.googleapis.com/v1beta/models' +
                '?pageSize=200&key=' +
                encodeURIComponent(apiKey),
            timeout: 30000,
            onload(response) {
                if (response.status < 200 || response.status >= 300) {
                    onError('모델 목록 조회 실패 (' + response.status + ')');
                    return;
                }

                try {
                    const data = JSON.parse(response.responseText);
                    const models = (data.models || [])
                        .filter(model => {
                            return (model.supportedGenerationMethods || [])
                                .includes('generateContent');
                        })
                        .filter(model => /gemini/i.test(model.name || ''))
                        .map(model => ({
                            id: String(model.name || '').replace(/^models\//, ''),
                            label:
                                model.displayName ||
                                String(model.name || '').replace(/^models\//, '')
                        }));

                    if (!models.length) {
                        onError('사용 가능한 Gemini 모델을 찾지 못했어요.');
                        return;
                    }

                    onDone(models);
                } catch (error) {
                    onError('모델 목록 응답을 읽지 못했어요.');
                }
            },
            onerror() {
                onError('네트워크 오류예요.');
            },
            ontimeout() {
                onError('모델 목록 요청 시간이 초과됐어요.');
            }
        });
    }

    /* =========================
     * 막힌 요청 기록 (같은 내용을 또 보내 크레딧만 나가는 것 방지)
     * ========================= */
    function memoryApplyOn() {
        return GM_getValue(K_MEM_USE, true) !== false;
    }

    function getBlockGuard() {
        const now = Date.now();
        const list = GM_getValue(K_BLOCK_GUARD, []);
        return (Array.isArray(list) ? list : []).filter(item =>
            item && typeof item.fp === 'string' && now - Number(item.at || 0) < BLOCK_GUARD_TTL
        );
    }

    function findBlocked(fp) {
        return getBlockGuard().find(item => item.fp === fp) || null;
    }

    function rememberBlocked(fp, reason, label) {
        const list = getBlockGuard().filter(item => item.fp !== fp);
        list.unshift({ fp, reason: String(reason || ''), label: String(label || ''), at: Date.now() });
        GM_setValue(K_BLOCK_GUARD, list.slice(0, BLOCK_GUARD_LIMIT));
    }

    function forgetBlocked(fp) {
        const list = getBlockGuard();
        const next = list.filter(item => item.fp !== fp);
        if (next.length !== list.length) GM_setValue(K_BLOCK_GUARD, next);
    }

    function textFingerprint(text) {
        const value = String(text || '');
        return hashContextId(value) + ':' + value.length;
    }

    function minutesAgoText(at) {
        const minutes = Math.max(0, Math.round((Date.now() - Number(at || 0)) / 60000));
        if (minutes < 1) return '방금';
        if (minutes < 60) return minutes + '분 전';
        return Math.round(minutes / 60) + '시간 전';
    }

    /* options.json: JSON으로 받기, options.onNotice(문구): 키 전환·대기 안내
     * options.guardKey: 막힘 판정에 쓸 내용 지문(없으면 요청 전체로 계산)
     * options.repeatGuard: 예전에 막힌 내용과 같을 때 'confirm'(물어보기, 기본) · 'skip'(안 보냄) · 'off'
     * onError(문구, info): info = { blocked, reason, cost, guardSkipped, guardCancelled } */
    function requestGemini(system, user, label, onDone, onError, options) {
        const freeKey = getFreeKey();
        const paidKey = getPaidKey();
        const model = getCurrentModel();
        const notice = options && typeof options.onNotice === 'function'
            ? options.onNotice
            : () => {};

        if (!freeKey && !paidKey) {
            onError('API 키가 없어요. ⚙️ 설정에서 먼저 저장해 주세요.');
            return;
        }

        const body = JSON.stringify({
            system_instruction: {
                parts: [{ text: system }]
            },
            contents: [{
                role: 'user',
                parts: [{ text: user }]
            }],
            generationConfig: options && options.json
                ? { maxOutputTokens: 8192, responseMimeType: 'application/json' }
                : { maxOutputTokens: 8192 }
        });

        let switchedFromFree = false;

        const guardFp = model + '|' + (
            options && options.guardKey
                ? String(options.guardKey)
                : textFingerprint(body)
        );
        const guardMode = (options && options.repeatGuard) || 'confirm';
        const priorBlock = guardMode === 'off' ? null : findBlocked(guardFp);

        if (priorBlock) {
            if (guardMode === 'skip') {
                onError(
                    '🚫 ' + minutesAgoText(priorBlock.at) + ' 구글에 막힌 내용과 똑같아서 다시 보내지 않았어요. (크레딧 아끼기)',
                    { guardSkipped: true, reason: priorBlock.reason }
                );
                return;
            }

            const ok = window.confirm(
                '🚫 ' + minutesAgoText(priorBlock.at) + ' 똑같은 대화·기억·설정으로 보낸 요청이 구글에 막혔어요.\n' +
                '(사유: ' + (priorBlock.reason || '알 수 없음') + ')\n\n' +
                '입력한 글만 바꿔서 보내도 같은 이유로 또 막힐 가능성이 커요.\n' +
                '막힌 요청에도 크레딧이 나갈 수 있어요.\n\n' +
                '그래도 보낼까요?'
            );
            if (!ok) {
                onError('보내지 않았어요. 크레딧은 안 나갔어요 🙂', { guardCancelled: true });
                return;
            }
        }

        const freeLimitMessage = () =>
            '🆓 오늘 이 모델(' + model + ')의 무료 한도를 다 썼어요.\n' +
            nextFreeResetText() + '에 다시 채워져요. 💳 유료 키를 넣으면 그동안 이어서 쓸 수 있어요.';

        const handleSuccess = (data, keyType) => {
            const candidate = data.candidates && data.candidates[0];
            const output = candidate &&
                candidate.content &&
                Array.isArray(candidate.content.parts)
                ? candidate.content.parts
                    .map(part => part.text || '')
                    .join('')
                    .trim()
                : '';

            if (!output) {
                const reason =
                    (data.promptFeedback && data.promptFeedback.blockReason) ||
                    (candidate && candidate.finishReason) ||
                    '알 수 없음';
                const blocked = BLOCK_REASONS.has(String(reason));
                const free = keyType === 'free';

                /* 막히거나 비어 있어도 구글이 쓴 토큰이 있으면 비용 기록에 남긴다. */
                const cost = recordCostUsage(
                    model,
                    data.usageMetadata,
                    (label || '요청') + (blocked ? ' 🚫막힘' : ' (빈 응답)'),
                    free
                );

                if (!blocked) {
                    onError(
                        '응답이 비어 있어요 (사유: ' + reason + ').' +
                            (cost ? '\n' + cost.message : ''),
                        { blocked: false, reason, cost }
                    );
                    return;
                }

                rememberBlocked(guardFp, reason, label);

                onError(
                    '🚫 구글이 이번 요청을 막았어요 (사유: ' + reason + ')\n' +
                        '키·크레딧 문제는 아니에요. 입력한 글뿐 아니라 같이 보낸 최근 대화·장기기억·페르소나까지 통째로 보고 막은 거예요.\n' +
                        '같은 내용으로 또 누르면 다시 막히고 크레딧이 나갈 수 있어서, 다음엔 보내기 전에 한 번 물어볼게요.' +
                        (cost ? '\n' + cost.message.replace('💸 이번', '💸 막힌 요청') : ''),
                    { blocked: true, reason, cost }
                );
                return;
            }

            forgetBlocked(guardFp);

            const free = keyType === 'free';
            const freeCount = free ? noteFreeSuccess(model) : 0;
            const cost = recordCostUsage(model, data.usageMetadata, label, free);

            if (cost) {
                if (free) {
                    cost.message = '🆓 무료 키로 처리 (₩0) · 오늘 무료 ' + freeCount + '회 · 누적 약 ₩' +
                        formatMoney(cost.totalKrw);
                } else if (switchedFromFree) {
                    cost.message = '💳 무료 한도를 다 써서 유료 키로 처리 · ' + cost.message.replace('💸 ', '');
                }
            }

            onDone(output, cost);
        };

        const attempt = (keyType, retriedFree) => {
            const apiKey = keyType === 'free' ? freeKey : paidKey;

            geminiPost(apiKey, model, body, {
                ok: data => handleSuccess(data, keyType),
                fail: info => {
                    if (keyType === 'free') {
                        if (info.status === 429) {
                            /* 분당 한도: 잠깐 기다렸다가 무료로 한 번 더 */
                            const waitSec = Number.isFinite(info.retrySec) ? info.retrySec : 10;
                            if (info.quota === 'minute' && !retriedFree && waitSec <= FREE_MINUTE_WAIT_MAX) {
                                notice('🆓 무료 분당 한도에 걸려서 ' + Math.ceil(waitSec) + '초 뒤 다시 시도할게요…');
                                setTimeout(() => attempt('free', true), (Math.ceil(waitSec) + 1) * 1000);
                                return;
                            }

                            if (info.quota !== 'minute') markFreeExhausted(model);

                            if (paidKey) {
                                switchedFromFree = true;
                                notice('🆓 무료 한도를 다 써서 💳 유료 키로 이어서 할게요…');
                                attempt('paid', true);
                                return;
                            }

                            onError(info.quota === 'minute'
                                ? '🆓 무료 분당 한도에 걸렸어요. ' + Math.ceil(waitSec) + '초쯤 뒤에 다시 눌러주세요.'
                                : freeLimitMessage());
                            return;
                        }

                        /* 구글 서버가 바쁠 때(5xx)는 유료 키로 넘긴다. */
                        if ((info.status >= 500 || info.status === 0) && paidKey) {
                            switchedFromFree = true;
                            notice('🆓 무료 키 응답이 불안정해서 💳 유료 키로 시도할게요…');
                            attempt('paid', true);
                            return;
                        }

                        onError('🆓 무료 키 오류 · ' + info.message);
                        return;
                    }

                    if (info.status === 429 && info.freeTier) {
                        onError(
                            '💳 유료 키 칸의 키가 무료 등급(결제 미연결)으로 보여요.\n' +
                            freeLimitMessage()
                        );
                        return;
                    }

                    onError(info.message);
                }
            });
        };

        if (freeKey && !isFreeExhausted(model)) {
            attempt('free', false);
        } else if (paidKey) {
            switchedFromFree = !!freeKey;
            attempt('paid', true);
        } else {
            onError(freeLimitMessage());
        }
    }

    /* =========================
     * 비용 추정
     * ========================= */
    function getModelCostRates(modelId, inputTokens) {
        const id = String(modelId || '').toLowerCase();
        const over200k = Number(inputTokens || 0) > 200000;

        if (id.includes('gemini-2.5-pro')) {
            return {
                input: over200k ? 2.50 : 1.25,
                output: over200k ? 15.00 : 10.00,
                label: over200k ? 'Gemini 2.5 Pro >200K' : 'Gemini 2.5 Pro'
            };
        }

        if (id.includes('gemini-2.5-flash-lite')) {
            return {
                input: 0.10,
                output: 0.40,
                label: 'Gemini 2.5 Flash-Lite'
            };
        }

        if (id.includes('gemini-2.5-flash')) {
            return {
                input: 0.30,
                output: 2.50,
                label: 'Gemini 2.5 Flash'
            };
        }

        return {
            input: 1.50,
            output: 9.00,
            label: (modelId || '알 수 없는 모델') + ' · 임시 추정'
        };
    }

    function getUsageTokens(usage) {
        const data = usage || {};

        const input =
            Number(data.promptTokenCount || 0) +
            Number(data.cachedContentTokenCount || 0);

        const output =
            Number(data.candidatesTokenCount || 0) +
            Number(data.thoughtsTokenCount || 0);

        return {
            input,
            output,
            total: Number(data.totalTokenCount || input + output)
        };
    }

    function formatMoney(value) {
        const number = Number(value || 0);

        if (number < 1) return number.toFixed(2);
        if (number < 1000) return number.toFixed(1);

        return Math.round(number).toLocaleString('ko-KR');
    }

    function getCostLog() {
        const value = GM_getValue(K_COST_LOG, []);
        return Array.isArray(value) ? value : [];
    }

    function recordCostUsage(modelId, usage, label, free) {
        const tokens = getUsageTokens(usage);

        if (!tokens.input && !tokens.output) return null;

        const rates = getModelCostRates(modelId, tokens.input);
        /* 무료 키로 처리한 요청은 요금이 없으므로 ₩0으로 기록한다. */
        const usd = free
            ? 0
            : (
                tokens.input * rates.input +
                tokens.output * rates.output
            ) / 1000000;

        const usdkrw = Math.max(
            1,
            parseFloat(GM_getValue(K_COST_USDKRW, 1400)) || 1400
        );

        const krw = usd * usdkrw;
        const totalUsd =
            (parseFloat(GM_getValue(K_COST_TOTAL_USD, 0)) || 0) + usd;

        const totalIn =
            (parseInt(GM_getValue(K_COST_TOTAL_IN, 0), 10) || 0) +
            tokens.input;

        const totalOut =
            (parseInt(GM_getValue(K_COST_TOTAL_OUT, 0), 10) || 0) +
            tokens.output;

        const totalReq =
            (parseInt(GM_getValue(K_COST_REQ_COUNT, 0), 10) || 0) + 1;

        GM_setValue(K_COST_TOTAL_USD, totalUsd);
        GM_setValue(K_COST_TOTAL_IN, totalIn);
        GM_setValue(K_COST_TOTAL_OUT, totalOut);
        GM_setValue(K_COST_REQ_COUNT, totalReq);

        const entry = {
            at: new Date().toLocaleString('ko-KR'),
            label: (label || '요청') + (free ? ' 🆓' : ''),
            model: modelId,
            modelLabel: free ? rates.label + ' · 무료' : rates.label,
            free: !!free,
            input: tokens.input,
            output: tokens.output,
            usd,
            krw
        };

        const log = getCostLog();
        log.unshift(entry);
        GM_setValue(K_COST_LOG, log.slice(0, 50));

        return {
            ...entry,
            totalUsd,
            totalKrw: totalUsd * usdkrw,
            totalIn,
            totalOut,
            totalReq,
            message:
                '💸 이번 약 ₩' +
                formatMoney(krw) +
                ' / 누적 약 ₩' +
                formatMoney(totalUsd * usdkrw)
        };
    }

    function getCostTopText(lastInfo) {
        if (!GM_getValue(K_COST_ON, true)) {
            return '표시 꺼짐 · 비용 기록은 계속 누적돼요.';
        }

        const usdkrw = Math.max(
            1,
            parseFloat(GM_getValue(K_COST_USDKRW, 1400)) || 1400
        );

        const totalUsd =
            parseFloat(GM_getValue(K_COST_TOTAL_USD, 0)) || 0;

        const totalIn =
            parseInt(GM_getValue(K_COST_TOTAL_IN, 0), 10) || 0;

        const totalOut =
            parseInt(GM_getValue(K_COST_TOTAL_OUT, 0), 10) || 0;

        const totalReq =
            parseInt(GM_getValue(K_COST_REQ_COUNT, 0), 10) || 0;

        const last = lastInfo || getCostLog()[0];

        const lines = [
            '누적 약 ₩' +
                formatMoney(totalUsd * usdkrw) +
                ' · 요청 ' +
                totalReq +
                '회',
            '입력 ' +
                totalIn.toLocaleString('ko-KR') +
                'tok · 출력 ' +
                totalOut.toLocaleString('ko-KR') +
                'tok'
        ];

        if (last) {
            lines.push(
                '최근: ' +
                last.label +
                ' · 약 ₩' +
                formatMoney(last.krw)
            );
        }

        if (getFreeKey()) {
            const model = getCurrentModel();
            lines.push(
                '🆓 오늘 무료 ' + freeUsedToday() + '회' +
                    (isFreeExhausted(model)
                        ? ' · 이 모델 무료 다 씀 → ' + (getPaidKey() ? '💳 유료 키 사용 중' : '충전 대기')
                        : ' · 무료 먼저 사용 중') +
                    ' · ' + nextFreeResetText() + ' 충전'
            );
        }

        return lines.join('\n');
    }

    function getCostSummaryText() {
        const lines = [getCostTopText()];

        const log = getCostLog().slice(0, 15);

        if (log.length) {
            lines.push('');
            lines.push('최근 사용내역');

            log.forEach((item, index) => {
                lines.push(
                    (index + 1) +
                    '. ' +
                    item.at +
                    ' · ' +
                    item.label +
                    ' · ' +
                    item.modelLabel +
                    ' · 약 ₩' +
                    formatMoney(item.krw)
                );
            });
        } else {
            lines.push('');
            lines.push('아직 기록된 요청이 없어요.');
        }

        lines.push('');
        lines.push(
            '※ Standard 단가 기반의 대략값이며 무료 티어, 캐시, 세금, 실제 환율은 다를 수 있어요.'
        );

        return lines.join('\n');
    }

    function resetCostStats() {
        GM_setValue(K_COST_TOTAL_USD, 0);
        GM_setValue(K_COST_TOTAL_IN, 0);
        GM_setValue(K_COST_TOTAL_OUT, 0);
        GM_setValue(K_COST_REQ_COUNT, 0);
        GM_setValue(K_COST_LOG, []);
    }

    /* =========================
     * 채팅 입력
     * ========================= */
    function findChatInput() {
        const panel = document.getElementById(PANEL_ID);

        const candidates = Array.from(document.querySelectorAll(
            'textarea, [contenteditable="true"], [contenteditable=""]'
        )).filter(el => {
            if (panel && panel.contains(el)) return false;
            return isVisible(el);
        });

        candidates.sort((a, b) => {
            return b.getBoundingClientRect().top - a.getBoundingClientRect().top;
        });

        return candidates[0] || null;
    }

    /* 채팅 입력창에 글을 넣고 그 입력창을 돌려준다(못 찾으면 null). */
    function fillChatInput(text) {
        const el = findChatInput();

        if (!el) return null;

        if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
            const prototype =
                el.tagName === 'TEXTAREA'
                    ? window.HTMLTextAreaElement.prototype
                    : window.HTMLInputElement.prototype;

            const descriptor =
                Object.getOwnPropertyDescriptor(prototype, 'value');

            if (descriptor && descriptor.set) {
                descriptor.set.call(el, text);
            } else {
                el.value = text;
            }

            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
        } else {
            el.focus();
            el.textContent = text;

            try {
                el.dispatchEvent(new InputEvent('input', {
                    bubbles: true,
                    inputType: 'insertText',
                    data: text
                }));
            } catch (_) {
                el.dispatchEvent(new Event('input', { bubbles: true }));
            }
        }

        try {
            el.blur();
        } catch (_) {}

        return el;
    }

    function insertIntoChat(text) {
        return !!fillChatInput(text);
    }

    /* =========================
     * 긴 글 나눠 보내기
     * - 부풀린 글이 한 번에 보낼 수 있는 글자 수를 넘으면 문단 단위로 나눈다.
     * - 조각을 하나 보내고, 상대 답장이 끝난 것을 확인한 뒤 다음 조각을 보낸다.
     * ========================= */
    function splitSendOn() {
        return GM_getValue(K_SPLIT_ON, true) !== false;
    }

    function getSplitLimit() {
        const saved = clamp(
            parseInt(GM_getValue(K_SPLIT_MAX, SPLIT_DEFAULT_MAX), 10) || SPLIT_DEFAULT_MAX,
            SPLIT_LIMIT_MIN,
            SPLIT_LIMIT_MAX
        );

        /* 크랙 입력창에 글자 수 제한이 걸려 있으면 그보다 길게 자르지 않는다. */
        const input = findChatInput();
        const native = input ? parseInt(input.maxLength, 10) : 0;

        return native >= SPLIT_LIMIT_MIN ? Math.min(saved, native) : saved;
    }

    function cutByLength(text, limit) {
        const out = [];
        let rest = String(text || '');

        while (rest.length > limit) {
            let at = limit;
            const code = rest.charCodeAt(at - 1);
            /* 이모지 한가운데를 자르지 않는다. */
            if (code >= 0xD800 && code <= 0xDBFF) at--;
            out.push(rest.slice(0, at));
            rest = rest.slice(at);
        }

        if (rest) out.push(rest);
        return out;
    }

    /* 한 문단이 통째로 한도를 넘을 때만 쓴다: 문장 단위로, 그래도 길면 글자 수로 자른다.
     * *지문*이었으면 잘린 조각마다 별표를 다시 붙인다. */
    function splitLongParagraph(paragraph, limit) {
        const wrapped =
            paragraph.length > 2 &&
            paragraph.startsWith('*') &&
            paragraph.endsWith('*');
        const inner = wrapped ? paragraph.slice(1, -1) : paragraph;
        const room = wrapped ? limit - 2 : limit;
        const sentences =
            inner.match(/[^.!?…。]*[.!?…。]+["”’」』)]*\s*|[^.!?…。]+$/g) || [inner];

        const pieces = [];
        let current = '';

        for (const sentence of sentences) {
            const chunks = sentence.length > room ? cutByLength(sentence, room) : [sentence];

            for (const chunk of chunks) {
                if (current && (current + chunk).trimEnd().length > room) {
                    pieces.push(current.trim());
                    current = '';
                }
                current += chunk;
            }
        }

        if (current.trim()) pieces.push(current.trim());

        return pieces
            .filter(Boolean)
            .map(piece => wrapped ? '*' + piece + '*' : piece);
    }

    /* 문단들을 앞에서부터 cap 글자 안에 들어가는 만큼씩 묶는다. */
    function packParagraphs(units, cap) {
        const parts = [];
        let current = [];
        let size = 0;

        for (const unit of units) {
            if (current.length && size + 2 + unit.length > cap) {
                parts.push(current.join('\n\n'));
                current = [];
                size = 0;
            }

            size += (current.length ? 2 : 0) + unit.length;
            current.push(unit);
        }

        if (current.length) parts.push(current.join('\n\n'));
        return parts;
    }

    /* 글을 limit 글자 이하의 조각들로 나눈다.
     * 조각 수는 최소로 하고, 그 안에서 조각 길이를 최대한 고르게 맞춘다
     * (2100자를 2000 + 100이 아니라 1050 + 1050쯤으로). */
    function splitForChat(text, limit) {
        const source = String(text || '').trim();
        if (!source) return [];
        if (source.length <= limit) return [source];

        const units = [];
        source
            .split(/\n\s*\n+/)
            .map(item => item.trim())
            .filter(Boolean)
            .forEach(paragraph => {
                if (paragraph.length <= limit) units.push(paragraph);
                else units.push(...splitLongParagraph(paragraph, limit));
            });

        const count = packParagraphs(units, limit).length;
        if (count < 2) return packParagraphs(units, limit);

        const total = units.reduce((sum, unit) => sum + unit.length, 0) +
            2 * (units.length - 1);
        let low = Math.max(
            Math.ceil(total / count),
            ...units.map(unit => unit.length)
        );
        let high = limit;

        while (low < high) {
            const mid = Math.floor((low + high) / 2);
            if (packParagraphs(units, mid).length <= count) high = mid;
            else low = mid + 1;
        }

        return packParagraphs(units, low);
    }

    function readChatInputText(el) {
        if (!el) return '';

        return el.tagName === 'TEXTAREA' || el.tagName === 'INPUT'
            ? String(el.value || '')
            : String(el.textContent || '');
    }

    const SEND_WORDS = /보내|전송|send|submit/i;
    const NOT_SEND_WORDS = /stop|중지|중단|멈춤|멈추|취소|cancel|첨부|attach|upload|업로드|이미지|image|사진|photo|파일|file|mic|음성|voice|추가|plus|설정|setting|menu|메뉴|더보기|more|닫기|close|추천|suggest|자동/i;

    function buttonLabelText(button) {
        return [
            button.getAttribute('aria-label'),
            button.getAttribute('title'),
            button.getAttribute('data-testid'),
            button.getAttribute('name'),
            button.textContent
        ]
            .filter(Boolean)
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
    }

    /* 버튼의 "생김새"(이름 + 아이콘 모양). 전송 버튼이 답장 생성 중에는
     * 중지 버튼으로 바뀌는데, 그걸 전송 버튼으로 착각해 누르지 않기 위해 쓴다. */
    function buttonShapeSig(button) {
        const shapes = Array.from(button.querySelectorAll('path, use, img'))
            .map(node =>
                node.getAttribute('d') ||
                node.getAttribute('href') ||
                node.getAttribute('xlink:href') ||
                node.getAttribute('src') ||
                ''
            )
            .join('|');

        return hashContextId(buttonLabelText(button) + '#' + shapes);
    }

    function isButtonDisabled(button) {
        return !!button.disabled || button.getAttribute('aria-disabled') === 'true';
    }

    /* 입력창 주변에서 전송 버튼을 찾는다.
     * 이름에 "전송/보내기/send"가 있으면 그것을, 없으면 입력창 오른쪽에 붙은 버튼을 고른다. */
    function findSendButton(input) {
        if (!input) return null;

        const panel = document.getElementById(PANEL_ID);
        const fab = document.getElementById(FAB_ID);
        const inputRect = input.getBoundingClientRect();
        const viewport = getViewport();
        let node = input.parentElement;

        for (let depth = 0; node && node !== document.body && depth < 7; depth++) {
            /* 화면 절반을 넘는 큰 묶음까지 올라갔으면 입력 영역을 벗어난 것이다. */
            if (depth > 1 && node.getBoundingClientRect().height > viewport.height * 0.5) break;

            let best = null;
            let bestScore = 0;

            for (const button of node.querySelectorAll('button, [role="button"], input[type="submit"]')) {
                if (button === fab || (panel && panel.contains(button))) continue;
                if (!isVisible(button)) continue;

                const label = buttonLabelText(button);
                const named = SEND_WORDS.test(label);
                if (!named && NOT_SEND_WORDS.test(label)) continue;

                const rect = button.getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                const rightSide = centerX > inputRect.left + inputRect.width * 0.6;
                const submit = String(button.getAttribute('type') || '').toLowerCase() === 'submit';
                if (!named && !submit && !rightSide) continue;

                const score =
                    1 +
                    (named ? 100 : 0) +
                    (submit ? 40 : 0) +
                    (rightSide ? 10 : 0) +
                    (centerX / Math.max(1, viewport.width)) * 5;

                if (score > bestScore) {
                    bestScore = score;
                    best = button;
                }
            }

            if (best) return best;
            node = node.parentElement;
        }

        return null;
    }

    /* 전송 버튼을 못 찾았을 때의 예비 방법: 폼 제출 또는 Enter 키. */
    function submitByKeyboard(input) {
        const form = input.form;

        if (form && typeof form.requestSubmit === 'function') {
            try {
                form.requestSubmit();
                return;
            } catch (_) {}
        }

        const init = {
            key: 'Enter',
            code: 'Enter',
            keyCode: 13,
            which: 13,
            bubbles: true,
            cancelable: true
        };

        ['keydown', 'keypress', 'keyup'].forEach(type => {
            try {
                input.dispatchEvent(new KeyboardEvent(type, init));
            } catch (_) {}
        });
    }

    function topLevelChatGroups() {
        const panel = document.getElementById(PANEL_ID);

        return Array.from(document.querySelectorAll('[data-message-group-id]')).filter(group => {
            if (panel && panel.contains(group)) return false;
            const parent = group.parentElement;
            return !(parent && parent.closest && parent.closest('[data-message-group-id]'));
        });
    }

    function chatGroupIds() {
        return new Set(
            topLevelChatGroups().map(group => group.getAttribute('data-message-group-id') || '')
        );
    }

    /* 조각을 보내기 전에는 없던 메시지 묶음(= 방금 보낸 내 메시지 + 상대 답장)만 읽는다. */
    function readNewChatGroups(knownIds) {
        let count = 0;
        let size = 0;
        let empty = 0;

        for (const group of topLevelChatGroups()) {
            if (knownIds.has(group.getAttribute('data-message-group-id') || '')) continue;

            const length = getRawNodeText(group).replace(/\s+/g, '').length;
            count++;
            size += length;
            if (!length) empty++;
        }

        return { count, size, empty };
    }

    let newestApiLimit = 10;

    /* 크랙 서버의 가장 최신 메시지 하나(누가 썼는지, 길이)만 확인한다. */
    async function fetchNewestCrackMessage() {
        const load = limit => crackApiGet('/messages?limit=' + limit);
        let response;

        try {
            response = await load(newestApiLimit);
        } catch (error) {
            if (newestApiLimit === 50) throw error;
            /* 작은 limit을 안 받아 주면 원래 쓰던 값으로 바꾼다. */
            newestApiLimit = 50;
            response = await load(50);
        }

        const data = response && response.data;
        const list = orderCrackMessages(
            data && Array.isArray(data.messages) ? data.messages : []
        ).filter(message => crackRole(message) !== 'system');

        const newest = list[list.length - 1];
        if (!newest) return null;

        const content = String(newest.content || newest.text || newest.message || '');

        return {
            key: crackMessageId(newest) || hashContextId(content.slice(0, 200)),
            role: crackRole(newest),
            size: content.length
        };
    }

    function waitMs(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function splitStop(message, nextIndex, extra) {
        return Object.assign(new Error(message), { nextIndex }, extra || {});
    }

    /* 방금 보낸 조각에 대한 상대 답장이 끝날 때까지 기다린다.
     * - 크랙 서버를 읽을 수 있으면: 서버의 최신 메시지가 "새 캐릭터 메시지"이고
     *   두 번 연속 같은 길이이며, 화면 글자도 더 안 변할 때.
     * - 서버를 못 읽으면: 화면에 새 메시지 묶음이 2개(내 메시지 + 답장) 이상 생기고
     *   글자가 더 안 변할 때. */
    async function waitForReplyDone(watch) {
        const startedAt = Date.now();
        const api = {
            usable: !!watch.apiOk,
            busy: false,
            lastAt: 0,
            fails: 0,
            prevMark: '',
            done: false
        };
        let lastSig = '';
        let lastChangeAt = startedAt;

        for (;;) {
            watch.alive();

            const now = Date.now();
            if (now - startedAt > SPLIT_REPLY_TIMEOUT_MS) throw new Error('reply-timeout');

            const dom = readNewChatGroups(watch.knownIds);
            const sig = dom.count + ':' + dom.size;
            if (sig !== lastSig) {
                lastSig = sig;
                lastChangeAt = now;
            }
            const quiet = now - lastChangeAt >= SPLIT_QUIET_MS;

            if (api.usable && !api.busy && now - api.lastAt >= SPLIT_API_POLL_MS) {
                api.busy = true;
                api.lastAt = now;

                fetchNewestCrackMessage()
                    .then(newest => {
                        api.fails = 0;
                        const fresh =
                            newest &&
                            newest.role === 'assistant' &&
                            newest.size > 0 &&
                            newest.key !== watch.baselineKey;
                        const mark = fresh ? newest.key + ':' + newest.size : '';
                        api.done = !!mark && mark === api.prevMark;
                        api.prevMark = mark;
                    })
                    .catch(() => {
                        api.fails++;
                        if (api.fails >= 3) api.usable = false;
                    })
                    .then(() => {
                        api.busy = false;
                    });
            }

            const done = api.usable
                ? api.done && quiet
                : dom.count >= 2 && !dom.empty && quiet &&
                    now - startedAt >= SPLIT_DOM_MIN_WAIT_MS;

            if (done) return;

            await waitMs(SPLIT_POLL_MS);
        }
    }

    async function waitForInputCleared(maxMs) {
        const until = Date.now() + maxMs;

        while (Date.now() < until) {
            await waitMs(250);
            const input = findChatInput();
            if (!input || !readChatInputText(input).trim()) return true;
        }

        return false;
    }

    /* parts[startIndex]부터 차례로 보낸다.
     * 멈추면 Error를 던지고, error.nextIndex가 "다음에 이어 보낼 조각 번호"다.
     * onStep(index, 'send' | 'wait')로 진행 상황을 알린다. */
    async function sendPartsToChat(parts, startIndex, job, onStep) {
        const roomKey = getCurrentRoomKey();
        const total = parts.length;
        let sendSig = '';

        const alive = nextIndex => {
            if (job.cancelled) {
                throw splitStop('cancelled', nextIndex, { cancelled: true });
            }
            if (getCurrentRoomKey() !== roomKey) {
                throw splitStop('채팅방이 바뀌어서 나눠 보내기를 멈췄어요.', nextIndex);
            }
        };

        /* 조각은 입력창에 들어갔는데 전송을 못 한 경우: 사용자가 직접 전송을 누르면 된다. */
        const leftInInput = index => splitStop(
            index === total - 1
                ? '마지막 조각을 입력창에 넣어 뒀는데 전송 버튼을 못 눌렀어요.\n직접 전송을 눌러 주세요.'
                : (index + 1) + '번째 조각을 입력창에 넣어 뒀는데 전송 버튼을 못 눌렀어요.\n' +
                    '직접 전송을 누르고, 답장이 끝나면 아래 버튼으로 이어 보내 주세요.',
            index + 1,
            { filled: true }
        );

        for (let i = startIndex; i < total; i++) {
            const part = parts[i];

            alive(i);
            if (typeof onStep === 'function') onStep(i, 'send');

            let input = findChatInput();
            if (!input) {
                throw splitStop('채팅 입력창을 찾지 못했어요. 채팅방 안에서 다시 눌러 주세요.', i);
            }

            const leftover = readChatInputText(input).trim();
            if (leftover && leftover !== part.trim()) {
                throw splitStop(
                    '입력창에 다른 글이 남아 있어서 멈췄어요.\n먼저 보내거나 지운 뒤 다시 눌러 주세요.',
                    i
                );
            }

            /* 보내기 전 상태를 기억해 둔다(답장이 왔는지 비교하는 기준). */
            const knownIds = chatGroupIds();
            let baselineKey = '';
            let apiOk = false;

            if (i < total - 1 && getCrackChatId() && getCrackToken()) {
                try {
                    const newest = await fetchNewestCrackMessage();
                    baselineKey = newest ? newest.key : '';
                    apiOk = true;
                } catch (_) {}

                alive(i);
            }

            if (!fillChatInput(part)) {
                throw splitStop('채팅 입력창을 찾지 못했어요. 채팅방 안에서 다시 눌러 주세요.', i);
            }

            const filledAt = Date.now();
            const pressUntil = filledAt +
                (i > startIndex ? SPLIT_BUTTON_WAIT_MS : SPLIT_FIRST_BUTTON_WAIT_MS);
            let sawButton = false;

            await waitMs(350);

            for (;;) {
                /* 멈추기를 눌렀으면 아직 안 보낸 조각은 입력창에서 도로 뺀다. */
                if (job.cancelled && getCurrentRoomKey() === roomKey) fillChatInput('');
                alive(i);

                input = findChatInput() || input;

                if (!readChatInputText(input).trim()) {
                    /* 페이지가 입력창을 비웠으면 다시 넣는다. */
                    fillChatInput(part);
                } else {
                    const button = findSendButton(input);

                    if (button) {
                        sawButton = true;
                        const sig = buttonShapeSig(button);

                        /* 첫 조각 때 누른 전송 버튼과 생김새가 같을 때만 누른다(중지 버튼 오인 방지). */
                        if (!isButtonDisabled(button) && (!sendSig || sig === sendSig)) {
                            button.click();
                            sendSig = sig;
                            break;
                        }
                    } else if (!sawButton && Date.now() - filledAt >= 1500) {
                        submitByKeyboard(input);
                        break;
                    }
                }

                if (Date.now() > pressUntil) throw leftInInput(i);
                await waitMs(400);
            }

            /* 입력창이 비워졌으면 전송된 것이다. */
            if (!(await waitForInputCleared(SPLIT_SEND_CONFIRM_MS))) throw leftInInput(i);

            if (i === total - 1) break;

            alive(i + 1);
            if (typeof onStep === 'function') onStep(i, 'wait');

            try {
                await waitForReplyDone({
                    knownIds,
                    baselineKey,
                    apiOk,
                    alive: () => alive(i + 1)
                });
            } catch (error) {
                if (error && Number.isFinite(error.nextIndex)) throw error;

                throw splitStop(
                    '상대 답장이 끝났는지 확인하지 못했어요.\n답장이 끝난 뒤 아래 버튼으로 이어 보내 주세요.',
                    i + 1
                );
            }

            await waitMs(500);
        }
    }

    /* =========================
     * UI 스타일
     * ========================= */
    const CSS = `
        #${PANEL_ID}, #${FAB_ID}, #${PANEL_ID} * {
            box-sizing: border-box;
            font-family: Pretendard, "Noto Sans KR", system-ui, sans-serif;
        }

        #${PANEL_ID} {
            position: fixed;
            z-index: 2147483646;
            width: 326px;
            max-width: calc(100vw - 24px);
            max-height: calc(100dvh - 24px);
            display: flex;
            flex-direction: column;
            overflow: hidden;
            color: #eceef6;
            background: #1d1f27;
            border: 1px solid #363b4d;
            border-radius: 15px;
            box-shadow: 0 12px 40px rgba(0,0,0,.45);
            font-size: 13px;
            /* 패널 안 변화가 크랙 페이지 전체 재계산으로 번지지 않게 가둔다. */
            contain: layout style paint;
        }

        #se-head {
            display: flex;
            align-items: center;
            gap: 8px;
            min-height: 45px;
            padding: 9px 11px;
            cursor: grab;
            touch-action: none;
            user-select: none;
            background: linear-gradient(135deg,#2a2d3a,#23262f);
            border-bottom: 1px solid #363b4d;
        }

        #se-title {
            flex: 1;
            font-size: 12px;
            font-weight: 850;
        }

        #se-head button {
            border: 0;
            padding: 3px 5px;
            background: transparent;
            color: #fff;
            font-size: 16px;
            cursor: pointer;
        }

        #se-body,
        #se-settings {
            display: flex;
            flex-direction: column;
            gap: 8px;
            min-height: 0;
            padding: 10px;
            overflow-y: auto;
            -webkit-overflow-scrolling: touch;
        }

        /* 설정 칸이 많아도 서로 찌그러지지 않고 스크롤되게 한다. */
        #se-body > *,
        #se-settings > * {
            flex-shrink: 0;
        }

        #se-settings {
            display: none;
        }

        #se-settings.show {
            display: flex;
        }

        #se-body.hide {
            display: none;
        }

        .se-label {
            margin: 0 2px -4px;
            color: #a9aec1;
            font-size: 11px;
            font-weight: 750;
        }

        #${PANEL_ID} textarea,
        #${PANEL_ID} input,
        #${PANEL_ID} select {
            width: 100%;
            min-width: 0;
            border: 1px solid #363b4d;
            border-radius: 9px;
            padding: 8px;
            background: #14161c;
            color: #eceef6;
            font-size: 12px;
        }

        #${PANEL_ID} textarea {
            min-height: 50px;
            resize: vertical;
            line-height: 1.5;
        }

        #se-dialogue {
            border-left: 3px solid #5fd0c3 !important;
        }

        #se-action {
            border-left: 3px solid #c8a6ff !important;
        }

        /* 대사 · 행동 칸은 넉넉하게. 글이 길어지면 스크립트가 높이를 더 늘린다.
         * (모바일 공통 textarea 상한 105px를 이 두 칸에서는 풀어 준다.) */
        #${PANEL_ID} textarea#se-dialogue {
            min-height: 58px;
            max-height: 30vh !important;
        }

        #${PANEL_ID} textarea#se-action {
            min-height: 100px;
            max-height: 40vh !important;
        }

        .se-tabs {
            display: flex;
            gap: 4px;
            padding: 3px;
            border-radius: 9px;
            background: #14161c;
        }

        .se-tabs button {
            flex: 1;
            border: 0;
            border-radius: 7px;
            padding: 7px 2px;
            background: transparent;
            color: #9da2b6;
            font-size: 11px;
            font-weight: 750;
            cursor: pointer;
        }

        .se-tabs button.active {
            background: #41475c;
            color: #fff;
        }

        /* ⚡ 자주 쓰는 말 버튼 */
        #se-quick {
            display: flex;
            flex-wrap: nowrap;
            gap: 4px;
            margin-top: -2px;
            /* 한 줄로만. 아주 좁은 화면에서는 옆으로 밀어서 본다. */
            overflow-x: auto;
            scrollbar-width: none;
        }

        #se-quick::-webkit-scrollbar {
            display: none;
        }

        #se-quick button {
            flex: 0 0 auto;
            white-space: nowrap;
            min-height: 32px;
            padding: 5px 9px;
            border: 1px solid #464c61;
            border-radius: 999px;
            background: #252833;
            color: #e6e8f0;
            font-size: 11.5px;
            font-weight: 750;
            cursor: pointer;
        }

        #se-quick button:active {
            background: #41475c;
        }

        /* 🧹 싹 지우기: 오른쪽 끝에, 다른 버튼과 구분되게 */
        #se-quick #se-clear-inputs {
            margin-left: auto;
            border-color: #5b3946;
            background: #2a1d24;
            color: #ffb3c1;
        }

        #se-quick #se-clear-inputs.undo {
            border-color: #3b5b4c;
            background: #1d2a24;
            color: #b3ffd6;
        }

        /* 전지적 시점일 때만 보이는 "상대 대사 · 조연 대사" 켜고 끄기 버튼 */
        #se-omni-row {
            display: none;
            gap: 6px;
            margin-top: -3px;
        }

        #se-omni-row.show {
            display: flex;
        }

        #se-omni-row button {
            flex: 1;
            min-width: 0;
            min-height: 36px;
            padding: 6px 4px;
            border: 1px dashed #5a6180;
            border-radius: 9px;
            background: transparent;
            color: #9da2b6;
            font-size: 11.5px;
            font-weight: 750;
            cursor: pointer;
        }

        #se-omni-row button.on {
            border-style: solid;
            border-color: #c8a6ff;
            background: rgba(200,166,255,.14);
            color: #efe6ff;
        }

        #se-go,
        #se-insert,
        #se-save {
            width: 100%;
            min-height: 42px;
            border: 0;
            border-radius: 10px;
            font-size: 13px;
            font-weight: 850;
            cursor: pointer;
        }

        #se-go {
            color: #fff;
            background: linear-gradient(135deg,#6c7bff,#8a5cff);
        }

        #se-insert {
            display: none;
            color: #07241c;
            background: linear-gradient(135deg,#3ecf8e,#2fb3c0);
        }

        #se-save {
            color: #fff;
            background: #6c7bff;
        }

        #se-go:disabled,
        .se-primary-btn:disabled,
        #se-fetch:disabled {
            opacity: .6;
            cursor: default;
        }

        #se-status,
        #se-fetch-status,
        #se-persona-status,
        #se-npc-status,
        #se-ctx-status,
        #se-mem-meta,
        #se-mem-status,
        #se-sync-status {
            min-height: 15px;
            color: #9da2b6;
            white-space: pre-wrap;
            font-size: 11px;
            line-height: 1.45;
        }

        .err {
            color: #ff9292 !important;
        }

        #se-output {
            display: none;
            min-height: 44px;
            max-height: 38vh;
            overflow-y: auto;
            padding: 10px;
            white-space: pre-wrap;
            word-break: break-word;
            line-height: 1.65;
            border: 1px solid #363b4d;
            border-radius: 9px;
            background: #14161c;
        }

        #se-output.show,
        #se-insert.show,
        #se-result-buttons.show {
            display: block;
        }

        #se-result-buttons {
            display: none;
        }

        /* 버튼 3개(복사 · 수정 · 다시 뽑기)를 같은 너비로 한 줄에 */
        #se-result-buttons.show {
            display: flex;
        }

        /* ✏️ 결과 직접 수정 칸 */
        #${PANEL_ID} textarea#se-output-edit {
            display: none;
            min-height: 120px !important;
            max-height: 38vh !important;
            padding: 10px;
            line-height: 1.65;
            border-color: #c8a6ff;
        }

        #${PANEL_ID} textarea#se-output-edit.show {
            display: block;
        }

        /* 🔄 다시 뽑기 피드백 칸 */
        #se-reroll-box {
            display: none;
            flex-direction: column;
            gap: 7px;
            padding: 8px;
            border: 1px dashed #5a6180;
            border-radius: 10px;
            background: rgba(108,123,255,.06);
        }

        #se-reroll-box.show {
            display: flex;
        }

        #${PANEL_ID} textarea#se-reroll-feedback {
            min-height: 58px;
        }

        .se-btn-row {
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
        }

        .se-btn-row button,
        .se-btn-row label.se-file-btn,
        .se-secondary {
            flex: 1;
            min-height: 38px;
            border: 1px solid #464c61;
            border-radius: 9px;
            padding: 7px;
            background: #252833;
            color: #e6e8f0;
            font-size: 11px;
            font-weight: 750;
            cursor: pointer;
        }

        .se-btn-row label.se-file-btn {
            display: flex;
            align-items: center;
            justify-content: center;
            text-align: center;
            user-select: none;
        }

        #${PANEL_ID} #se-import-input {
            position: absolute;
            width: 1px;
            height: 1px;
            padding: 0;
            border: 0;
            opacity: 0;
            pointer-events: none;
        }

        #se-cost-top {
            padding: 8px;
            white-space: pre-wrap;
            border: 1px solid rgba(244,114,182,.35);
            border-radius: 11px;
            background: rgba(244,114,182,.08);
            color: #f5f7ff;
            font-size: 10.5px;
            line-height: 1.45;
        }

        #se-persona-featured {
            display: flex;
            flex-direction: column;
            gap: 7px;
            padding: 9px;
            border: 1px solid rgba(138,92,255,.55);
            border-radius: 12px;
            background: rgba(108,123,255,.08);
        }

        #se-persona-featured-head,
        .se-hint-head {
            display: flex;
            align-items: center;
            gap: 6px;
        }

        #se-persona-featured-title,
        .se-hint-title {
            flex: 1 1 auto;
            min-width: 0;
            color: #fff;
            font-size: 13px;
            font-weight: 850;
        }

        /* 🧹 키워드 지우기: 제목 오른쪽에 작게 */
        .se-hint-clear {
            flex: 0 0 auto;
            min-height: 32px;
            padding: 5px 10px;
            border: 1px solid #5b3946;
            border-radius: 999px;
            background: #2a1d24;
            color: #ffb3c1;
            font-size: 11.5px;
            font-weight: 750;
            white-space: nowrap;
            cursor: pointer;
        }

        .se-hint-clear.undo {
            border-color: #3b5b4c;
            background: #1d2a24;
            color: #b3ffd6;
        }

        #se-persona-result {
            border: 1px solid rgba(148,163,184,.22);
            border-radius: 10px;
            background: rgba(0,0,0,.10);
            overflow: hidden;
        }

        #se-persona-result > summary {
            display: flex;
            align-items: center;
            justify-content: space-between;
            list-style: none;
            padding: 8px 9px;
            cursor: pointer;
            color: #f4f5fa;
            font-size: 11px;
            font-weight: 800;
        }

        #se-persona-result > summary::-webkit-details-marker {
            display: none;
        }

        #se-persona-result > summary::after {
            content: "보기";
            color: #aeb3c5;
            font-size: 10px;
        }

        #se-persona-result[open] > summary::after {
            content: "접기";
        }

        #se-persona-result-body {
            padding: 0 7px 7px;
        }

        #se-persona-text-0 {
            min-height: 120px !important;
            height: 150px !important;
            max-height: 180px !important;
            overflow-y: auto !important;
            resize: vertical;
            line-height: 1.55;
        }

        #se-persona-hint,
        #se-npc-hint {
            min-height: 64px !important;
        }

        /* 문체 칸: 기본으로 넉넉하게. 글이 길어지면 스크립트가 높이를 늘린다. */
        #${PANEL_ID} textarea.se-style-box {
            min-height: 170px !important;
            max-height: 60vh !important;
            overflow-y: auto !important;
            resize: vertical;
            line-height: 1.55;
        }

        .se-primary-btn {
            flex: none;
            width: 100%;
            min-height: 42px;
            border-color: rgba(138,92,255,.75);
            background: linear-gradient(135deg,#6c7bff,#8a5cff);
            color: #fff;
            font-size: 12px;
        }

        details.se-section {
            border: 1px solid rgba(148,163,184,.22);
            border-radius: 11px;
            background: rgba(255,255,255,.025);
            overflow: hidden;
        }

        details.se-section > summary {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            list-style: none;
            padding: 9px;
            cursor: pointer;
            color: #f4f5fa;
            font-size: 12px;
            font-weight: 800;
        }

        details.se-section > summary::-webkit-details-marker {
            display: none;
        }

        details.se-section > summary::after {
            content: "열기";
            flex: 0 0 auto;
            padding: 2px 7px;
            border: 1px solid #454b60;
            border-radius: 999px;
            color: #aeb3c5;
            font-size: 10px;
        }

        details.se-section[open] > summary::after {
            content: "닫기";
        }

        .se-count {
            color: #9da2b6;
            font-size: 10.5px;
            font-weight: 700;
        }

        .se-section-body {
            display: flex;
            flex-direction: column;
            gap: 7px;
            padding: 8px;
            border-top: 1px solid rgba(148,163,184,.17);
        }

        .se-slot-list {
            display: flex;
            flex-direction: column;
            gap: 7px;
        }

        .se-slot-list:empty {
            display: none;
        }

        .se-slot {
            display: flex;
            flex-direction: column;
            gap: 5px;
            padding: 7px;
            border: 1px solid #363b4d;
            border-radius: 9px;
            background: #181a21;
        }

        /* 꺼 둔 칸은 흐리게: 적용 안 되는 칸이 한눈에 보이게 */
        .se-slot.off .se-slot-name,
        .se-slot.off .se-slot-text {
            opacity: .5;
        }

        .se-slot-head,
        .se-inline {
            display: flex;
            align-items: center;
            gap: 6px;
            flex-wrap: wrap;
        }

        #${PANEL_ID} input[type="checkbox"] {
            width: 18px;
            height: 18px;
            flex: 0 0 auto;
            padding: 0;
            accent-color: #6c7bff;
        }

        .se-slot-name {
            flex: 1 1 130px;
        }

        .se-slot-head .se-slot-name {
            flex: 1 1 0;
        }

        .se-slot-del {
            flex: 0 0 auto;
            width: 38px;
            min-height: 34px;
            padding: 0;
            border: 1px solid #5b3946;
            border-radius: 8px;
            background: #2a1d24;
            color: #ffb3c1;
            font-size: 13px;
            cursor: pointer;
        }

        .se-add-btn {
            width: 100%;
            min-height: 38px;
            border: 1px dashed #5a6180;
            border-radius: 9px;
            background: transparent;
            color: #cfd3ff;
            font-size: 12px;
            font-weight: 800;
            cursor: pointer;
        }

        .se-add-btn:disabled {
            opacity: .45;
            cursor: default;
        }

        .se-inline-number {
            width: 72px !important;
            flex: 0 0 auto;
            text-align: center;
        }

        #se-cost-detail {
            max-height: 150px;
            overflow-y: auto;
            white-space: pre-wrap;
            color: #aeb3c5;
            font-size: 10.5px;
            line-height: 1.45;
        }

        #se-sync-box {
            min-height: 60px !important;
            max-height: 120px !important;
        }

        /* 🧠 장기기억 · 👤 NPC 버튼을 한 줄에 */
        #se-chip-row {
            display: flex;
            gap: 6px;
        }

        #se-npc-chip {
            flex: 0 0 auto;
            min-height: 30px;
            padding: 6px 10px;
            border: 1px solid rgba(255,196,107,.4);
            border-radius: 9px;
            background: rgba(255,196,107,.09);
            color: #ffe6bf;
            font-size: 11px;
            font-weight: 700;
            white-space: nowrap;
            cursor: pointer;
        }

        #se-mem-chip {
            flex: 1 1 0;
            min-width: 0;
            min-height: 30px;
            padding: 6px 9px;
            border: 1px solid rgba(95,208,195,.35);
            border-radius: 9px;
            background: rgba(95,208,195,.08);
            color: #dff7f3;
            font-size: 11px;
            font-weight: 700;
            text-align: left;
            cursor: pointer;
        }

        #se-mem-chip.busy {
            border-color: rgba(200,166,255,.55);
            background: rgba(200,166,255,.10);
            color: #efe6ff;
        }

        #se-mem-chip.err {
            border-color: rgba(255,146,146,.5);
            background: rgba(255,146,146,.08);
        }

        #se-mem-chip.off {
            opacity: .55;
            border-style: dashed;
        }

        .se-check-row {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 2px 7px;
            margin: -2px 2px 0;
            color: #dfe2ee;
            font-size: 11.5px;
            font-weight: 750;
            cursor: pointer;
            user-select: none;
        }

        .se-check-sub {
            flex-basis: 100%;
            padding-left: 25px;
            color: #8d92a6;
            font-size: 10.5px;
            font-weight: 500;
            line-height: 1.4;
        }

        #se-mem-view {
            display: flex;
            flex-direction: column;
            gap: 6px;
        }

        .se-mem-group {
            padding: 7px 8px;
            border: 1px solid #363b4d;
            border-radius: 9px;
            background: #181a21;
            font-size: 11.5px;
            line-height: 1.5;
        }

        .se-mem-group-title {
            margin-bottom: 3px;
            color: #fff;
            font-weight: 800;
        }

        .se-mem-item {
            padding: 2px 0;
            color: #d6d9e6;
            word-break: break-word;
        }

        .se-mem-sub {
            color: #9da2b6;
        }

        .se-mem-empty {
            color: #7d8296;
            font-size: 11px;
        }

        .se-mem-todo {
            display: flex;
            align-items: flex-start;
            gap: 6px;
            padding: 3px 0;
            color: #d6d9e6;
            word-break: break-word;
        }

        .se-mem-todo.done span {
            color: #7d8296;
            text-decoration: line-through;
        }

        .se-mem-more {
            margin-top: 4px;
            border: 0;
            padding: 2px 0;
            background: transparent;
            color: #8fb4ff;
            font-size: 11px;
            cursor: pointer;
        }

        #se-mem-text {
            min-height: 220px !important;
            max-height: 50vh !important;
            font-size: 11.5px !important;
        }

        #${FAB_ID} {
            position: fixed;
            z-index: 2147483647;
            display: flex !important;
            align-items: center;
            justify-content: center;
            width: 58px;
            height: 58px;
            border: 3px solid #fff;
            border-radius: 50%;
            background: #ff3a98;
            color: #fff;
            box-shadow: 0 6px 20px rgba(0,0,0,.45);
            font-size: 23px;
            cursor: pointer;
            touch-action: none;
            user-select: none;
            /* 자기 레이어를 따로 가져서, 채팅을 스크롤할 때 그림자를 다시 그리지 않게 한다. */
            will-change: transform;
            contain: layout style paint;
        }

        @media (pointer: coarse), (max-width: 700px) {
            #${PANEL_ID} {
                width: min(326px, calc(100vw - 24px));
                max-height: calc(100dvh - 24px);
                border-radius: 10px;
                box-shadow: none;
            }

            #${FAB_ID} {
                display: flex !important;
                visibility: visible !important;
                opacity: 1 !important;
                pointer-events: auto !important;
            }

            #se-body,
            #se-settings {
                padding: 8px;
                gap: 6px;
            }

            #${PANEL_ID} textarea {
                min-height: 44px;
                max-height: 105px;
            }

            #se-persona-text-0 {
                min-height: 110px !important;
                height: 140px !important;
                max-height: 165px !important;
                overflow-y: auto !important;
            }

            /* 모바일 공통 textarea 상한(105px)을 문체 칸에서는 풀어 준다. */
            #${PANEL_ID} textarea.se-style-box {
                min-height: 160px !important;
                max-height: 60vh !important;
            }

            #se-settings {
                overscroll-behavior: contain;
                touch-action: pan-y;
                padding-bottom: 18px;
            }
        }
    `;

    function injectStyle() {
        if (document.getElementById('se-full-style')) return;

        const style = document.createElement('style');
        style.id = 'se-full-style';
        style.textContent = CSS;
        document.head.appendChild(style);
    }

    /* =========================
     * UI 생성
     * ========================= */
    function buildUI() {
        const panel = document.createElement('div');
        panel.id = PANEL_ID;
        panel.innerHTML = `
            <div id="se-head">
                <span id="se-title">✨ 문장 부풀리기 · v6.28.0</span>
                <button id="se-gear" type="button" title="설정">⚙️</button>
                <button id="se-close" type="button" title="닫기">✕</button>
            </div>

            <div id="se-body">
                <div id="se-cost-top">아직 계산된 사용량이 없어요.</div>
                <div id="se-chip-row">
                    <button id="se-mem-chip" type="button">🧠 장기기억 불러오는 중…</button>
                    <button id="se-npc-chip" type="button" title="지금 상황에 맞는 NPC를 추가해요">👤 NPC ➕</button>
                </div>
                <label class="se-check-row" for="se-mem-use">
                    <input type="checkbox" id="se-mem-use">
                    <span>🧠 장기기억 적용</span>
                    <span class="se-check-sub">끄면 늘리기·페르소나 추천에 장기기억을 안 넣고, 자동 정리도 쉬어요</span>
                </label>

                <div class="se-label">💬 대사</div>
                <textarea id="se-dialogue" placeholder="예: 괜찮아, 내가 도와줄게"></textarea>

                <div class="se-label">🎬 행동</div>
                <textarea id="se-action" placeholder="예: 시선을 피하며 작게 웃는다"></textarea>

                <div id="se-quick" title="누르면 쓰던 칸에 바로 들어가요">
                    <button type="button" data-text="며칠후, ">며칠후,</button>
                    <button type="button" data-text="스킵, ">스킵,</button>
                    <button type="button" data-text="모든 행위가 끝난후, ">모든 행위가 끝난후,</button>
                    <button type="button" id="se-clear-inputs" title="대사·행동 칸을 한 번에 비워요" aria-label="대사·행동 칸 싹 지우기">🧹</button>
                </div>

                <div class="se-tabs" id="se-pov">
                    <button type="button" data-value="first">1인칭</button>
                    <button type="button" data-value="third">3인칭</button>
                    <button type="button" data-value="omni">전지적</button>
                </div>

                <div id="se-omni-row">
                    <button id="se-omni-talk" type="button">🗣️ 상대 대사 · 꺼짐</button>
                    <button id="se-omni-npc" type="button">👥 조연 대사 · 꺼짐</button>
                </div>

                <div class="se-tabs" id="se-length">
                    <button type="button" data-value="three">세줄</button>
                    <button type="button" data-value="short">짧게</button>
                    <button type="button" data-value="medium">중간</button>
                    <button type="button" data-value="long">길게</button>
                </div>

                <button id="se-go" type="button">✨ 문학적으로 늘리기</button>
                <div id="se-status"></div>
                <div id="se-output"></div>
                <textarea id="se-output-edit" placeholder="결과를 직접 고쳐 보세요"></textarea>
                <button id="se-insert" type="button">💬 채팅창에 바로 넣기</button>

                <div class="se-btn-row" id="se-result-buttons">
                    <button id="se-copy" type="button">📋 복사</button>
                    <button id="se-edit" type="button">✏️ 수정</button>
                    <button id="se-retry" type="button">🔄 다시 뽑기</button>
                </div>

                <div id="se-reroll-box">
                    <div class="se-label">🔄 왜 다시 뽑나요? 적어 주면 그 점을 고쳐서 다시 써요. (비워 두면 그냥 다시 뽑아요)</div>
                    <textarea
                        id="se-reroll-feedback"
                        placeholder="예: 너무 길어요 / 말투가 딱딱해요 / 더 담담하게 / 상대 행동은 쓰지 마"
                    ></textarea>
                    <div class="se-btn-row">
                        <button id="se-reroll-go" type="button">🔄 이대로 다시 뽑기</button>
                        <button id="se-reroll-cancel" type="button">취소</button>
                    </div>
                </div>
            </div>

            <div id="se-settings">
                <div id="se-persona-featured">
                    <div id="se-persona-featured-head">
                        <div id="se-persona-featured-title">🎭 추천 페르소나 · 맨 위 고정</div>
                        <button
                            id="se-persona-clear"
                            class="se-hint-clear"
                            type="button"
                            title="추천 키워드 칸을 한 번에 비워요"
                        >🧹 키워드 지우기</button>
                    </div>

                    <textarea
                        id="se-persona-hint"
                        placeholder="추천 키워드 예: 여자 검사, 무뚝뚝, 책임감 강함"
                    ></textarea>

                    <button
                        id="se-persona-suggest"
                        class="se-secondary se-primary-btn"
                        type="button"
                    >✨ 현재 설정으로 페르소나 추천</button>

                    <div id="se-persona-status"></div>

                    <details id="se-persona-result">
                        <summary>추천 결과 / 직접 편집</summary>
                        <div id="se-persona-result-body">
                            <div class="se-slot">
                                <div class="se-slot-head">
                                    <input type="checkbox" id="se-persona-on-0">
                                    <input
                                        class="se-slot-name"
                                        id="se-persona-name-0"
                                        type="text"
                                        placeholder="추천 페르소나 이름"
                                    >
                                </div>
                                <textarea
                                    id="se-persona-text-0"
                                    placeholder="추천 결과가 여기에 표시돼요. 내부에서 스크롤하거나 직접 수정할 수 있습니다."
                                ></textarea>
                            </div>
                        </div>
                    </details>
                </div>

                <details class="se-section" open>
                    <summary>💬 최근 대화 맥락 · 항상 참고</summary>
                    <div class="se-section-body">
                        <div class="se-inline">
                            <input id="se-ctx-on" type="checkbox" checked disabled>
                            <span>최신부터 거꾸로</span>
                            <input
                                id="se-ctx-n"
                                class="se-inline-number"
                                type="number"
                                min="1"
                                max="100"
                                value="6"
                            >
                            <span>턴</span>
                        </div>

                        <div class="se-label">유저 메시지 1개 = 1턴으로 세서, 최신 턴부터 거꾸로 딱 그 수만큼 불러와요. 첫 턴 바로 앞 캐릭터 메시지도 같이 넣어요. 크랙 서버에서 못 불러오면 화면에서 읽어요.</div>

                        <div class="se-btn-row">
                            <button id="se-ctx-preview" type="button">🔍 실제로 읽힌 맥락 보기</button>
                            <button id="se-ctx-clear" type="button">🧹 이 채팅방 캐시 지우기</button>
                        </div>

                        <div id="se-ctx-status"></div>
                    </div>
                </details>

                <details class="se-section" id="se-split-section">
                    <summary>✂️ 긴 글 나눠 보내기</summary>
                    <div class="se-section-body">
                        <div class="se-inline">
                            <input id="se-split-on" type="checkbox">
                            <span>한 번에</span>
                            <input
                                id="se-split-max"
                                class="se-inline-number"
                                type="number"
                                min="200"
                                max="20000"
                                value="2000"
                            >
                            <span>자 넘으면 나눠 보내기</span>
                        </div>

                        <div class="se-label">부풀린 글이 이 글자 수를 넘으면 문단 단위로 고르게 나눠요. 버튼을 누르면 첫 조각을 보내고, 상대 답장이 끝난 뒤 다음 조각을 알아서 보내요. 조각마다 상대 답장이 한 번씩 와요.</div>
                    </div>
                </details>

                <details class="se-section" id="se-mem-section">
                    <summary>🧠 장기기억 · 관계 · 할 일 (이 채팅방)</summary>
                    <div class="se-section-body">
                        <label class="se-check-row" for="se-mem-use-2">
                            <input type="checkbox" id="se-mem-use-2">
                            <span>장기기억 적용 (늘리기·추천에 넣기)</span>
                            <span class="se-check-sub">끄면 자동 정리도 쉬어요. 🧠 지금 정리 / 📚 다시 만들기는 눌렀을 때만 돌아가요.</span>
                        </label>

                        <div class="se-inline">
                            <input id="se-mem-auto" type="checkbox">
                            <span>자동 정리 · 새 대화</span>
                            <input
                                id="se-mem-every"
                                class="se-inline-number"
                                type="number"
                                min="1"
                                max="50"
                                value="5"
                            >
                            <span>턴마다</span>
                        </div>

                        <div class="se-label">✨늘리기를 쓴 뒤 새 대화가 위 턴 수만큼 쌓였으면 관계 변화·내 상태·할 일·있었던 일을 알아서 정리해요. 그때만 Gemini를 한 번 더 불러요.</div>

                        <div id="se-mem-meta"></div>

                        <div class="se-btn-row">
                            <button id="se-mem-now" type="button">🧠 지금 정리</button>
                            <button id="se-mem-edit-btn" type="button">✏️ 직접 편집</button>
                        </div>

                        <div id="se-mem-view"></div>

                        <div id="se-mem-editor" style="display:none">
                            <textarea id="se-mem-text"></textarea>
                            <div class="se-btn-row" style="margin-top:6px">
                                <button id="se-mem-edit-save" type="button">💾 편집 저장</button>
                                <button id="se-mem-edit-cancel" type="button">취소</button>
                            </div>
                        </div>

                        <div class="se-inline">
                            <span>처음부터 다시 만들기</span>
                            <input
                                id="se-mem-rebuild-turns"
                                class="se-inline-number"
                                type="number"
                                min="0"
                                value="0"
                            >
                            <span>턴 (0 = 전체)</span>
                        </div>

                        <div class="se-btn-row">
                            <button id="se-mem-rebuild" type="button">📚 다시 만들기</button>
                            <button id="se-mem-clear" type="button">🗑️ 이 방 기억 지우기</button>
                        </div>

                        <div id="se-mem-status"></div>
                    </div>
                </details>

                <details class="se-section" id="se-npc-section">
                    <summary><span>👤 NPC 프로필 (이 채팅방) <span class="se-count" id="se-npc-count"></span></span></summary>
                    <div class="se-section-body">
                        <div class="se-label">원하는 NPC 정보를 아는 만큼만 적으면, 최근 대화를 읽고 지금 상황에 맞게 나머지를 채워서 추가해요.</div>

                        <div class="se-hint-head">
                            <div class="se-hint-title">만들고 싶은 NPC</div>
                            <button
                                id="se-npc-clear"
                                class="se-hint-clear"
                                type="button"
                                title="NPC 정보 칸을 한 번에 비워요"
                            >🧹 지우기</button>
                        </div>

                        <textarea
                            id="se-npc-hint"
                            placeholder="예: 여자 형사, 유저의 옛 친구, 능글맞음 (비워 두면 상황에 맞게 알아서 만들어요)"
                        ></textarea>

                        <button
                            id="se-npc-make"
                            class="se-secondary se-primary-btn"
                            type="button"
                        >✨ 지금 상황에 맞는 NPC 추가</button>

                        <div id="se-npc-status"></div>

                        <div class="se-label">체크한 NPC만 늘리기에 들어가요. ➖로 빼고, 내용은 직접 고쳐도 돼요. NPC가 말까지 하게 하려면 전지적 + 👥 조연 대사를 켜세요.</div>
                        <div class="se-slot-list" id="se-npc-list"></div>
                        <button type="button" class="se-add-btn" id="se-npc-add">➕ NPC 칸 추가</button>
                    </div>
                </details>

                <details class="se-section" id="se-persona-section">
                    <summary><span>🎭 추가 페르소나 <span class="se-count" id="se-persona-count"></span></span></summary>
                    <div class="se-section-body">
                        <div class="se-label">체크한 칸만 늘리기에 들어가요. ➖로 빼고 ➕로 더해요. 쓰는 대로 저장돼요.</div>
                        <div class="se-slot-list" id="se-persona-list"></div>
                        <button type="button" class="se-add-btn" id="se-persona-add">➕ 페르소나 칸 추가</button>
                    </div>
                </details>

                <details class="se-section" id="se-world-section">
                    <summary><span>🌍 세계관 <span class="se-count" id="se-world-count"></span></span></summary>
                    <div class="se-section-body">
                        <div class="se-label">체크한 칸만 늘리기·페르소나 추천에 들어가요. 작품마다 칸을 따로 만들어 두고 체크로 골라 쓰면 편해요. ➖로 빼고 ➕로 더해요. 쓰는 대로 저장돼요.</div>
                        <div class="se-slot-list" id="se-world-list"></div>
                        <button type="button" class="se-add-btn" id="se-world-add">➕ 세계관 칸 추가</button>
                    </div>
                </details>

                <details class="se-section" id="se-style-section">
                    <summary><span>✍️ 문체 규칙 <span class="se-count" id="se-style-count"></span></span></summary>
                    <div class="se-section-body">
                        <div class="se-label">체크한 칸만 적용돼요. ➖로 빼고 ➕로 더해요. 쓰는 대로 저장돼요.</div>
                        <div class="se-slot-list" id="se-style-list"></div>
                        <button type="button" class="se-add-btn" id="se-style-add">➕ 문체 칸 추가</button>
                    </div>
                </details>

                <details class="se-section">
                    <summary>🤖 API / 모델 / 기본 설정</summary>
                    <div class="se-section-body">
                        <div class="se-label">캐릭터 이름 (3인칭·전지적용)</div>
                        <input id="se-name" type="text" placeholder="예: 서지훈">

                        <div class="se-label">🆓 무료 키 · 먼저 사용 (결제를 연결하지 않은 프로젝트의 키)</div>
                        <input id="se-key-free" type="password" placeholder="AIza... (비워두면 아래 키만 사용)">

                        <div class="se-label">💳 유료 키 · 무료 한도를 다 쓰면 자동 전환 (비워두면 무료만 사용)</div>
                        <input id="se-key" type="password" placeholder="AIza...">

                        <button id="se-key-swap" class="se-secondary" type="button">⇅ 두 칸 서로 바꾸기</button>

                        <div class="se-label" id="se-free-info">무료 한도는 프로젝트·모델마다 따로 있고, 매일 미국 태평양 시간 자정에 다시 채워져요. 결제를 연결한 프로젝트의 키를 무료 칸에 넣으면 ₩0으로 표시돼도 실제로는 요금이 나가요.</div>

                        <div class="se-label">모델 드롭다운</div>
                        <select id="se-model"></select>

                        <button id="se-fetch" class="se-secondary" type="button">
                            🔄 사용 가능한 모델 불러오기
                        </button>

                        <div id="se-fetch-status"></div>
                    </div>
                </details>

                <details class="se-section">
                    <summary>💸 API 비용 추정 / 사용내역</summary>
                    <div class="se-section-body">
                        <div class="se-inline">
                            <input id="se-cost-on" type="checkbox">
                            <span>상단 표시 · 환율</span>
                            <input
                                id="se-cost-rate"
                                class="se-inline-number"
                                type="number"
                                min="1"
                                value="1400"
                            >
                            <span>원/USD</span>
                        </div>

                        <button id="se-cost-reset" class="se-secondary" type="button">
                            🧹 비용 누적 초기화
                        </button>

                        <div id="se-cost-detail"></div>
                    </div>
                </details>

                <details class="se-section" id="se-sync-section">
                    <summary>🔄 설정 동기화 (다른 기기로 옮기기)</summary>
                    <div class="se-section-body">
                        <div class="se-label">같이 옮길 것</div>
                        <label class="se-check-row" for="se-sync-keys">
                            <input type="checkbox" id="se-sync-keys">
                            <span>🔑 API 키</span>
                        </label>
                        <label class="se-check-row" for="se-sync-mem">
                            <input type="checkbox" id="se-sync-mem">
                            <span>🧠 장기기억 · 👤 NPC (모든 채팅방)</span>
                            <span class="se-check-sub">코드가 가장 길어지는 부분이에요. 필요할 때만 켜세요.</span>
                        </label>
                        <label class="se-check-row" for="se-sync-cost">
                            <input type="checkbox" id="se-sync-cost">
                            <span>💸 비용 기록</span>
                        </label>

                        <div class="se-btn-row">
                            <button id="se-export" type="button">📤 코드 복사</button>
                            <button id="se-export-file" type="button">💾 파일로 저장</button>
                        </div>

                        <textarea
                            id="se-sync-box"
                            placeholder="다른 기기에서 복사한 코드를 여기에 붙여넣고 📥 가져오기 (칸이 비어 있으면 클립보드에서 바로 읽어요)"
                        ></textarea>

                        <div class="se-btn-row">
                            <button id="se-import" type="button">📥 가져오기</button>
                            <label class="se-file-btn" for="se-import-input">📂 파일 불러오기</label>
                        </div>
                        <input
                            id="se-import-input"
                            type="file"
                            accept=".txt,.json,text/plain,application/json"
                        >

                        <div id="se-sync-status"></div>
                    </div>
                </details>

                <button id="se-save" type="button">저장하고 닫기</button>
            </div>
        `;

        const fab = document.createElement('button');
        fab.id = FAB_ID;
        fab.type = 'button';
        fab.textContent = '✨';
        fab.title = '문장 부풀리기 열기/닫기';

        document.body.appendChild(panel);
        document.body.appendChild(fab);

        wireUI(panel, fab);
    }

    /* =========================
     * 위치 / 드래그
     * ========================= */
    function clampElementToViewport(element, saveKey, isPanel) {
        if (!element || getComputedStyle(element).display === 'none') return;

        const viewport = getViewport();
        const rect = element.getBoundingClientRect();
        const width = rect.width || element.offsetWidth || (isPanel ? 326 : 58);
        const height = rect.height || element.offsetHeight || (isPanel ? 500 : 58);

        let left = parseFloat(element.style.left);
        let top = parseFloat(element.style.top);

        if (!Number.isFinite(left)) left = rect.left;
        if (!Number.isFinite(top)) top = rect.top;

        const lost =
            rect.right < viewport.left ||
            rect.left > viewport.left + viewport.width ||
            rect.bottom < viewport.top ||
            rect.top > viewport.top + viewport.height;

        if (lost || !Number.isFinite(left) || !Number.isFinite(top)) {
            left = isPanel
                ? viewport.left + EDGE
                : viewport.left + viewport.width - width - EDGE;

            top = isPanel
                ? viewport.top + EDGE
                : viewport.top + viewport.height - height - 100;
        }

        left = Math.round(clamp(
            left,
            viewport.left + EDGE,
            Math.max(
                viewport.left + EDGE,
                viewport.left + viewport.width - width - EDGE
            )
        ));

        top = Math.round(clamp(
            top,
            viewport.top + EDGE,
            Math.max(
                viewport.top + EDGE,
                viewport.top + viewport.height -
                    Math.min(height, isPanel ? 90 : height) -
                    EDGE
            )
        ));

        const style = element.style;
        const leftPx = left + 'px';
        const topPx = top + 'px';

        /* 위치가 그대로면 스타일을 다시 쓰지 않는다(불필요한 화면 재계산 방지). */
        const alreadyPlaced =
            style.getPropertyValue('position') === 'fixed' &&
            style.getPropertyValue('left') === leftPx &&
            style.getPropertyValue('top') === topPx &&
            style.getPropertyPriority('left') === 'important' &&
            style.getPropertyPriority('top') === 'important';

        if (!alreadyPlaced) {
            style.setProperty('position', 'fixed', 'important');
            style.setProperty('left', leftPx, 'important');
            style.setProperty('top', topPx, 'important');
            style.setProperty('right', 'auto', 'important');
            style.setProperty('bottom', 'auto', 'important');
            style.setProperty('transform', 'none', 'important');
        }

        if (saveKey) {
            GM_setValue(saveKey, { left, top });
        }
    }

    /* 끄는 동안 위치 계산은 프레임당 한 번만 한다.
     * 크기·화면 정보는 누를 때 한 번만 읽어 둔다(움직일 때마다 배치를 다시 읽지 않음). */
    function makeDraggable(element, handle, saveKey, isPanel, onTap) {
        let dragging = false;
        let moved = false;
        let pointerId = null;
        let offsetX = 0;
        let offsetY = 0;
        let startX = 0;
        let startY = 0;
        let lastX = 0;
        let lastY = 0;
        let width = 0;
        let height = 0;
        let viewport = null;
        let frameQueued = false;

        function applyMove() {
            frameQueued = false;
            if (!dragging || !moved || !viewport) return;

            const left = clamp(
                lastX - offsetX,
                viewport.left + EDGE,
                viewport.left + viewport.width - width - EDGE
            );

            const top = clamp(
                lastY - offsetY,
                viewport.top + EDGE,
                viewport.top + viewport.height -
                    Math.min(height, isPanel ? 90 : height) -
                    EDGE
            );

            element.style.left = Math.round(left) + 'px';
            element.style.top = Math.round(top) + 'px';
            element.style.right = 'auto';
            element.style.bottom = 'auto';
        }

        handle.addEventListener('pointerdown', event => {
            if (isPanel && event.target.closest('button')) return;

            dragging = true;
            moved = false;
            pointerId = event.pointerId;

            const rect = element.getBoundingClientRect();
            offsetX = event.clientX - rect.left;
            offsetY = event.clientY - rect.top;
            startX = lastX = event.clientX;
            startY = lastY = event.clientY;
            width = rect.width || element.offsetWidth;
            height = rect.height || element.offsetHeight;
            viewport = getViewport();

            try {
                handle.setPointerCapture(pointerId);
            } catch (_) {}

            event.preventDefault();
        }, { passive: false });

        handle.addEventListener('pointermove', event => {
            if (!dragging || event.pointerId !== pointerId) return;

            lastX = event.clientX;
            lastY = event.clientY;

            if (
                !moved &&
                Math.abs(lastX - startX) + Math.abs(lastY - startY) > 9
            ) {
                moved = true;
            }

            if (!moved) return;

            if (!frameQueued) {
                frameQueued = true;
                requestAnimationFrame(applyMove);
            }

            event.preventDefault();
        }, { passive: false });

        function finish(event) {
            if (!dragging) return;
            if (
                event &&
                event.pointerId != null &&
                event.pointerId !== pointerId
            ) {
                return;
            }

            /* 아직 그리지 못한 마지막 위치를 먼저 반영한다. */
            if (frameQueued) applyMove();

            dragging = false;
            pointerId = null;

            clampElementToViewport(element, saveKey, isPanel);

            if (!moved && typeof onTap === 'function') {
                onTap();
            }

            moved = false;

            if (event) {
                event.preventDefault();
                event.stopPropagation();
            }
        }

        handle.addEventListener('pointerup', finish, { passive: false });
        handle.addEventListener('pointercancel', finish, { passive: false });
    }

    /* =========================
     * UI 연결
     * ========================= */
    function wireUI(panel, fab) {
        const $ = selector => panel.querySelector(selector);

        const body = $('#se-body');
        const settings = $('#se-settings');
        const dialogue = $('#se-dialogue');
        const action = $('#se-action');
        const output = $('#se-output');
        const insertButton = $('#se-insert');
        const resultButtons = $('#se-result-buttons');
        const status = $('#se-status');
        const goButton = $('#se-go');
        const outputEdit = $('#se-output-edit');
        const editButton = $('#se-edit');
        const rerollBox = $('#se-reroll-box');
        const rerollFeedback = $('#se-reroll-feedback');

        const keyInput = $('#se-key');
        const freeKeyInput = $('#se-key-free');

        function saveKeys() {
            GM_setValue(K_APIKEY, keyInput.value.trim());
            GM_setValue(K_APIKEY_FREE, freeKeyInput.value.trim());
        }
        const modelSelect = $('#se-model');
        const nameInput = $('#se-name');

        const personaHint = $('#se-persona-hint');
        const personaStatus = $('#se-persona-status');
        const npcHint = $('#se-npc-hint');
        const npcStatus = $('#se-npc-status');

        const ctxOn = $('#se-ctx-on');
        const ctxN = $('#se-ctx-n');
        const ctxStatus = $('#se-ctx-status');

        const costTop = $('#se-cost-top');
        const costOn = $('#se-cost-on');
        const costRate = $('#se-cost-rate');
        const costDetail = $('#se-cost-detail');

        const syncBox = $('#se-sync-box');
        const syncStatus = $('#se-sync-status');

        let lastResult = '';
        let statusTimer = null;
        let splitJob = null;        /* 나눠 보내는 중이면 { cancelled } */
        let splitPending = null;    /* 멈춘 뒤 이어 보낼 것 { parts, next } */
        let editing = false;        /* ✏️ 결과를 직접 고치는 중인지 */
        let editRefreshTimer = null;

        /* 패널에서 누르는 키가 크랙 페이지의 단축키 처리로 새지 않게 한다.
         * (글자를 칠 때마다 페이지 쪽 처리까지 돌아가는 것을 막아 입력이 가벼워진다.) */
        ['keydown', 'keyup', 'keypress'].forEach(type => {
            panel.addEventListener(type, event => event.stopPropagation());
        });

        function flash(message, error) {
            status.textContent = message || '';
            status.classList.toggle('err', !!error);

            if (statusTimer) clearTimeout(statusTimer);

            if (message && !error) {
                statusTimer = setTimeout(() => {
                    status.textContent = '';
                }, 3000);
            }
        }

        function setInfo(element, message, error) {
            element.textContent = message || '';
            element.classList.toggle('err', !!error);
        }

        function refreshCost(lastInfo) {
            costTop.textContent = getCostTopText(lastInfo);
            costDetail.textContent = getCostSummaryText();
        }

        /* =========================
         * 페르소나 / 문체 칸 (➕ 추가 · ➖ 빼기)
         * ========================= */
        const featuredOn = $('#se-persona-on-0');
        const featuredName = $('#se-persona-name-0');
        const featuredText = $('#se-persona-text-0');
        const styleSection = $('#se-style-section');
        const styleList = $('#se-style-list');
        const worldSection = $('#se-world-section');
        const worldList = $('#se-world-list');
        const npcSection = $('#se-npc-section');
        const npcList = $('#se-npc-list');
        const npcChip = $('#se-npc-chip');

        const slotState = {
            persona: getPersonaSlots(),
            style: getStyleSlots(),
            world: getWorldSlots(),
            npc: []                             /* syncNpcRoom()이 채팅방에 맞춰 채운다 */
        };

        let npcRoomKey = '';                    /* 지금 칸에 보이는 NPC가 저장된 방 */
        let npcBusy = false;

        const SLOT_INFO = {
            persona: {
                label: '페르소나',
                start: 1,                       /* 0번은 맨 위 추천 칸이라 목록에서 뺀다 */
                list: $('#se-persona-list'),
                add: $('#se-persona-add'),
                count: $('#se-persona-count')
            },
            style: {
                label: '문체',
                start: 0,
                list: styleList,
                add: $('#se-style-add'),
                count: $('#se-style-count')
            },
            world: {
                label: '세계관',
                start: 0,
                list: worldList,
                add: $('#se-world-add'),
                count: $('#se-world-count')
            },
            npc: {
                label: 'NPC',
                start: 0,
                list: npcList,
                add: $('#se-npc-add'),
                count: $('#se-npc-count')
            }
        };

        const SLOT_TYPES = Object.keys(SLOT_INFO);

        let slotSaveTimer = null;

        function readFeatured() {
            slotState.persona[0] = {
                on: featuredOn.checked,
                name: featuredName.value,
                text: featuredText.value
            };
        }

        function cancelSlotSave() {
            if (slotSaveTimer) {
                clearTimeout(slotSaveTimer);
                slotSaveTimer = null;
            }
        }

        function saveSlots() {
            cancelSlotSave();
            readFeatured();
            GM_setValue(K_PERSONAS, slotState.persona.map(item => ({ ...item })));
            GM_setValue(K_STYLES, slotState.style.map(item => ({ ...item })));
            GM_setValue(K_WORLDS, slotState.world.map(item => ({ ...item })));
            saveNpcSlots(npcRoomKey, slotState.npc);
            updateSlotCounts();
        }

        /* 글자 칠 때마다 저장하지 않고, 손을 멈추면 한 번 저장한다. */
        function saveSlotsSoon() {
            cancelSlotSave();
            slotSaveTimer = setTimeout(saveSlots, 600);
        }

        /* NPC를 만드는 중이면 결과가 들어갈 자리 하나를 비워 둔다. */
        function slotsFull(type) {
            const reserved = type === 'npc' && npcBusy ? 1 : 0;
            return slotState[type].length + reserved >= SLOT_MAX;
        }

        function updateSlotCounts() {
            SLOT_TYPES.forEach(type => {
                const info = SLOT_INFO[type];
                const items = slotState[type].slice(info.start);
                const applied = items.filter(item => item.on && item.text.trim()).length;
                const full = slotsFull(type);

                info.count.textContent = items.length
                    ? '· 적용 ' + applied + ' / ' + items.length + '칸'
                    : '· 비어 있음';

                info.add.disabled = full;
                info.add.textContent = full
                    ? '칸은 ' + (SLOT_MAX - info.start) + '개까지 만들 수 있어요'
                    : '➕ ' + info.label + ' 칸 추가';

                if (type === 'npc') {
                    npcChip.textContent = npcBusy
                        ? '👤 만드는 중…'
                        : '👤 NPC ' + (applied ? applied + '명 ' : '') + '➕';
                }
            });
        }

        function buildSlotEl(type, index) {
            const info = SLOT_INFO[type];
            const item = slotState[type][index];

            const wrap = document.createElement('div');
            wrap.className = 'se-slot' + (item.on ? '' : ' off');
            wrap.dataset.type = type;
            wrap.dataset.index = String(index);

            const head = document.createElement('div');
            head.className = 'se-slot-head';

            const on = document.createElement('input');
            on.type = 'checkbox';
            on.className = 'se-slot-on';
            on.checked = item.on;
            on.title = '체크하면 적용돼요';

            const name = document.createElement('input');
            name.type = 'text';
            name.className = 'se-slot-name';
            name.value = item.name;
            name.placeholder = info.label + ' ' + (index + 1) + ' 이름 (선택)';

            const del = document.createElement('button');
            del.type = 'button';
            del.className = 'se-slot-del';
            del.textContent = '➖';
            del.title = '이 칸 빼기';

            head.append(on, name, del);

            const text = document.createElement('textarea');
            text.className = 'se-slot-text' + (type !== 'persona' ? ' se-style-box' : '');
            text.value = item.text;
            text.placeholder = info.label + ' 내용을 입력하세요';

            wrap.append(head, text);
            return wrap;
        }

        function renderSlotList(type) {
            const info = SLOT_INFO[type];
            const fragment = document.createDocumentFragment();

            for (let i = info.start; i < slotState[type].length; i++) {
                fragment.appendChild(buildSlotEl(type, i));
            }

            info.list.textContent = '';
            info.list.appendChild(fragment);
            updateSlotCounts();

            if (type !== 'persona') fitAllStyleBoxes();
        }

        function slotFromEvent(event) {
            const el = event.target && event.target.closest
                ? event.target.closest('.se-slot')
                : null;
            if (!el || !el.dataset.type) return null;

            const type = el.dataset.type;
            const index = parseInt(el.dataset.index, 10);
            const item = slotState[type] && slotState[type][index];

            return item ? { el, type, index, item } : null;
        }

        function addSlot(type) {
            const info = SLOT_INFO[type];
            if (slotsFull(type)) return;

            slotState[type].push({ on: true, name: '', text: '' });
            renderSlotList(type);
            saveSlots();

            const added = info.list.lastElementChild;
            if (added && added.scrollIntoView) {
                requestAnimationFrame(() => {
                    added.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                });
            }
        }

        function removeSlot(type, index) {
            const info = SLOT_INFO[type];
            const item = slotState[type][index];
            if (!item || index < info.start) return;

            const title = item.name.trim() || (info.label + ' ' + (index + 1));
            if (
                item.text.trim() &&
                !window.confirm('「' + title + '」 칸을 뺄까요?\n안에 쓴 내용도 같이 지워져요.')
            ) {
                return;
            }

            slotState[type].splice(index, 1);
            renderSlotList(type);
            saveSlots();
        }

        /* 문체 칸 자동 높이:
         * - 칸이 보일 때(문체 섹션 열기, 설정 열기, 칸 추가) 내용 길이에 맞춘다.
         * - 쓰는 중에 글이 넘치면 그만큼 늘린다. 손으로 늘린 크기는 줄이지 않는다.
         * - 최대 높이는 화면의 60%. 그보다 길면 칸 안에서 스크롤된다. */
        function styleBoxMax() {
            return Math.round(getViewport().height * 0.6);
        }

        function fitStyleBox(box) {
            if (!box || !box.offsetParent) return;
            const minHeight = parseFloat(getComputedStyle(box).minHeight) || 160;
            box.style.height = 'auto';
            const next = clamp(box.scrollHeight + 2, minHeight, styleBoxMax());
            box.style.height = next + 'px';
        }

        function growStyleBox(box) {
            if (!box || !box.offsetParent) return;
            if (box.scrollHeight <= box.clientHeight + 1) return;
            const next = Math.min(box.scrollHeight + 2, styleBoxMax());
            if (next > box.offsetHeight) box.style.height = next + 'px';
        }

        /* 글자마다 높이를 재지 않고 프레임당 한 번만 잰다. */
        let growTarget = null;
        function queueGrow(box) {
            const pending = !!growTarget;
            growTarget = box;
            if (pending) return;

            requestAnimationFrame(() => {
                const target = growTarget;
                growTarget = null;
                growStyleBox(target);
            });
        }

        /* 문체 · 세계관 · NPC 칸 중 지금 펼쳐져 있는 쪽만 높이를 맞춘다. */
        function fitAllStyleBoxes() {
            if (!settings.classList.contains('show')) return;

            requestAnimationFrame(() => {
                [
                    [styleSection, styleList],
                    [worldSection, worldList],
                    [npcSection, npcList]
                ].forEach(pair => {
                    if (!pair[0] || !pair[0].open) return;
                    pair[1].querySelectorAll('textarea.se-style-box').forEach(fitStyleBox);
                });
            });
        }

        SLOT_TYPES.forEach(type => {
            const info = SLOT_INFO[type];

            info.list.addEventListener('input', event => {
                const hit = slotFromEvent(event);
                if (!hit) return;

                const target = event.target;
                if (target.classList.contains('se-slot-name')) {
                    hit.item.name = target.value;
                } else if (target.classList.contains('se-slot-text')) {
                    hit.item.text = target.value;
                    if (type !== 'persona') queueGrow(target);
                } else {
                    return;
                }

                saveSlotsSoon();
            });

            info.list.addEventListener('change', event => {
                if (!event.target.classList.contains('se-slot-on')) return;
                const hit = slotFromEvent(event);
                if (!hit) return;

                hit.item.on = event.target.checked;
                hit.el.classList.toggle('off', !hit.item.on);
                saveSlots();
            });

            info.list.addEventListener('click', event => {
                if (!event.target.closest('.se-slot-del')) return;
                const hit = slotFromEvent(event);
                if (hit) removeSlot(type, hit.index);
            });

            info.add.addEventListener('click', () => addSlot(type));
        });

        [styleList, worldList, npcList].forEach(list => {
            list.addEventListener('focusin', event => {
                const target = event.target;
                if (target && target.classList && target.classList.contains('se-style-box')) {
                    queueGrow(target);
                }
            });
        });

        [styleSection, worldSection, npcSection].forEach(section => {
            if (!section) return;
            section.addEventListener('toggle', () => {
                if (section.open) fitAllStyleBoxes();
            });
        });

        /* 맨 위 추천 페르소나 칸 */
        featuredOn.checked = slotState.persona[0].on;
        featuredName.value = slotState.persona[0].name;
        featuredText.value = slotState.persona[0].text;
        featuredName.addEventListener('input', saveSlotsSoon);
        featuredText.addEventListener('input', saveSlotsSoon);
        featuredOn.addEventListener('change', () => saveSlots());

        renderSlotList('persona');
        renderSlotList('style');
        renderSlotList('world');

        /* 채팅방이 바뀌었으면 그 방의 NPC로 칸을 갈아 끼운다. */
        function syncNpcRoom() {
            const key = getNpcKey();
            if (key === npcRoomKey) return;

            /* 쓰던 내용은 원래 방에 먼저 저장한다. */
            if (slotSaveTimer) saveSlots();

            adoptStoryNpcs();
            npcRoomKey = key;
            slotState.npc = getNpcSlots(key);
            renderSlotList('npc');
        }

        refreshNpcUI = syncNpcRoom;
        syncNpcRoom();

        /* 다른 앱으로 넘어가거나 탭을 닫을 때 안 저장된 내용이 있으면 바로 저장한다. */
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && slotSaveTimer) saveSlots();
        });
        window.addEventListener('pagehide', () => {
            if (slotSaveTimer) saveSlots();
        });

        function populateModels(models, selected) {
            modelSelect.innerHTML = '';

            models.forEach(model => {
                const option = document.createElement('option');
                option.value = model.id;
                option.textContent = model.label;
                modelSelect.appendChild(option);
            });

            const wanted =
                selected ||
                GM_getValue(K_MODEL, models[0] && models[0].id);

            if (wanted && models.some(model => model.id === wanted)) {
                modelSelect.value = wanted;
            } else if (wanted) {
                /* 가져온 설정의 모델이 목록에 없으면 목록에 붙여서라도 유지한다. */
                const option = document.createElement('option');
                option.value = wanted;
                option.textContent = wanted;
                modelSelect.appendChild(option);
                modelSelect.value = wanted;
            } else if (models[0]) {
                modelSelect.value = models[0].id;
            }
        }

        function setTab(containerSelector, storageKey, fallback, onChange) {
            const container = $(containerSelector);
            const current = GM_getValue(storageKey, fallback);

            container.querySelectorAll('button').forEach(button => {
                button.classList.toggle(
                    'active',
                    button.dataset.value === current
                );

                button.addEventListener('click', () => {
                    container.querySelectorAll('button').forEach(item => {
                        item.classList.remove('active');
                    });

                    button.classList.add('active');
                    GM_setValue(storageKey, button.dataset.value);
                    if (typeof onChange === 'function') onChange(button.dataset.value);
                });
            });
        }

        /* 🗣️ 상대 대사 · 👥 조연 대사 버튼: 전지적 시점을 골랐을 때만 보인다. */
        const omniRow = $('#se-omni-row');
        const OMNI_TOGGLES = [
            {
                button: $('#se-omni-talk'),
                key: K_OMNI_TALK,
                label: '🗣️ 상대 대사',
                onText: '🗣️ 상대 캐릭터의 짧은 대사까지 같이 쓸게요.',
                offText: '🤐 상대 캐릭터의 대사는 쓰지 않을게요.'
            },
            {
                button: $('#se-omni-npc'),
                key: K_OMNI_NPC,
                label: '👥 조연 대사',
                onText: '👥 조연·NPC의 짧은 대사까지 같이 쓸게요.',
                offText: '🤐 조연·NPC의 대사는 쓰지 않을게요.'
            }
        ];

        function refreshOmniTalk() {
            omniRow.classList.toggle('show', GM_getValue(K_POV, 'first') === 'omni');

            OMNI_TOGGLES.forEach(item => {
                const on = GM_getValue(item.key, false) === true;
                item.button.classList.toggle('on', on);
                item.button.textContent = item.label + (on ? ' · 켜짐' : ' · 꺼짐');
            });
        }

        OMNI_TOGGLES.forEach(item => {
            item.button.addEventListener('click', () => {
                const next = GM_getValue(item.key, false) !== true;
                GM_setValue(item.key, next);
                refreshOmniTalk();
                flash(next ? item.onText : item.offText);
            });
        });

        /* 초기 값 */
        keyInput.value = GM_getValue(K_APIKEY, '');
        freeKeyInput.value = GM_getValue(K_APIKEY_FREE, '');
        nameInput.value = GM_getValue(K_NAME, '');
        personaHint.value = GM_getValue(K_PERSONA_HINT, '');
        npcHint.value = GM_getValue(K_NPC_HINT, '');

        ctxOn.checked = true;
        ctxOn.disabled = true;
        GM_setValue(K_CTX_ON, true);
        ctxN.value = GM_getValue(K_CTX_N, 6);

        costOn.checked = GM_getValue(K_COST_ON, true);
        costRate.value = GM_getValue(K_COST_USDKRW, 1400);

        const storedModels = GM_getValue(K_MODELLIST, DEFAULT_MODELS);
        populateModels(
            Array.isArray(storedModels) && storedModels.length
                ? storedModels
                : DEFAULT_MODELS
        );

        setTab('#se-pov', K_POV, 'first', refreshOmniTalk);
        refreshOmniTalk();
        setTab('#se-length', K_LENGTH, 'medium');
        refreshCost();

        /* 위치 복구 */
        const panelPos = GM_getValue(K_POS, null);

        if (
            panelPos &&
            Number.isFinite(panelPos.left) &&
            Number.isFinite(panelPos.top)
        ) {
            panel.style.left = panelPos.left + 'px';
            panel.style.top = panelPos.top + 'px';
        } else {
            panel.style.left = '12px';
            panel.style.top = '70px';
        }

        const fabPos = GM_getValue(K_FABPOS, null);

        if (
            fabPos &&
            Number.isFinite(fabPos.left) &&
            Number.isFinite(fabPos.top)
        ) {
            fab.style.left = fabPos.left + 'px';
            fab.style.top = fabPos.top + 'px';
        } else {
            const viewport = getViewport();
            fab.style.left =
                Math.max(EDGE, viewport.width - 58 - EDGE) + 'px';
            fab.style.top =
                Math.max(EDGE, viewport.height - 58 - 100) + 'px';
        }

        if (GM_getValue(K_OPEN, true) === false) {
            panel.style.display = 'none';
        }

        function togglePanel() {
            const open = getComputedStyle(panel).display !== 'none';

            if (open) {
                panel.style.display = 'none';
                GM_setValue(K_OPEN, false);
            } else {
                panel.style.display = 'flex';
                GM_setValue(K_OPEN, true);

                requestAnimationFrame(() => {
                    if (!isSoftKeyboardOpen()) {
                        clampElementToViewport(panel, K_POS, true);
                    }
                });
            }
        }

        /* 헤더 버튼 */
        $('#se-close').addEventListener('click', () => {
            panel.style.display = 'none';
            GM_setValue(K_OPEN, false);
        });

        $('#se-gear').addEventListener('click', () => {
            const opening = !settings.classList.contains('show');

            settings.classList.toggle('show', opening);
            body.classList.toggle('hide', opening);

            if (opening) {
                settings.scrollTop = 0;
                if (typeof refreshMemoryUI === 'function') refreshMemoryUI();
                const resultDetails = $('#se-persona-result');

                /* 결과가 있어도 설정 전체를 가리지 않도록 기본은 접힌 상태로 연다. */
                if (resultDetails && featuredText.value.trim()) {
                    resultDetails.open = false;
                }

                fitAllStyleBoxes();
            } else if (slotSaveTimer) {
                saveSlots();
            }

            requestAnimationFrame(() => {
                if (!isSoftKeyboardOpen()) {
                    clampElementToViewport(panel, null, true);
                }
            });
        });

        /* 저장 */
        $('#se-save').addEventListener('click', () => {
            saveKeys();
            GM_setValue(K_NAME, nameInput.value.trim());
            GM_setValue(K_PERSONA_HINT, personaHint.value.trim());
            GM_setValue(K_NPC_HINT, npcHint.value.trim());
            GM_setValue(K_CTX_ON, true);
            GM_setValue(
                K_CTX_N,
                clamp(parseInt(ctxN.value, 10) || 6, 1, CTX_MAX_TURNS)
            );
            GM_setValue(K_COST_ON, costOn.checked);
            GM_setValue(
                K_COST_USDKRW,
                Math.max(1, parseFloat(costRate.value) || 1400)
            );
            GM_setValue(K_MEM_AUTO, $('#se-mem-auto').checked);
            GM_setValue(
                K_MEM_EVERY,
                clamp(parseInt($('#se-mem-every').value, 10) || 5, 1, 50)
            );
            saveSplitSettings();

            if (modelSelect.value) {
                GM_setValue(K_MODEL, modelSelect.value);
            }

            saveSlots();
            refreshCost();

            settings.classList.remove('show');
            body.classList.remove('hide');
            flash('저장됐어요 ✅');
        });

        /* 모델 불러오기 */
        $('#se-fetch').addEventListener('click', () => {
            const button = $('#se-fetch');
            const fetchStatus = $('#se-fetch-status');

            saveKeys();

            button.disabled = true;
            setInfo(fetchStatus, '불러오는 중…', false);

            fetchModels(
                models => {
                    GM_setValue(K_MODELLIST, models);
                    populateModels(models, modelSelect.value);
                    button.disabled = false;
                    setInfo(
                        fetchStatus,
                        models.length + '개 모델을 불러왔어요 ✅',
                        false
                    );
                },
                error => {
                    button.disabled = false;
                    setInfo(fetchStatus, error, true);
                }
            );
        });

        modelSelect.addEventListener('change', () => {
            GM_setValue(K_MODEL, modelSelect.value);
            refreshCost();
        });

        /* 🆓 무료 키 / 💳 유료 키 */
        [keyInput, freeKeyInput].forEach(input => {
            input.addEventListener('change', () => {
                saveKeys();
                refreshCost();
            });
        });

        $('#se-key-swap').addEventListener('click', () => {
            const free = freeKeyInput.value;
            freeKeyInput.value = keyInput.value;
            keyInput.value = free;
            saveKeys();
            refreshCost();
            setInfo($('#se-fetch-status'), '두 칸을 서로 바꿨어요 ⇅', false);
        });

        /* =========================
         * 🧹 입력 칸 지우기 (추천 키워드 · NPC 정보)
         * 지운 직후 6초 동안은 같은 버튼이 ↩️ 되돌리기가 된다.
         * ========================= */
        function wireHintClear(button, input, storageKey, statusEl, subject) {
            const label = button.textContent;
            const clearedText =
                '🧹 ' + subject + ' 칸을 비웠어요. 잘못 눌렀으면 ↩️ 되돌리기를 누르면 돼요.';
            let backup = null;
            let undoTimer = null;

            function endUndo() {
                if (undoTimer) {
                    clearTimeout(undoTimer);
                    undoTimer = null;
                }
                backup = null;
                button.textContent = label;
                button.classList.remove('undo');

                /* 되돌릴 수 없게 된 뒤에는 "되돌리기를 누르면 돼요" 안내를 남겨 두지 않는다. */
                if (statusEl.textContent === clearedText) setInfo(statusEl, '', false);
            }

            /* 칸에 값을 넣고 바로 저장한다(새로고침해도 지운/되돌린 상태 그대로). */
            function write(text) {
                input.value = text;
                GM_setValue(storageKey, text.trim());
            }

            button.addEventListener('click', () => {
                if (backup !== null) {
                    write(backup);
                    endUndo();
                    setInfo(statusEl, '↩️ 지운 글을 되돌렸어요.', false);
                    return;
                }

                if (!input.value) {
                    setInfo(statusEl, '지울 글이 없어요 🙂', false);
                    return;
                }

                backup = input.value;
                write('');

                button.textContent = '↩️ 되돌리기';
                button.classList.add('undo');
                undoTimer = setTimeout(endUndo, 6000);
                setInfo(statusEl, clearedText, false);
            });

            /* 지운 뒤 새로 쓰기 시작하면 되돌리기는 끝낸다(새 글을 덮어쓰지 않게). */
            input.addEventListener('input', () => {
                if (backup !== null) endUndo();
            });
        }

        wireHintClear($('#se-persona-clear'), personaHint, K_PERSONA_HINT, personaStatus, '키워드');
        wireHintClear($('#se-npc-clear'), npcHint, K_NPC_HINT, npcStatus, 'NPC 정보');

        /* 페르소나 자동추천 */
        $('#se-persona-suggest').addEventListener('click', async () => {
            const button = $('#se-persona-suggest');
            if (button.disabled) return;
            const keywords = personaHint.value.trim();

            saveKeys();
            GM_setValue(K_MODEL, modelSelect.value);
            GM_setValue(K_PERSONA_HINT, keywords);

            button.disabled = true;
            setInfo(personaStatus, '설정과 최근 대화를 불러오는 중…', false);

            const storyDetail = collectStoryDetail();
            let context = [];
            let memoryBlock = '';

            try {
                const loaded = await loadRecentChat(
                    clamp(parseInt(ctxN.value, 10) || 10, 6, 20)
                );
                context = loaded.context;
                if (memoryApplyOn()) {
                    memoryBlock = memoryToPrompt(getMemory(), loaded.snapshot && loaded.snapshot.text);
                }
            } catch (_) {}

            if (!keywords && !storyDetail && !context.length) {
                button.disabled = false;
                setInfo(
                    personaStatus,
                    '키워드나 읽을 설정/최근 맥락이 없어요.',
                    true
                );
                return;
            }

            const prompt = buildPersonaPrompt(
                keywords,
                storyDetail,
                context,
                memoryBlock
            );

            setInfo(
                personaStatus,
                '설정과 최근 맥락을 읽고 페르소나 추천 중…',
                false
            );

            requestGemini(
                prompt.system,
                prompt.user,
                '페르소나 추천',
                (text, costInfo) => {
                    /* 추천 결과는 항상 맨 위 1번 칸에 넣는다. */
                    featuredOn.checked = true;
                    featuredText.value = text;

                    /* 결과는 접이식 영역 안에서 제한된 높이로 보여 하단 설정을 가리지 않는다. */
                    const resultDetails = $('#se-persona-result');
                    if (resultDetails) resultDetails.open = true;
                    featuredText.style.height = '';

                    if (
                        !featuredName.value.trim() ||
                        /^페르소나\s*\d+$/.test(featuredName.value.trim())
                    ) {
                        featuredName.value = '자동추천 페르소나';
                    }

                    saveSlots();
                    refreshCost(costInfo);

                    button.disabled = false;
                    setInfo(
                        personaStatus,
                        '추천 결과를 맨 위 1번 칸에 넣었어요 ✅' +
                            (costInfo ? '\n' + costInfo.message : ''),
                        false
                    );

                    requestAnimationFrame(() => {
                        const details = $('#se-persona-result');
                        if (details && details.scrollIntoView) {
                            details.scrollIntoView({
                                behavior: 'smooth',
                                block: 'nearest'
                            });
                        }
                        featuredText.scrollTop = 0;
                    });
                },
                (error, info) => {
                    button.disabled = false;
                    if (info && info.cost) refreshCost(info.cost);
                    setInfo(personaStatus, error, !(info && info.guardCancelled));
                }
            );
        });

        /* =========================
         * 👤 지금 상황에 맞는 NPC 추가
         * ========================= */
        const npcMakeButton = $('#se-npc-make');

        npcChip.addEventListener('click', () => {
            syncNpcRoom();
            settings.classList.add('show');
            body.classList.add('hide');
            npcSection.open = true;
            fitAllStyleBoxes();

            requestAnimationFrame(() => {
                if (npcSection.scrollIntoView) npcSection.scrollIntoView({ block: 'start' });
                if (!isSoftKeyboardOpen()) clampElementToViewport(panel, null, true);
            });
        });

        function setNpcBusy(on) {
            npcBusy = on;
            npcMakeButton.disabled = on;
            updateSlotCounts();
        }

        /* roomKey: 만들기를 누른 방. 만드는 동안 다른 방으로 옮겼어도 원래 방에 넣는다. */
        function addGeneratedNpc(roomKey, profile) {
            syncNpcRoom();

            /* 시작 화면에서 만드는 동안 그 작품의 채팅방으로 들어왔으면 지금 방에 넣는다. */
            const target = roomKey === getStoryNpcKey() ? npcRoomKey : roomKey;
            const slot = { on: true, name: profile.name, text: profile.text };

            if (target !== npcRoomKey) {
                saveNpcSlots(target, [...getNpcSlots(target), slot]);
                return false;
            }

            slotState.npc.push(slot);
            renderSlotList('npc');
            saveSlots();

            requestAnimationFrame(() => {
                const added = npcList.lastElementChild;
                if (added && added.offsetParent && added.scrollIntoView) {
                    added.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                }
            });
            return true;
        }

        npcMakeButton.addEventListener('click', async () => {
            if (npcBusy) return;
            syncNpcRoom();

            if (slotsFull('npc')) {
                setInfo(npcStatus, 'NPC 칸이 꽉 찼어요. 안 쓰는 NPC를 ➖로 뺀 뒤 다시 눌러 주세요.', true);
                return;
            }

            const roomKey = npcRoomKey;
            const hint = npcHint.value.trim();

            saveKeys();
            GM_setValue(K_MODEL, modelSelect.value);
            GM_setValue(K_NPC_HINT, hint);
            saveSlots();

            setNpcBusy(true);
            setInfo(npcStatus, '최근 대화를 불러오는 중… 📥', false);

            const storyDetail = collectStoryDetail();
            let loaded = null;

            try {
                loaded = await loadRecentChat(
                    clamp(parseInt(ctxN.value, 10) || 10, 6, 20)
                );
            } catch (_) {}

            if (getNpcKey() !== roomKey) {
                setNpcBusy(false);
                setInfo(npcStatus, '채팅방이 바뀌어서 멈췄어요. 다시 눌러 주세요.', true);
                return;
            }

            const context = loaded ? loaded.context : [];
            const scene = String(loaded && loaded.snapshot && loaded.snapshot.text || '');

            /* 상황을 못 읽으면 엉뚱한 NPC가 나오므로 크레딧을 쓰기 전에 멈춘다. */
            if (!context.length && !scene && !storyDetail) {
                setNpcBusy(false);
                setInfo(
                    npcStatus,
                    '지금 상황을 읽지 못했어요. 채팅방 안에서 다시 눌러 주세요.\n' +
                        '직접 쓰려면 아래 ➕ NPC 칸 추가를 누르면 돼요.',
                    true
                );
                return;
            }

            const prompt = buildNpcPrompt({
                hint,
                storyDetail,
                context,
                /* 최근 대화에 이미 들어 있으면 같은 글을 두 번 보내지 않는다. */
                scene: context.some(item => item.includes(scene)) ? '' : scene,
                memoryBlock: memoryApplyOn() ? memoryToPrompt(getMemory(), scene) : '',
                existing: slotState.npc
                    .filter(item => item.text.trim())
                    .map(item => '· ' + (item.name.trim() || '이름 없음') + ': ' +
                        cleanMemText(item.text, 200))
                    .join('\n')
            });

            setInfo(npcStatus, '지금 상황에 맞는 NPC를 만드는 중… 👤', false);

            requestGemini(
                prompt.system,
                prompt.user,
                'NPC 추가',
                (text, costInfo) => {
                    const profile = parseNpcProfile(text);
                    const shown = addGeneratedNpc(roomKey, profile);

                    setNpcBusy(false);
                    refreshCost(costInfo);

                    const message =
                        '👤 ' + (profile.name || 'NPC') + ' 추가했어요 ✅' +
                        (shown ? '' : ' (만들기를 눌렀던 채팅방에 넣어 뒀어요)');

                    setInfo(
                        npcStatus,
                        message + (costInfo ? '\n' + costInfo.message : ''),
                        false
                    );
                    if (!settings.classList.contains('show')) flash(message);
                },
                (error, info) => {
                    setNpcBusy(false);
                    if (info && info.cost) refreshCost(info.cost);
                    setInfo(npcStatus, error, !(info && info.guardCancelled));
                    if (!settings.classList.contains('show')) {
                        flash('👤 NPC를 만들지 못했어요: ' + error, true);
                    }
                },
                { onNotice: message => setInfo(npcStatus, message, false) }
            );
        });

        /* 맥락 */
        /* 직전 채팅 맥락은 항상 사용한다. */
        ctxOn.addEventListener('change', () => {
            ctxOn.checked = true;
            GM_setValue(K_CTX_ON, true);
        });

        let previewBusy = false;

        $('#se-ctx-preview').addEventListener('click', async () => {
            if (previewBusy) return;
            const n = clamp(parseInt(ctxN.value, 10) || 6, 1, CTX_MAX_TURNS);
            ctxN.value = n;
            GM_setValue(K_CTX_N, n);

            previewBusy = true;
            setInfo(ctxStatus, '최신 턴부터 거꾸로 불러오는 중… 📥', false);

            let loaded;
            try {
                loaded = await loadRecentChat(n);
            } catch (error) {
                setInfo(ctxStatus, '불러오기 실패: ' + (error && error.message || error), true);
                return;
            } finally {
                previewBusy = false;
            }

            const records = loaded.records;
            const latestSnapshot = loaded.snapshot || {};

            if (!records.length && !latestSnapshot.text) {
                setInfo(
                    ctxStatus,
                    '대화를 못 잡았어요. 채팅방 안에서 다시 눌러보세요.' +
                        (loaded.apiError ? '\n(서버: ' + loaded.apiError + ')' : ''),
                    true
                );
                return;
            }

            /* 미리보기만 최신 → 과거 순서로 보여준다.
             * records 원본은 건드리지 않으므로 Gemini 전달 순서는 계속 과거 → 최신이다. */
            const labels = turnAgoLabels(records);
            const previewText = records
                .map((item, index) => ({ item, label: labels[index] }))
                .reverse()
                .map((entry, index) => {
                    const item = entry.item;
                    const roleLabel = item.role === 'user'
                        ? '유저'
                        : item.role === 'assistant'
                            ? '상대 캐릭터'
                            : '역할 미확인';
                    const preview = String(item.text || '')
                        .replace(/\s+/g, ' ')
                        .trim();

                    return (
                        (index + 1) + '. [' + (entry.label ? entry.label + ' · ' : '') + roleLabel + ']\n' +
                        (preview.length > 220 ? preview.slice(0, 220) + '…' : preview)
                    );
                })
                .join('\n\n');

            const sourceLine = loaded.source === 'api'
                ? '불러온 곳: 크랙 서버 (최신부터 역순, 정확한 턴 수)'
                : '불러온 곳: 화면 읽기' +
                    (loaded.apiError ? ' (서버 실패: ' + loaded.apiError + ')' : '') +
                    (loaded.scan ? '\n화면의 전체 메시지: ' + loaded.scan.groups.length + '개' : '');

            setInfo(
                ctxStatus,
                sourceLine +
                    '\n요청 ' + n + '턴 → 실제 ' + loaded.actualTurns + '턴 · 메시지 ' + records.length + '개' +
                    (loaded.source === 'api' && loaded.actualTurns < n
                        ? ' (대화가 아직 ' + loaded.actualTurns + '턴뿐이에요)'
                        : '') +
                    '\n직전 장면: ' + (latestSnapshot.source || '판별 실패') +
                    '\n미리보기 순서: 최신 → 과거\n' +
                    'Gemini 전달 순서: 과거 → 최신\n\n' +
                    previewText,
                false
            );
        });

        $('#se-ctx-clear').addEventListener('click', () => {
            clearCtxCache();
            setInfo(
                ctxStatus,
                '현재 채팅방의 저장된 맥락 캐시를 지웠어요 🧹',
                false
            );
        });

        /* 비용 */
        costOn.addEventListener('change', () => {
            GM_setValue(K_COST_ON, costOn.checked);
            refreshCost();
        });

        costRate.addEventListener('change', () => {
            GM_setValue(
                K_COST_USDKRW,
                Math.max(1, parseFloat(costRate.value) || 1400)
            );
            refreshCost();
        });

        $('#se-cost-reset').addEventListener('click', () => {
            resetCostStats();
            refreshCost();
        });

        /* =========================
         * 설정 동기화
         * ========================= */
        const syncKeysBox = $('#se-sync-keys');
        const syncMemBox = $('#se-sync-mem');
        const syncCostBox = $('#se-sync-cost');
        const exportButton = $('#se-export');
        const importInput = $('#se-import-input');
        let syncBusy = false;
        let readyCode = '';

        const savedSyncOpts = getSyncOpts();
        syncKeysBox.checked = savedSyncOpts.keys;
        syncMemBox.checked = savedSyncOpts.mem;
        syncCostBox.checked = savedSyncOpts.cost;

        function readSyncOpts() {
            return {
                keys: syncKeysBox.checked,
                mem: syncMemBox.checked,
                cost: syncCostBox.checked
            };
        }

        function resetExportButton() {
            readyCode = '';
            exportButton.textContent = '📤 코드 복사';
        }

        [syncKeysBox, syncMemBox, syncCostBox].forEach(box => {
            box.addEventListener('change', () => {
                GM_setValue(K_SYNC_OPTS, readSyncOpts());
                resetExportButton();
            });
        });

        async function makeSyncCode() {
            saveSlots();
            saveKeys();
            const opts = readSyncOpts();
            GM_setValue(K_SYNC_OPTS, opts);
            return buildExportCode(opts);
        }

        function describeCode(result) {
            return result.code.length.toLocaleString('ko-KR') + '자' +
                (result.code.startsWith('CSE2:') ? ' · 압축됨' : '') +
                (result.rooms ? ' · 장기기억 ' + result.rooms + '개 방 포함' : '') +
                (result.npcRooms ? ' · NPC ' + result.npcRooms + '개 방 포함' : '');
        }

        exportButton.addEventListener('click', async () => {
            /* 휴대폰이 첫 복사를 막았을 때: 이미 만든 코드를 바로(같은 터치 안에서) 복사한다. */
            if (readyCode) {
                const code = readyCode;
                copyToClipboard(code)
                    .then(() => {
                        resetExportButton();
                        setInfo(
                            syncStatus,
                            '📋 복사했어요! (' + code.length.toLocaleString('ko-KR') + '자)\n' +
                                '다른 기기에서 📥 가져오기를 누르면 돼요.',
                            false
                        );
                    })
                    .catch(() => {
                        resetExportButton();
                        syncBox.value = code;
                        setInfo(
                            syncStatus,
                            '자동 복사가 계속 막혀요 😅 칸에 코드를 넣어 뒀어요.\n' +
                                '칸을 길게 눌러 전체 선택 → 복사해 주세요. 아니면 💾 파일로 저장도 돼요.',
                            true
                        );
                    });
                return;
            }

            if (syncBusy) return;
            syncBusy = true;
            setInfo(syncStatus, '코드 만드는 중… 🗜️', false);

            try {
                const result = await makeSyncCode();

                try {
                    await copyToClipboard(result.code);
                    setInfo(
                        syncStatus,
                        '📋 복사했어요! (' + describeCode(result) + ')\n' +
                            '다른 기기에서 아래 칸에 붙여넣고 📥 가져오기를 누르세요.',
                        false
                    );
                } catch (_) {
                    readyCode = result.code;
                    exportButton.textContent = '📋 한 번 더 눌러 복사';
                    setInfo(
                        syncStatus,
                        '코드는 만들었는데 휴대폰이 자동 복사를 막았어요 😅\n' +
                            '📋 버튼을 한 번 더 누르면 복사돼요. (' + describeCode(result) + ')',
                        false
                    );
                }
            } catch (error) {
                setInfo(syncStatus, '코드를 못 만들었어요: ' + (error && error.message || error), true);
            } finally {
                syncBusy = false;
            }
        });

        $('#se-export-file').addEventListener('click', async () => {
            if (syncBusy) return;
            syncBusy = true;
            setInfo(syncStatus, '파일 만드는 중… 💾', false);

            try {
                const result = await makeSyncCode();
                const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
                downloadTextFile('crack-se-settings-' + stamp + '.txt', result.code);
                setInfo(
                    syncStatus,
                    '💾 파일로 저장했어요 (' + describeCode(result) + ')\n' +
                        '다른 기기로 파일을 보낸 뒤 📂 파일 불러오기로 열면 돼요.',
                    false
                );
            } catch (error) {
                setInfo(syncStatus, '파일을 못 만들었어요: ' + (error && error.message || error), true);
            } finally {
                syncBusy = false;
            }
        });

        async function runImport(raw, sourceLabel) {
            if (syncBusy) return;
            syncBusy = true;
            setInfo(syncStatus, '코드 읽는 중… 📥', false);

            try {
                const parsed = await decodeSyncCode(raw);

                /* 아직 저장 대기 중인 칸 내용이 가져온 설정을 덮어쓰지 않게 취소한다. */
                cancelSlotSave();

                const result = applySyncData(parsed);
                setInfo(
                    syncStatus,
                    (sourceLabel ? sourceLabel + ' ' : '') +
                        '설정 ' + result.settingsCount + '개' +
                        (result.rooms ? ' · 장기기억 ' + result.rooms + '개 방' : '') +
                        (result.npcRooms ? ' · NPC ' + result.npcRooms + '개 방' : '') +
                        '을 가져왔어요 ✅\n잠시 후 새로고침할게요…',
                    false
                );
                setTimeout(() => location.reload(), 900);
            } catch (error) {
                syncBusy = false;
                setInfo(
                    syncStatus,
                    '코드를 읽지 못했어요 😢 코드 전체가 다 붙여넣어졌는지 확인해 주세요.' +
                        (error && error.message ? '\n(' + error.message + ')' : ''),
                    true
                );
            }
        }

        $('#se-import').addEventListener('click', async () => {
            let raw = syncBox.value.trim();
            let label = '';

            /* 칸이 비어 있으면 클립보드에서 바로 읽어 본다(긴 코드를 칸에 붙여넣을 필요 없음). */
            if (!raw && navigator.clipboard && navigator.clipboard.readText) {
                try {
                    raw = String(await navigator.clipboard.readText() || '').trim();
                    label = '클립보드에서';
                } catch (_) {}
            }

            if (!raw) {
                setInfo(
                    syncStatus,
                    '가져올 코드를 칸에 붙여넣어 주세요. (클립보드 읽기는 브라우저가 막았어요)',
                    true
                );
                return;
            }

            runImport(raw, label);
        });

        importInput.addEventListener('change', async () => {
            const file = importInput.files && importInput.files[0];
            if (!file) return;

            try {
                const text = await readFileText(file);
                runImport(text, '파일에서');
            } catch (error) {
                setInfo(syncStatus, error && error.message || '파일을 읽지 못했어요.', true);
            } finally {
                importInput.value = '';
            }
        });

        /* =========================
         * 장기기억 UI
         * ========================= */
        const memChip = $('#se-mem-chip');
        const memSection = $('#se-mem-section');
        const memAuto = $('#se-mem-auto');
        const memEvery = $('#se-mem-every');
        const memMeta = $('#se-mem-meta');
        const memView = $('#se-mem-view');
        const memEditor = $('#se-mem-editor');
        const memText = $('#se-mem-text');
        const memStatus = $('#se-mem-status');
        const memRebuildTurns = $('#se-mem-rebuild-turns');
        let memShowAllEvents = false;
        let chipTimer = null;

        memAuto.checked = GM_getValue(K_MEM_AUTO, true) !== false;
        memEvery.value = clamp(parseInt(GM_getValue(K_MEM_EVERY, 5), 10) || 5, 1, 50);

        memAuto.addEventListener('change', () => {
            GM_setValue(K_MEM_AUTO, memAuto.checked);
        });

        memEvery.addEventListener('change', () => {
            const value = clamp(parseInt(memEvery.value, 10) || 5, 1, 50);
            memEvery.value = value;
            GM_setValue(K_MEM_EVERY, value);
        });

        /* 장기기억 적용 체크 (메인 화면 · 설정 두 곳이 같은 값을 공유) */
        const memUseBoxes = ['#se-mem-use', '#se-mem-use-2'].map($).filter(Boolean);
        memUseBoxes.forEach(box => {
            box.checked = memoryApplyOn();
            box.addEventListener('change', () => {
                const on = box.checked;
                GM_setValue(K_MEM_USE, on);
                memUseBoxes.forEach(other => { other.checked = on; });
                if (!memoryBusy) setChip(memoryChipText(getMemory()));
                flash(on ? '🧠 장기기억을 다시 적용해요.' : '⏸️ 장기기억을 빼고 보낼게요. 자동 정리도 쉬어요.');
            });
        });

        function memoryChipText(mem) {
            const open = mem.todos.filter(item => !item.done).length;
            const empty = isMemoryEmpty(mem);

            if (!memoryApplyOn()) {
                return '⏸️ 장기기억 적용 꺼짐' +
                    (empty ? '' : ' · 할 일 ' + open + ' · 관계 ' + mem.relationships.length +
                        ' · 있었던 일 ' + mem.events.length);
            }
            if (empty) {
                return '🧠 장기기억 비어 있음 · 눌러서 보기';
            }
            return '🧠 할 일 ' + open +
                ' · 관계 ' + mem.relationships.length +
                ' · 있었던 일 ' + mem.events.length;
        }

        function setChip(text, state) {
            if (chipTimer) {
                clearTimeout(chipTimer);
                chipTimer = null;
            }
            memChip.textContent = text;
            memChip.classList.toggle('busy', state === 'busy');
            memChip.classList.toggle('err', state === 'err');
            memChip.classList.toggle('off', !state && !memoryApplyOn());
        }

        function makeEl(tag, className, text) {
            const node = document.createElement(tag);
            if (className) node.className = className;
            if (text != null) node.textContent = text;
            return node;
        }

        function memGroup(title, nodes, emptyText) {
            const box = makeEl('div', 'se-mem-group');
            box.appendChild(makeEl('div', 'se-mem-group-title', title));
            if (!nodes.length) box.appendChild(makeEl('div', 'se-mem-empty', emptyText));
            nodes.forEach(node => box.appendChild(node));
            return box;
        }

        function renderMemory() {
            const mem = getMemory();

            memMeta.textContent = mem.updatedAt
                ? '마지막 정리: ' + mem.updatedAt + ' · 지금까지 반영한 턴 ' + mem.processedTurns + '개'
                : '아직 정리된 기억이 없어요. ✨늘리기를 쓰거나 🧠 지금 정리를 눌러보세요.';

            memView.textContent = '';

            memView.appendChild(memGroup('👥 관계', mem.relationships.map(item => {
                const row = makeEl('div', 'se-mem-item');
                row.appendChild(makeEl('b', '', item.name));
                row.appendChild(document.createTextNode(' — ' + (item.relation || '관계 미정')));
                if (item.change) row.appendChild(makeEl('div', 'se-mem-sub', '↳ ' + item.change));
                return row;
            }), '아직 없어요'));

            memView.appendChild(memGroup(
                '🙋 내 캐릭터의 지금 상태',
                mem.userState.map(text => makeEl('div', 'se-mem-item', '• ' + text)),
                '기본 설정 그대로예요'
            ));

            memView.appendChild(memGroup('📌 해야 할 일', mem.todos.map(item => {
                const row = makeEl('label', 'se-mem-todo' + (item.done ? ' done' : ''));
                const box = document.createElement('input');
                box.type = 'checkbox';
                box.checked = item.done;
                box.addEventListener('change', () => {
                    const current = getMemory();
                    const target = current.todos.find(todo => memKey(todo.text) === memKey(item.text));
                    if (target) {
                        target.done = box.checked;
                        saveMemory(current);
                    }
                    renderMemory();
                });
                row.appendChild(box);
                row.appendChild(makeEl(
                    'span',
                    '',
                    item.text +
                        (item.from ? ' · ' + item.from : '') +
                        (item.due ? ' · 기한 ' + item.due : '')
                ));
                return row;
            }), '지금은 없어요'));

            const events = mem.events.slice().reverse();
            const shown = memShowAllEvents ? events : events.slice(0, 6);
            const eventBox = memGroup('📖 있었던 일 · 최근 순', shown.map(item => {
                const row = makeEl('div', 'se-mem-item');
                if (item.title) row.appendChild(makeEl('b', '', '[' + item.title + '] '));
                row.appendChild(document.createTextNode(item.summary));
                return row;
            }), '아직 없어요');

            if (events.length > 6) {
                const more = makeEl(
                    'button',
                    'se-mem-more',
                    memShowAllEvents ? '접기' : '더보기 (' + (events.length - 6) + '개 더)'
                );
                more.type = 'button';
                more.addEventListener('click', () => {
                    memShowAllEvents = !memShowAllEvents;
                    renderMemory();
                });
                eventBox.appendChild(more);
            }

            memView.appendChild(eventBox);

            if (!memoryBusy) setChip(memoryChipText(mem));
        }

        /* 설정 화면이 닫혀 있으면 상단 칩만 바꾸고, 기억 목록은 열 때 그린다. */
        refreshMemoryUI = () => {
            if (settings.classList.contains('show')) {
                renderMemory();
            } else if (!memoryBusy) {
                setChip(memoryChipText(getMemory()));
            }
        };

        function closeMemoryEditor() {
            memEditor.style.display = 'none';
            memView.style.display = '';
        }

        function startMemoryJob(mode, options, labels) {
            if (memoryBusy) {
                setInfo(memStatus, '이미 기억을 정리하는 중이에요.', true);
                return Promise.resolve(null);
            }

            saveKeys();
            saveSlots();
            if (modelSelect.value) GM_setValue(K_MODEL, modelSelect.value);
            closeMemoryEditor();

            if (labels.start) {
                setChip(labels.start, 'busy');
                setInfo(memStatus, labels.start, false);
            }

            return runMemoryUpdate(mode, options, (index, total) => {
                const text = labels.progress + ' (' + index + '/' + total + ')';
                setChip(text, 'busy');
                setInfo(memStatus, text, false);
            }).then(result => {
                refreshMemoryUI();
                if (result && result.cost) refreshCost(result.cost);
                return result;
            }).catch(error => {
                const info = error && error.info;
                if (info && info.cost) refreshCost(info.cost);
                const message = info && info.guardSkipped
                    ? '🧠 자동 정리 건너뜀 · 예전에 구글에 막힌 대화 구간이라 다시 안 보냈어요 (크레딧 아끼기)'
                    : info && info.guardCancelled
                        ? '🧠 기억 정리를 보내지 않았어요. 크레딧은 안 나갔어요.'
                        : '🧠 기억 정리 실패: ' + (error && error.message || error);
                setChip(message, 'err');
                setInfo(memStatus, message, true);
                chipTimer = setTimeout(() => setChip(memoryChipText(getMemory())), 6000);
                return null;
            });
        }

        function maybeAutoMemory() {
            if (!memAuto.checked || memoryBusy) return;
            /* 장기기억을 안 쓰는 중이면 정리할 필요도 없으니 크레딧을 아낀다. */
            if (!memoryApplyOn()) return;
            /* 무료 한도를 다 썼고 유료 키도 없으면 조용히 건너뛴다. */
            if (!canRequestGemini()) return;

            startMemoryJob('auto', null, {
                progress: '🧠 새 대화로 기억 정리 중…'
            }).then(result => {
                if (!result || result.skipped) return;
                setChip('✅ 기억 업데이트 · ' + memoryChipText(result.mem).replace('🧠 ', ''));
                setInfo(
                    memStatus,
                    '자동 정리 완료 ✅' + (result.cost ? '\n' + result.cost.message : ''),
                    false
                );
                chipTimer = setTimeout(() => setChip(memoryChipText(getMemory())), 5000);
            });
        }

        memChip.addEventListener('click', () => {
            settings.classList.add('show');
            body.classList.add('hide');
            memSection.open = true;
            renderMemory();

            requestAnimationFrame(() => {
                if (memSection.scrollIntoView) memSection.scrollIntoView({ block: 'start' });
                if (!isSoftKeyboardOpen()) clampElementToViewport(panel, null, true);
            });
        });

        $('#se-mem-now').addEventListener('click', () => {
            startMemoryJob('manual', null, {
                start: '🧠 새 대화를 불러오는 중…',
                progress: '🧠 기억 정리 중…'
            }).then(result => {
                if (!result) return;
                if (result.skipped) {
                    setInfo(memStatus, '새로 정리할 대화가 없어요 🙂', false);
                } else {
                    setInfo(
                        memStatus,
                        '정리 완료 ✅ (Gemini ' + result.chunks + '번 호출)' +
                            (result.cost ? '\n' + result.cost.message : ''),
                        false
                    );
                }
            });
        });

        $('#se-mem-rebuild').addEventListener('click', () => {
            const turns = Math.max(0, parseInt(memRebuildTurns.value, 10) || 0);
            const ok = window.confirm(
                (turns ? '최근 ' + turns + '턴' : '이 채팅방 전체 대화') +
                '으로 장기기억을 처음부터 다시 만들까요?\n\n' +
                '· ' + MEM_CHUNK_TURNS + '턴마다 Gemini를 한 번씩 불러요 (100턴이면 약 7번).\n' +
                '· 지금 기억(직접 편집한 내용 포함)은 새로 만든 기억으로 바뀌어요.'
            );
            if (!ok) return;

            startMemoryJob('rebuild', { turns }, {
                start: '📚 대화를 불러오는 중…',
                progress: '📚 다시 만드는 중…'
            }).then(result => {
                if (!result) return;
                if (result.skipped) {
                    setInfo(memStatus, '불러올 대화가 없어요.', true);
                } else {
                    setInfo(
                        memStatus,
                        '다시 만들기 완료 ✅ (Gemini ' + result.chunks + '번 호출)' +
                            (result.cost ? '\n' + result.cost.message : ''),
                        false
                    );
                }
            });
        });

        $('#se-mem-edit-btn').addEventListener('click', () => {
            if (memEditor.style.display === 'none') {
                memText.value = memoryToEditText(getMemory());
                memEditor.style.display = 'block';
                memView.style.display = 'none';
            } else {
                closeMemoryEditor();
            }
        });

        $('#se-mem-edit-save').addEventListener('click', () => {
            if (memoryBusy) {
                setInfo(memStatus, '기억 정리가 끝난 뒤에 저장해 주세요.', true);
                return;
            }
            saveMemory(editTextToMemory(memText.value, getMemory()));
            closeMemoryEditor();
            renderMemory();
            setInfo(memStatus, '편집한 기억을 저장했어요 💾', false);
        });

        $('#se-mem-edit-cancel').addEventListener('click', closeMemoryEditor);

        $('#se-mem-clear').addEventListener('click', () => {
            if (memoryBusy) {
                setInfo(memStatus, '기억 정리가 끝난 뒤에 지워 주세요.', true);
                return;
            }
            if (!window.confirm('이 채팅방의 장기기억(관계·상태·할 일·있었던 일)을 모두 지울까요?')) return;
            clearMemory();
            closeMemoryEditor();
            renderMemory();
            setInfo(memStatus, '이 채팅방 기억을 지웠어요 🗑️', false);
        });

        refreshMemoryUI();

        /* =========================
         * 긴 글 나눠 보내기 UI
         * ========================= */
        const splitOnBox = $('#se-split-on');
        const splitMaxInput = $('#se-split-max');

        splitOnBox.checked = splitSendOn();
        splitMaxInput.value = clamp(
            parseInt(GM_getValue(K_SPLIT_MAX, SPLIT_DEFAULT_MAX), 10) || SPLIT_DEFAULT_MAX,
            SPLIT_LIMIT_MIN,
            SPLIT_LIMIT_MAX
        );

        function saveSplitSettings() {
            const max = clamp(
                parseInt(splitMaxInput.value, 10) || SPLIT_DEFAULT_MAX,
                SPLIT_LIMIT_MIN,
                SPLIT_LIMIT_MAX
            );

            splitMaxInput.value = max;
            GM_setValue(K_SPLIT_ON, splitOnBox.checked);
            GM_setValue(K_SPLIT_MAX, max);
            refreshInsertButton();
        }

        splitOnBox.addEventListener('change', saveSplitSettings);
        splitMaxInput.addEventListener('change', saveSplitSettings);

        function planSplitParts(text) {
            return splitSendOn() ? splitForChat(text, getSplitLimit()) : [text];
        }

        function refreshInsertButton() {
            if (splitJob) {
                insertButton.textContent = '⏹ 나눠 보내기 멈추기';
                return;
            }

            if (splitPending) {
                insertButton.textContent =
                    '✂️ 남은 조각 이어 보내기 (' +
                    (splitPending.next + 1) + '/' + splitPending.parts.length + ')';
                return;
            }

            const parts = lastResult ? planSplitParts(lastResult) : [];

            insertButton.textContent = parts.length > 1
                ? '✂️ ' + parts.length + '번에 나눠 보내기 (' +
                    lastResult.length.toLocaleString('ko-KR') + '자)'
                : '💬 채팅창에 바로 넣기';
        }

        /* 나눠 보내는 동안에는 ✨ 버튼에 1/3 같은 진행 상황을 보여 준다. */
        function setFabBadge(text) {
            fab.textContent = text || '✨';
            fab.style.fontSize = text ? '15px' : '';
            fab.style.fontWeight = text ? '800' : '';
        }

        /* 진행 안내는 3초 뒤에 지워지지 않게 그대로 둔다. */
        function holdStatus(message) {
            if (statusTimer) {
                clearTimeout(statusTimer);
                statusTimer = null;
            }
            status.textContent = message || '';
            status.classList.remove('err');
        }

        function startSplitSend(parts, startIndex) {
            const job = { cancelled: false };
            const total = parts.length;

            splitJob = job;
            splitPending = null;
            refreshInsertButton();

            /* 채팅이 보이게 창을 접고, 진행 상황은 ✨ 버튼에 표시한다. */
            panel.style.display = 'none';
            GM_setValue(K_OPEN, false);

            sendPartsToChat(parts, startIndex, job, (index, phase) => {
                const label = (index + 1) + '/' + total;

                setFabBadge(label);
                holdStatus(phase === 'wait'
                    ? '✂️ ' + label + ' 보냈어요 · 상대 답장이 끝나길 기다리는 중…'
                    : '✂️ ' + label + ' 보내는 중…');
            }).then(() => {
                splitJob = null;
                setFabBadge('');
                dialogue.value = '';
                action.value = '';
                fitInputBoxes();
                refreshInsertButton();
                flash('✂️ ' + total + '조각으로 나눠서 모두 보냈어요 ✅');
            }).catch(error => {
                splitJob = null;
                setFabBadge('');

                const next = error && Number.isFinite(error.nextIndex)
                    ? error.nextIndex
                    : startIndex;

                splitPending = next < total ? { parts, next } : null;
                refreshInsertButton();

                /* 왜 멈췄는지 볼 수 있게 창을 다시 연다. */
                panel.style.display = 'flex';
                GM_setValue(K_OPEN, true);
                requestAnimationFrame(() => {
                    if (!isSoftKeyboardOpen()) clampElementToViewport(panel, K_POS, true);
                });

                if (error && error.cancelled) {
                    flash(splitPending
                        ? '⏹ 멈췄어요. 남은 조각은 아래 버튼으로 이어 보낼 수 있어요.'
                        : '⏹ 멈췄어요.');
                } else {
                    flash('✂️ ' + (error && error.message || error), true);
                }
            });
        }

        /* 문장 생성 */
        function renderResult(text) {
            if (editing) setEditing(false);
            lastResult = text;
            splitPending = null;
            output.textContent = text;
            output.classList.add('show');
            insertButton.classList.add('show');
            resultButtons.classList.add('show');
            refreshInsertButton();

            requestAnimationFrame(() => {
                if (!isSoftKeyboardOpen()) {
                    clampElementToViewport(panel, null, true);
                }
            });

            /* 결과를 보여준 뒤, 새 대화가 충분히 쌓였으면 장기기억을 정리한다. */
            setTimeout(maybeAutoMemory, 300);
        }

        /* 2000자 이상이면 한 번 줄여 달라고 하고, 그래도 넘치면 문장 끝에서 잘라 맞춘다.
         * onDone(글, 줄이기 요청의 비용, 안내 문구) */
        function fitOutput(text, onDone) {
            if (text.length <= OUTPUT_MAX) {
                onDone(text, null, '');
                return;
            }

            flash('📏 ' + text.length.toLocaleString('ko-KR') + '자가 나와서 2000자 미만으로 줄이는 중…');
            const prompt = buildShortenPrompt(text);

            requestGemini(
                prompt.system,
                prompt.user,
                '2000자 미만으로 줄이기',
                (short, cost) => {
                    onDone(
                        trimToLimit(normalizeRoleplayItalics(short) || text, OUTPUT_MAX),
                        cost,
                        '📏 2000자 미만으로 줄였어요.'
                    );
                },
                (error, info) => {
                    onDone(
                        trimToLimit(text, OUTPUT_MAX),
                        info && info.cost,
                        '📏 줄이기 요청이 안 돼서 2000자 미만이 되게 뒷부분을 잘랐어요.'
                    );
                },
                { onNotice: message => flash(message), repeatGuard: 'skip' }
            );
        }

        let runBusy = false;

        /* reroll: 🔄 다시 뽑기에서 이유를 적었을 때만 { feedback, previous } */
        async function run(reroll) {
            const d = dialogue.value;
            const a = action.value;

            if (!d.trim() && !a.trim()) {
                flash('대사나 행동 중 하나는 입력해 주세요.', true);
                return;
            }
            if (runBusy) return;
            if (splitJob) {
                flash('✂️ 나눠 보내는 중이에요. 먼저 ⏹ 멈추기를 눌러 주세요.', true);
                return;
            }
            runBusy = true;

            /* 방을 막 옮긴 직후라도 지금 방의 NPC가 들어가게 한다. */
            syncNpcRoom();
            saveKeys();
            GM_setValue(K_MODEL, modelSelect.value);
            saveSlots();

            goButton.disabled = true;
            if (editing) setEditing(false);
            rerollBox.classList.remove('show');
            /* 새로 늘릴 때는 지난 피드백을 비운다. 다시 뽑기끼리는 남겨 둬서 이어 고칠 수 있다. */
            if (!reroll) rerollFeedback.value = '';
            output.classList.remove('show');
            insertButton.classList.remove('show');
            resultButtons.classList.remove('show');
            flash('최신 대화 불러오는 중… 📥');

            /* 대화는 여기서 딱 한 번만 불러오고, 맥락과 직전 장면이 같은 결과를 공유한다. */
            const n = clamp(parseInt(ctxN.value, 10) || 6, 1, CTX_MAX_TURNS);
            let loaded;

            try {
                loaded = await loadRecentChat(n);
            } catch (error) {
                runBusy = false;
                goButton.disabled = false;
                flash('대화를 불러오지 못했어요: ' + (error && error.message || error), true);
                return;
            }

            const context = loaded.context;
            const latestSnapshot = loaded.snapshot || {
                text: '', nearby: '', source: '판별 실패', role: 'unknown', id: '', turnNumber: null
            };
            const memoryBlock = memoryApplyOn()
                ? memoryToPrompt(getMemory(), latestSnapshot.text)
                : '';
            const sceneFocus = extractSceneFocus(latestSnapshot.text);
            const prompt = buildPrompt(d, a, context, latestSnapshot, memoryBlock);

            /* 다시 뽑는 이유를 적었으면 이전 결과와 함께 요청 끝에 붙인다. */
            if (reroll && reroll.feedback) {
                prompt.user += '\n\n' + buildRerollNote(reroll.previous, reroll.feedback);
            }

            /* 막힘 판정용 지문: 입력한 대사·행동을 뺀 나머지(대화·기억·설정)만으로 만든다.
             * 같은 대화·기억으로 막힌 뒤 입력만 바꿔 다시 눌러도 한 번 물어보게 하기 위해서다. */
            const probe = buildPrompt('', '', context, latestSnapshot, memoryBlock);
            const guardKey = textFingerprint(probe.system + '\u0000' + probe.user);

            /* 아래 요청 콜백에서 버튼을 다시 켤 때 진행 중 표시도 함께 푼다. */
            const releaseButton = () => {
                runBusy = false;
                goButton.disabled = false;
            };

            const finish = (text, costInfo, message, error) => {
                fitOutput(text, (fitted, fitCost, fitMessage) => {
                    renderResult(fitted);
                    refreshCost(fitCost || costInfo);
                    releaseButton();
                    flash([message, fitMessage, fitCost && fitCost.message].filter(Boolean).join('\n'), error);
                });
            };

            flash(reroll && reroll.feedback
                ? '피드백을 반영해서 다시 쓰는 중… ✍️'
                : '늘리는 중… ✍️');

            requestGemini(
                prompt.system,
                prompt.user,
                reroll && reroll.feedback ? '문장 부풀리기 · 피드백 다시 뽑기' : '문장 부풀리기',
                (text, costInfo) => {
                    const formattedText = normalizeRoleplayItalics(text);

                    if (
                        latestSnapshot.text &&
                        !isContextGroundedOutput(formattedText, sceneFocus)
                    ) {
                        flash('문맥과 동떨어진 일반론을 감지해 자동으로 다시 맞추는 중…');

                        const repairUser = [
                            prompt.user,
                            '',
                            '[재교정 요청]',
                            '아래 첫 출력은 어느 장면에도 붙일 수 있는 범용 복종문에 치우쳤다.',
                            '첫 출력: ' + formattedText,
                            '직전 장면의 최근 흐름: ' + (sceneFocus.tail || latestSnapshot.text || '(없음)'),
                            '장면 전체 참고 단서: ' + (sceneFocus.keywords.join(', ') || '(없음)'),
                            '마지막 문장 하나를 복창하지 말고 직전 장면 전체의 사건·감정·관계 변화 중 가장 자연스러운 지점에 반응하는 본문으로 다시 작성해.'
                        ].join('\n');

                        requestGemini(
                            prompt.system,
                            repairUser,
                            '문장 부풀리기 자동 재교정',
                            (repaired, repairCost) => {
                                finish(
                                    normalizeRoleplayItalics(repaired),
                                    repairCost || costInfo,
                                    repairCost
                                        ? '문맥에 맞게 자동 재교정했어요.\n' + repairCost.message
                                        : '문맥에 맞게 자동 재교정했어요.'
                                );
                            },
                            error => {
                                finish(
                                    formattedText,
                                    costInfo,
                                    '자동 재교정은 실패했지만 첫 결과를 표시했어요: ' + error,
                                    true
                                );
                            },
                            { onNotice: message => flash(message) }
                        );
                        return;
                    }

                    finish(formattedText, costInfo, costInfo ? costInfo.message : '');
                },
                (error, info) => {
                    releaseButton();
                    if (info && info.cost) refreshCost(info.cost);
                    flash(error, !(info && info.guardCancelled));
                },
                { onNotice: message => flash(message), guardKey, repeatGuard: 'confirm' }
            );
        }

        goButton.addEventListener('click', () => run());

        /* =========================
         * 대사 · 행동 칸 자동 높이
         * - 쓰는 중에 글이 넘치면 그만큼 늘린다(손으로 늘린 크기는 줄이지 않는다).
         * - 글을 한꺼번에 바꾸거나 지웠을 때는 내용에 맞춰 다시 잡는다.
         * ========================= */
        function inputBoxCap(box) {
            return Math.round(getViewport().height * (box === action ? 0.4 : 0.3));
        }

        function growInputBox(box) {
            if (!box.offsetParent) return;
            if (box.scrollHeight <= box.clientHeight + 1) return;

            const next = Math.min(box.scrollHeight + 2, inputBoxCap(box));
            if (next > box.offsetHeight) box.style.height = next + 'px';
        }

        function fitInputBox(box) {
            /* 먼저 기본 크기로 돌리고, 내용이 넘칠 때만 늘린다. */
            box.style.height = '';
            if (box.value) growInputBox(box);
        }

        function fitInputBoxes() {
            fitInputBox(dialogue);
            fitInputBox(action);
        }

        [dialogue, action].forEach(box => {
            let queued = false;

            /* 글자마다 높이를 재지 않고 프레임당 한 번만 잰다. */
            box.addEventListener('input', () => {
                if (queued) return;
                queued = true;

                requestAnimationFrame(() => {
                    queued = false;
                    growInputBox(box);
                });
            });
        });

        /* =========================
         * ⚡ 자주 쓰는 말 버튼
         * 마지막으로 쓰던 칸(대사 · 행동 · 결과 수정 칸)에 넣는다. 없으면 행동 칸.
         * ========================= */
        const quickRow = $('#se-quick');
        let quickTarget = action;

        [dialogue, action, outputEdit].forEach(box => {
            box.addEventListener('focus', () => {
                quickTarget = box;
            });
        });

        function insertQuickText(text) {
            /* 결과 수정 칸은 고치는 중일 때만 대상이 된다. */
            const target = quickTarget === outputEdit && !editing ? action : quickTarget;
            const value = target.value;
            let start = value.length;
            let end = value.length;
            let piece = text;

            if (
                document.activeElement === target &&
                Number.isFinite(target.selectionStart)
            ) {
                /* 쓰던 중이면 커서 자리에 넣는다. */
                start = target.selectionStart;
                end = Number.isFinite(target.selectionEnd) ? target.selectionEnd : start;
            } else if (value && !/\s$/.test(value)) {
                /* 맨 뒤에 붙일 때는 앞 글과 한 칸 띈다. */
                piece = ' ' + text;
            }

            /* 지운 뒤 새로 넣는 글이니 되돌리기는 끝낸다. */
            if (clearedBackup) endClearUndo();

            target.value = value.slice(0, start) + piece + value.slice(end);

            const caret = start + piece.length;
            try {
                target.setSelectionRange(caret, caret);
            } catch (_) {}

            /* 결과 수정 칸은 input 신호를 받아야 고친 내용이 반영된다. */
            if (target === outputEdit) {
                target.dispatchEvent(new Event('input', { bubbles: true }));
            } else {
                growInputBox(target);
            }

            const where = target === dialogue
                ? '💬 대사'
                : target === outputEdit ? '✏️ 결과 수정' : '🎬 행동';
            flash('⚡ ' + where + ' 칸에 "' + text.trim() + '" 넣었어요');
        }

        /* 버튼을 눌러도 쓰던 칸의 커서와 키보드가 그대로 있게 한다. */
        ['pointerdown', 'mousedown'].forEach(type => {
            quickRow.addEventListener(type, event => {
                if (event.target.closest('button')) event.preventDefault();
            });
        });

        quickRow.addEventListener('click', event => {
            const button = event.target.closest('button');
            if (!button || !button.dataset.text) return;
            insertQuickText(button.dataset.text);
        });

        /* =========================
         * 🧹 싹 지우기 (대사 · 행동 칸)
         * 지운 직후 6초 동안은 같은 버튼이 ↩️ 되돌리기가 된다.
         * ========================= */
        const clearButton = $('#se-clear-inputs');
        let clearedBackup = null;
        let clearUndoTimer = null;

        function endClearUndo() {
            if (clearUndoTimer) {
                clearTimeout(clearUndoTimer);
                clearUndoTimer = null;
            }
            clearedBackup = null;
            clearButton.textContent = '🧹';
            clearButton.classList.remove('undo');
        }

        clearButton.addEventListener('click', () => {
            if (clearedBackup) {
                dialogue.value = clearedBackup.dialogue;
                action.value = clearedBackup.action;
                fitInputBoxes();
                endClearUndo();
                flash('↩️ 지운 글을 되돌렸어요.');
                return;
            }

            if (!dialogue.value && !action.value) {
                flash('지울 글이 없어요 🙂');
                return;
            }

            clearedBackup = { dialogue: dialogue.value, action: action.value };
            dialogue.value = '';
            action.value = '';
            fitInputBoxes();

            clearButton.textContent = '↩️';
            clearButton.classList.add('undo');
            clearUndoTimer = setTimeout(endClearUndo, 6000);
            flash('🧹 대사·행동 칸을 비웠어요. 잘못 눌렀으면 ↩️ 를 누르면 되돌려요.');
        });

        /* 지운 뒤 새로 쓰기 시작하면 되돌리기는 끝낸다(새 글을 덮어쓰지 않게). */
        [dialogue, action].forEach(box => {
            box.addEventListener('input', () => {
                if (clearedBackup) endClearUndo();
            });
        });

        /* =========================
         * ✏️ 결과 직접 수정
         * 고치는 대로 lastResult에 반영되므로 따로 저장을 누를 필요가 없다.
         * ========================= */
        function setEditing(on) {
            editing = !!on;

            if (editing) {
                outputEdit.value = lastResult;
                output.classList.remove('show');
                outputEdit.classList.add('show');

                /* 내용 길이에 맞춰 칸 높이를 잡는다(화면의 38%까지). */
                outputEdit.style.height = 'auto';
                outputEdit.style.height = Math.min(
                    outputEdit.scrollHeight + 2,
                    Math.round(getViewport().height * 0.38)
                ) + 'px';

                editButton.textContent = '✅ 수정 끝';
            } else {
                if (editRefreshTimer) {
                    clearTimeout(editRefreshTimer);
                    editRefreshTimer = null;
                    refreshInsertButton();
                }

                outputEdit.classList.remove('show');
                output.textContent = lastResult;
                output.classList.toggle('show', resultButtons.classList.contains('show'));
                editButton.textContent = '✏️ 수정';
            }

            requestAnimationFrame(() => {
                if (!isSoftKeyboardOpen()) clampElementToViewport(panel, null, true);
            });
        }

        outputEdit.addEventListener('input', () => {
            if (outputEdit.value === lastResult) return;

            lastResult = outputEdit.value;
            /* 글이 바뀌었으니 멈춰 둔 나눠 보내기는 처음부터 다시 계산한다. */
            splitPending = null;

            /* 글자마다 조각 수를 다시 세지 않고, 손을 멈추면 한 번만 센다. */
            if (editRefreshTimer) clearTimeout(editRefreshTimer);
            editRefreshTimer = setTimeout(() => {
                editRefreshTimer = null;
                refreshInsertButton();
            }, 400);
        });

        editButton.addEventListener('click', () => {
            if (splitJob) {
                flash('✂️ 나눠 보내는 중에는 수정할 수 없어요. 먼저 ⏹ 멈추기를 눌러 주세요.', true);
                return;
            }
            if (!editing && !lastResult) return;

            setEditing(!editing);
            flash(editing
                ? '✏️ 결과를 직접 고쳐 보세요. 고친 그대로 채팅창에 들어가요.'
                : '✅ 고친 내용을 반영했어요.');
        });

        /* =========================
         * 🔄 다시 뽑기 + 피드백
         * ========================= */
        function showRerollBox(show) {
            rerollBox.classList.toggle('show', !!show);

            requestAnimationFrame(() => {
                if (show && rerollBox.scrollIntoView) {
                    rerollBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                }
                if (!isSoftKeyboardOpen()) clampElementToViewport(panel, null, true);
            });
        }

        function runReroll() {
            const feedback = rerollFeedback.value.trim();
            /* 직접 고친 글이 있으면 그 글이 "이전 결과"로 들어간다. */
            run(feedback ? { feedback, previous: lastResult } : null);
        }

        $('#se-retry').addEventListener('click', () => {
            if (splitJob) {
                flash('✂️ 나눠 보내는 중이에요. 먼저 ⏹ 멈추기를 눌러 주세요.', true);
                return;
            }
            showRerollBox(!rerollBox.classList.contains('show'));
        });

        $('#se-reroll-go').addEventListener('click', runReroll);
        $('#se-reroll-cancel').addEventListener('click', () => showRerollBox(false));

        rerollFeedback.addEventListener('keydown', event => {
            if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault();
                runReroll();
            }
        });

        [dialogue, action].forEach(ta => {
            ta.addEventListener('keydown', event => {
                if (
                    (event.ctrlKey || event.metaKey) &&
                    event.key === 'Enter'
                ) {
                    event.preventDefault();
                    run();
                }
            });
        });

        $('#se-copy').addEventListener('click', () => {
            if (!lastResult) return;

            copyToClipboard(lastResult)
                .then(() => flash('복사 완료 📋'))
                .catch(() => flash('복사 실패 😢', true));
        });

        insertButton.addEventListener('click', () => {
            /* 나눠 보내는 중에 누르면 멈춘다. */
            if (splitJob) {
                splitJob.cancelled = true;
                holdStatus('⏹ 멈추는 중…');
                return;
            }

            /* 고치던 중이면 고친 글 그대로 보낸다. */
            if (editing) setEditing(false);

            /* 멈췄던 나눠 보내기를 이어서 한다. */
            if (splitPending) {
                startSplitSend(splitPending.parts, splitPending.next);
                return;
            }

            if (!lastResult) return;

            /* 한 번에 보낼 수 있는 글자 수를 넘으면 나눠서 차례로 보낸다. */
            const parts = planSplitParts(lastResult);
            if (parts.length > 1) {
                startSplitSend(parts, 0);
                return;
            }

            if (insertIntoChat(lastResult)) {
                dialogue.value = '';
                action.value = '';
                fitInputBoxes();
                panel.style.display = 'none';
                GM_setValue(K_OPEN, false);
            } else {
                copyToClipboard(lastResult)
                    .then(() => {
                        flash(
                            '채팅창을 못 찾아 결과를 복사했어요.',
                            true
                        );
                    })
                    .catch(() => {
                        flash('채팅창을 찾지 못했어요.', true);
                    });
            }
        });

        /* 드래그 */
        makeDraggable(
            panel,
            $('#se-head'),
            K_POS,
            true
        );

        makeDraggable(
            fab,
            fab,
            K_FABPOS,
            false,
            togglePanel
        );

        /* 모바일 화면 변화 복구
         * 스크롤하면 주소창이 접혔다 펴지며 resize가 연달아 온다.
         * 멈춘 뒤 한 번만 처리하고, 화면 크기가 그대로면 아예 건너뛴다.
         * 키보드가 열린 동안에는 건드리지 않는다. */
        let repairTimer = null;
        let lastRepairWidth = 0;
        let lastRepairHeight = 0;

        const repair = force => {
            if (repairTimer) clearTimeout(repairTimer);

            repairTimer = setTimeout(() => {
                repairTimer = null;

                requestAnimationFrame(() => {
                    if (isSoftKeyboardOpen()) return;

                    const viewport = getViewport();
                    const same =
                        Math.abs(viewport.width - lastRepairWidth) < 2 &&
                        Math.abs(viewport.height - lastRepairHeight) < 2;

                    if (same && force !== true) return;

                    lastRepairWidth = viewport.width;
                    lastRepairHeight = viewport.height;

                    clampElementToViewport(fab, null, false);
                    if (panel.style.display !== 'none') {
                        clampElementToViewport(panel, null, true);
                    }
                });
            }, 150);
        };

        window.addEventListener('resize', repair, { passive: true });
        window.addEventListener('orientationchange', () => {
            setTimeout(() => {
                if (!isSoftKeyboardOpen()) {
                    stableViewportHeight = window.visualViewport
                        ? window.visualViewport.height
                        : window.innerHeight;

                    repair(true);
                }
            }, 350);
        }, { passive: true });

        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', repair, { passive: true });
        }

        [0, 600, 2500].forEach(delay => {
            setTimeout(() => repair(true), delay);
        });
    }

    /* =========================
     * 시작
     * ========================= */
    function init() {
        if (document.getElementById(PANEL_ID)) return;

        cleanupLegacyStorage();
        injectStyle();
        buildUI();
        scheduleStoryBootstrap(2500);

        routeTimer = setInterval(() => {
            if (location.href !== lastUrl) {
                lastUrl = location.href;
                lastCtxSaveSig = '';
                scheduleStoryBootstrap(1500);
                setTimeout(() => {
                    if (typeof refreshMemoryUI === 'function') refreshMemoryUI();
                    if (typeof refreshNpcUI === 'function') refreshNpcUI();
                }, 400);
                setTimeout(() => {
                    const panel = document.getElementById(PANEL_ID);
                    const fab = document.getElementById(FAB_ID);

                    if (isSoftKeyboardOpen()) return;

                    clampElementToViewport(fab, null, false);
                    if (panel && panel.style.display !== 'none') {
                        clampElementToViewport(panel, null, true);
                    }
                }, 500);
            }
        }, 1600);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})();
