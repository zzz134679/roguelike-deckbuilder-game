# 烬塔牌组 · Ember Spire Deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/zzz134679/roguelike-deckbuilder-game/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/zzz134679/roguelike-deckbuilder-game/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

原创 roguelike 牌组构筑游戏：带上一副旧牌，爬上八层烬塔，击败守塔者。
为 [make.fun「Make the best roguelike deckbuilder game」](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600) 而作。

## 玩法

- **牌组构筑**：开局 10 张牌（6 打击 + 4 防御）；战斗胜利后三选一加牌，商店买牌，篝火升级牌，全 24 种原创卡牌。
- **卡牌战斗**：每回合 3 点能量、抽 5 张牌；出牌耗能，攻击、格挡、抽牌、能量、能力牌互相配合；虚弱 / 易伤 / 灼烧 / 力量 / 荆棘一应俱全。
- **敌人意图**：每个敌人头顶明示下回合行动（攻击数值、格挡、强化、减益），先读意图再出牌。
- **八层地图**：分叉路线自选——战斗、精英（掉遗物）、篝火（治疗 / 升级）、商店（买牌 / 删牌 / 治疗）、事件（抉择）、宝箱，塔顶是 Boss 守塔者。
- **遗物**：6 种遗物改变整局打法（首回合能量、战后回血、商店折扣……）。
- **Roguelike**：死一次即重开；通关看结算（用时、战斗数、金币、出牌数），最佳纪录存在本地。

## 操作

- 鼠标点击出牌（需目标的牌先点牌再点敌人）、点击地图节点前进、点击按钮
- 数字键 `1-9` 出牌，`空格`结束回合，`M` 静音，`R` 重新开始

## 本地运行

```sh
node serve.ts        # 或任意静态服务器指向 game/
# 打开 http://localhost:8080
```

纯静态文件，离线可玩，零网络请求；音效为 WebAudio 合成，无音频文件。

## 截图

`screenshots/`：标题、战斗、地图、胜利——均为浏览器实测渲染。

## 技术

- `game/`：`index.html` + ES modules（`src/` 每文件一责：卡牌、敌人、地图、战斗规则、渲染、音效……）
- `main.ts`：Node 22，仅标准库；将 `game/` 与 `screenshots/` 复制到 `/output` 并用 `vendor/makefun-game.ts` 的 `buildDossier` 写 `dossier.json`
- 许可：MIT

