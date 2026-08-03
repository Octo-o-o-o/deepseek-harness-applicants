/**
 * 在已登录的 X 网页控制台运行（Chrome DevTools → Console）。
 * 打开：https://x.com/tianyi/status/2083519855203078320
 *
 * 策略：
 * 1) 优先用页面已有的授权头，对 SearchTimeline 做 conversation_id 翻页；
 * 2) 若 GraphQL query id 失效，回退为滚动页面 + 从 DOM 收集（可能不全）。
 *
 * 成功后自动下载 deepseek-harness-replies-*.json
 */
(async () => {
  const CONVERSATION_ID = "2083519855203078320";
  const FOCAL = CONVERSATION_ID;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function download(filename, text) {
    const blob = new Blob([text], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function ct0() {
    const m = document.cookie.match(/(?:^|;\s*)ct0=([^;]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  }

  // 从性能日志/页面里尽量找 bearer（X web 公共 bearer 相对固定，也可硬编码）
  const BEARER =
    "AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA";

  const csrf = ct0();
  if (!csrf) {
    console.error(
      "[export] 未找到 ct0 cookie。请确认已登录 x.com 后刷新页面再运行。"
    );
    return;
  }

  const headers = {
    authorization: `Bearer ${BEARER}`,
    "x-csrf-token": csrf,
    "x-twitter-auth-type": "OAuth2Session",
    "x-twitter-active-user": "yes",
    "x-twitter-client-language": "en",
    "content-type": "application/json",
  };

  // 多个历史上用过的 SearchTimeline query id（前端常改，按序尝试）
  const SEARCH_QUERY_IDS = [
    "nK1dw4oV3k4w5TdtcAdSww",
    "gkjsKepM6gl_DmgsBcGDTQ",
    "4fpce99BVE42Wex5leG8HA",
    "lZ0GCEojmtQfiUQa5oJSEw",
  ];

  const features = {
    rweb_tipjar_consumption_enabled: true,
    responsive_web_graphql_exclude_directive_enabled: true,
    verified_phone_label_enabled: false,
    creator_subscriptions_tweet_preview_api_enabled: true,
    responsive_web_graphql_timeline_navigation_enabled: true,
    responsive_web_graphql_skip_user_profile_image_extensions_enabled: false,
    communities_web_enable_tweet_community_results_fetch: true,
    c9s_tweet_anatomy_moderator_badge_enabled: true,
    articles_preview_enabled: true,
    responsive_web_edit_tweet_api_enabled: true,
    graphql_is_translatable_rweb_tweet_is_translatable_enabled: true,
    view_counts_everywhere_api_enabled: true,
    longform_notetweets_consumption_enabled: true,
    responsive_web_twitter_article_tweet_consumption_enabled: true,
    tweet_awards_web_tipping_enabled: false,
    creator_subscriptions_quote_tweet_preview_enabled: false,
    freedom_of_speech_not_reach_fetch_enabled: true,
    standardized_nudges_misinfo: true,
    tweet_with_visibility_results_prefer_gql_limited_actions_policy_enabled: true,
    rweb_video_timestamps_enabled: true,
    longform_notetweets_rich_text_read_enabled: true,
    longform_notetweets_inline_media_enabled: true,
    responsive_web_enhance_cards_enabled: false,
  };

  function extractFromInstructions(instructions, outMap) {
    if (!Array.isArray(instructions)) return null;
    let nextCursor = null;
    for (const ins of instructions) {
      if (ins.type === "TimelineAddEntries" && Array.isArray(ins.entries)) {
        for (const ent of ins.entries) {
          const eid = ent.entryId || "";
          if (eid.startsWith("cursor-bottom") || eid.startsWith("cursor-showmore")) {
            const v = ent.content?.value || ent.content?.itemContent?.value;
            if (v) nextCursor = v;
          }
          const tr =
            ent.content?.itemContent?.tweet_results?.result ||
            ent.content?.content?.tweetResult?.result ||
            ent.content?.itemContent?.tweetResult?.result;
          const tweet = tr?.tweet || tr;
          if (!tweet || tweet.__typename === "TweetTombstone") continue;
          const legacy = tweet.legacy || tweet;
          const user =
            tweet.core?.user_results?.result?.legacy ||
            tweet.core?.user_results?.result ||
            {};
          const id = String(legacy.id_str || tweet.rest_id || "");
          if (!id) continue;
          // 只要本 conversation
          if (
            legacy.conversation_id_str &&
            legacy.conversation_id_str !== CONVERSATION_ID
          )
            continue;
          const note =
            tweet.note_tweet?.note_tweet_results?.result?.text || null;
          const text = note || legacy.full_text || legacy.text || "";
          const username =
            user.screen_name ||
            tweet.core?.user_results?.result?.core?.screen_name ||
            "";
          if (!username) continue;
          // 跳过主帖自身
          if (id === FOCAL) continue;
          outMap.set(id, {
            id,
            username,
            name: user.name || null,
            text,
            created_at: legacy.created_at
              ? new Date(legacy.created_at).toISOString()
              : null,
            likes: legacy.favorite_count ?? null,
            views: tweet.views?.count ? Number(tweet.views.count) : null,
          });
        }
      }
      if (ins.type === "TimelineReplaceEntry") {
        const ent = ins.entry;
        const eid = ent?.entryId || "";
        if (eid.startsWith("cursor-bottom")) {
          nextCursor = ent.content?.value || nextCursor;
        }
      }
    }
    return nextCursor;
  }

  async function trySearchTimeline(queryId) {
    const map = new Map();
    let cursor = null;
    let pages = 0;
    const maxPages = 200;

    while (pages < maxPages) {
      const variables = {
        rawQuery: `conversation_id:${CONVERSATION_ID}`,
        count: 20,
        querySource: "typed_query",
        product: "Latest",
      };
      if (cursor) variables.cursor = cursor;

      const url =
        `https://x.com/i/api/graphql/${queryId}/SearchTimeline?` +
        new URLSearchParams({
          variables: JSON.stringify(variables),
          features: JSON.stringify(features),
        });

      const res = await fetch(url, {
        method: "GET",
        headers,
        credentials: "include",
      });
      if (!res.ok) {
        const t = await res.text();
        throw new Error(`HTTP ${res.status} ${t.slice(0, 200)}`);
      }
      const json = await res.json();
      const instructions =
        json?.data?.search_by_raw_query?.search_timeline?.timeline
          ?.instructions ||
        json?.data?.search_by_raw_query?.search_timeline?.instructions ||
        [];
      const before = map.size;
      const next = extractFromInstructions(instructions, map);
      pages++;
      console.log(
        `[export] queryId=${queryId} page=${pages} total=${map.size} (+${map.size - before}) cursor=${next ? "yes" : "no"}`
      );
      if (!next || map.size === before) break;
      cursor = next;
      await sleep(800); // 放缓，降低限流
    }
    return map;
  }

  // --- DOM fallback ---
  async function domScrollCollect() {
    const map = new Map();
    console.log("[export] GraphQL 失败，回退 DOM 滚动采集（可能不全）…");
    for (let i = 0; i < 80; i++) {
      document.querySelectorAll('article[data-testid="tweet"]').forEach((art) => {
        const time = art.querySelector("time");
        const link = art.querySelector('a[href*="/status/"]');
        const href = link?.getAttribute("href") || "";
        const m = href.match(/\/([^/]+)\/status\/(\d+)/);
        if (!m) return;
        const username = m[1];
        const id = m[2];
        if (id === FOCAL) return;
        const textEl =
          art.querySelector('[data-testid="tweetText"]') || art;
        const text = (textEl.innerText || "").trim();
        map.set(id, {
          id,
          username,
          name: null,
          text,
          created_at: time?.dateTime || null,
        });
      });
      window.scrollTo(0, document.body.scrollHeight);
      await sleep(1200);
      console.log(`[export] DOM scroll ${i + 1} total=${map.size}`);
    }
    return map;
  }

  let map = null;
  let used = null;
  for (const qid of SEARCH_QUERY_IDS) {
    try {
      map = await trySearchTimeline(qid);
      if (map.size > 0) {
        used = `SearchTimeline:${qid}`;
        break;
      }
    } catch (e) {
      console.warn(`[export] queryId ${qid} failed:`, e.message || e);
    }
  }
  if (!map || map.size === 0) {
    map = await domScrollCollect();
    used = "DOM-scroll-fallback";
  }

  const replies = [...map.values()].sort((a, b) =>
    a.id < b.id ? -1 : a.id > b.id ? 1 : 0
  );
  const out = {
    conversation_id: CONVERSATION_ID,
    source_post: `https://x.com/tianyi/status/${FOCAL}`,
    exported_at: new Date().toISOString(),
    method: used,
    count: replies.length,
    replies,
  };

  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const filename = `deepseek-harness-replies-${stamp}.json`;
  download(filename, JSON.stringify(out, null, 2));
  console.log(
    `[export] 完成 count=${replies.length} method=${used} → 已下载 ${filename}`
  );
  console.log(
    "[export] 请把文件复制到仓库 raw-data/x/replies-import.json 后告诉 agent「已放好」。"
  );
  return out;
})();
