# Crystal 云端工作台

正式入口：https://crystal-workbench-studio-2026.lulex-dy0902.chatgpt.site/

2026-12-13 已通过未登录 Chrome 的线上验收。GitHub Pages 本次先发生平台队列失败，修复重试构建包同名冲突后仍返回 deployment_failed，因此正式托管已改用 Sites。旧 GitHub Pages 地址不是本次新版入口。

浏览器直接打开即可使用，无需启动本机服务。页面包含选品库、圆盘与直线设计台、单圈与多圈、独立排珠和调序、手围预算、撤销重做、成品展示及设计/图片导出。

## 保存作品

点击“保存草稿”保存在当前浏览器。不同设备和同伴之间不会自动同步；浏览器清理网站数据也会清除草稿。重要作品请导出设计 JSON 留存，图片可导出 PNG。此版本没有账号或多人同步后端。

## 发布边界

本次用户明确授权发布当前成品素材。云端包含 253 条 ready 素材（251 个 source_cutout、2 个 source_derived）及 18 款设计候选；素材类别和身份元数据原样保留，界面不显示技术核验标签。未匹配真实成品的材料继续使用已有示意图。

网站公开可访问，仓库权限与网站访问是两个独立设置。原图、canonical SQLite、本机素材路径、用户草稿及 `workbench/exports/` 不随网站发布。

## 更新与验收

发布数据：`workbench/shared-release.json`；发布素材：`workbench/assets/shared/`。

需要从本机刷新快照时运行 `node scripts/prepare-workbench-release.mjs`；该命令读取本地数据与素材，不写 canonical SQLite。检查差异后再提交；GitHub Actions 只使用已提交的快照构建，不需要本机数据库。

构建：`npm run build:shared-workbench`。

浏览器验收：`node scripts/qa-shared-release.mjs`（本地发布构建）；`node scripts/qa-shared-release.mjs https://crystal-workbench-studio-2026.lulex-dy0902.chatgpt.site/`（线上）。截图与结果保存在 `outputs/visual/cloud-release/`。

Sites 项目：`appgprj_6b1effb2921081918d8f77231ab8b745`。发布源码位于专用 Sites 仓库，当前本机打包目录为 `work/cloud-site`；归档与发布使用 Sites 插件标准流程。单次源码推送上限为 64 MiB，大包需沿同一分支累计提交分批上传；`scripts/seed-site-source.mjs` 仅用于新站点的首次对象上传，拒绝覆盖已有 main。不能把 GitHub push 成功当作 Sites 已更新，必须保存并发布相应 Sites 版本，再验收公开网址。
