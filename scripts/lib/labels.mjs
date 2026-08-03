/**
 * 中文展示标签（仅用于渲染文档/页面；JSON 数据层保留英文枚举值）。
 */

export const INTENT_LABELS = {
  strong_application: "强报名",
  application: "报名",
  profile_only: "仅主页",
  interest_only: "仅兴趣",
  noise_or_comment: "灌水/评论",
  bot: "机器人",
  unknown: "未知",
};

export const IDENTITY_LABELS = {
  explicit: "显式",
  mapped: "来源映射",
  unconfirmed: "未确认",
  bot: "机器人",
};

export const IDENTITY_BASIS_LABELS = {
  github_id_in_reply: "回复中的 GitHub ID",
  github_profile_url_in_reply: "回复中的 GitHub 主页",
  appendix_profile_table: "附录档案表",
  source_mapping: "来源映射",
  bot_account: "机器人账号",
  x_only: "仅 X",
};

export const ROLE_LABELS = {
  likely_owner: "疑似作者",
  org_repo: "组织仓库",
  org_repo_submitter: "组织仓库提交者",
  self_reported_contributor: "自称贡献者",
  non_owner_link: "非作者链接",
  fork: "Fork",
  unknown: "未知",
};

export const RELEVANCE_LABELS = {
  high: "高",
  medium: "中",
  low_weak_tie: "弱关联",
  unclear: "不明",
};

export const CONFIDENCE_LABELS = {
  high: "高",
  medium: "中",
  low: "低",
};

export function label(map, key) {
  return map[key] ?? key;
}
