# 异常与需谨慎解读清单

Snapshot: `2026-08-03-manual`

## 同仓被多人报名（16）

完整：`exports/anomaly-shared-repos.csv`

| 仓库 | 人数 | 报名者 | Stars |
|------|--:|-----------|------:|
| hmbown/codewhale | 3 | @BELLOSHEHU14718 @LYu7828 @nightt5879 | 40383 |
| netease-youdao/lobsterai | 3 | @fun000001 @Hanna1name @tg2dyo | 5750 |
| qwenlm/qwen-code | 3 | @HeyangBaikal @pomelo_nwu @yiliang114 | 26530 |
| esengine/deepseek-reasonix | 3 | @qinhaoxian70186 @TaoMumGG @ZeroX2017 | 29298 |
| gcwing/bitfun | 2 | @bowen628 @CWing_Gyu | 1397 |
| ronglecat/grok-app | 2 | @cgnot996 @paperwang213490 | 466 |
| chasen-liao/supermew | 2 | @chasen_liao @kinpoe_ray | 3 |
| chasen-liao/pi-agent-desktop | 2 | @chasen_liao @kinpoe_ray | 26 |
| web-infra-dev/midscene | 2 | @codingzx @quanruzhuoxiu | 14469 |
| zseven-w/openpencil | 2 | @FiniYang @kinpoe_ray | 4557 |
| chatchat-space/langchain-chatchat | 2 | @huang_zhiguo @LiuQian1992 | 38498 |
| nexu-io/open-design | 2 | @JoyLi629 @RuiXi328 | 83268 |
| op7418/codepilot | 2 | @kinpoe_ray @op7418 | 6325 |
| kunagent/kun | 2 | @kinpoe_ray @zhongxingyuyes | 5615 |
| komorebilabs/klaude-code | 2 | @KomorebiK52928 @KomorebiYangg | 1 |
| bytedance/deer-flow | 2 | @taohe669360 @z2631966523 | 79024 |

## 高星但 harness 关联可能偏弱（8）

完整：`exports/anomaly-weak-high-star.csv`

启发式：高 star 且描述/topics 缺少 agent/harness/llm 等关键词。分析影响力时建议降权或单独标注。

## 组织仓库（200）

完整：`exports/anomaly-org-repos.csv`  
报名者未必是 owner；看 `project_role`。

## Fork 仓库（22）

完整：`exports/anomaly-forks.csv`
