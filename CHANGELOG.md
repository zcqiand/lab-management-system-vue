# CHANGELOG — lab-management-system-vue

格式参照 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)。

## [Unreleased]

- **shared 5.147 分页 @doc 校准镜像（2027-01-01，shared 0888649）**：gen-shared regen
  生成物（op/model 描述注释面漂移，纯描述零线格式）；shared 侧通用 `Page<T>` 中性化 +
  切片域 8 op 语义落定见 shared CHANGELOG 正典条。


- feat(print-al): **报告预览链 Accept-Language + ORG_INFO 六语镜像（2026-12-31，四仓镜像波①，正典=lab-nextjs 六语化批 v0.4.0-20261231）**——①print render 请求始终带 `Accept-Language: <当前 UI locale>`（zh-CN 也带，与 nextjs 逐字节同形；仅 render 步带，templates/schema 两步不带），print 侧按头选模板语种；②机构信息 `ORG_INFO: Record<Locale, OrgInfo>` 六语常量（`src/features/data-entry/org-info.ts`，nextjs 逐字拷贝仅 import 行适配；zh-CN=原单例值逐字保真，译名用户批 2026-12-31），`ReportPreviewModal` 机构栏随 UI 语种出对应译名，替换原 `org = null` 恒空缺口；locale 入 watch 源（弹窗开着切语种整链重跑）。接线：`renderPdfViaPrintService`/`renderPreview` 链参数加 `locale`，两调用点（主渲染 + ext 重渲）传 `ORG_INFO[locale.value]`。测试 `tests/features/data-entry/reportPreviewLocale.dom.test.ts` 3 例 red-first（fnTest M03.F09.I03；AL 头捕获仅 render 分支 + templates/schema 键面无外溢断言 + 开窗切语种二渲断言；**测试卫生教训**：locale 入 watch 源后 attachTo 残留 wrapper 会在下用例 setLocale 时重跑渲染污染共享捕获数组——afterEach 必须 unmount 本文件全部 wrapper，否则③首渲计数 3≠1 假红）。契约零改动（print 侧上批已钉），兄弟仓同步清单：react/angular/flutter 四仓镜像批进行中。

- docs(i18n): **五语验收截图 B 案复拍重分发（2026-12-30，用户实付「i18n-en-contracts.png 数据行仍有中文」）**——`docs/screenshots/i18n-<locale>-<page>.png` 30 张全量覆盖。旧批截图用 base alice+孪生路径（A 案），en 语下数据行仍是中文基列；本批经用户裁定改 **B 案 per-locale 用户路径**复拍：每 locale 登 alice-<suffix>（en/tw/ja/de/es）→ acme-<locale> 语言租户 → 语言副本行（译文住基列、孪生 NULL 属预期）。tour 同批修：per-locale 登录 + context locale 配对（AL 头由浏览器承担）+ 锚表改副本行基列真值（基行孪生列与副本行基列译文分叉实证四面：en Building≠Construction、de Baumaterialien≠Baustoffe、ja、parameters-en，搜孪生文本在副本行集合三路全不中=空）。数据行语言=租户语言 ✓；**UI chrome 语言=内页六语波镜像挂账面（angular 尤显），非本批范围**。伴随收口：nextjs schema 陈旧重 pull（孪生列进 Drizzle，A 案同批修通）。

- fix(i18n): **en 残留收口收尾——接样列表列与合同下拉接 pickI18n（2026-12-30，98c316c 镜像批补笔，TDD red-first，全门 L0-L5 exit 0）**——98c316c 镜像批收尾：接样列表两列+接样表单合同下拉，正典同期漏点（全仓 `*I18n` 消费面 vs 渲染点 sweep 后全量收口）。本轮接线六面：①`ReceiptsList` projectName/clientUnit 两列接 pickI18n（`|| "—"` 语义不变）；②`ReceiptsList` 新建+编辑弹窗合同下拉 SelectItem（两处 `{{ c.contractCode }}　{{ c.projectName }}` → projectName 经 pickI18n）；③`ReceiptDetail` assigneeName 字段接 pickI18n；④`DataEntryPage` projectName/assigneeName 两列接 pickI18n（assigneeName 保持 `||` 空串回退语义）；⑤`ReportPhasePage` projectName 列接 pickI18n；⑥新建弹窗专项下拉 SelectItem 两处接 pickI18n（`InspectionCapabilityList` objects 弹窗 + `ContractsList` 合同弹窗，`s.code + pickI18n(s.name, s.nameI18n)`，DTO 自带 nameI18n）。**sweep 查无孪生面结论**（渲染点核对 DTO 无孪生字段，零接线点）：data-entry 卡片 `r.remark || "—"`（TestRecord 无 remarkI18n）、SummaryList `data.summaryName`（summaryData 无孪生；仅 inspectionReportName.summaryNameI18n 已接）、TechnicalRequirementList 行（code/brand/model/grade/spec 纯数值码）、ParamTechReq requirementLabel（本地组合投影非 DTO requirementI18n）、ReportNameList（Task 9 已接）。**核误澄清**：协调方指认的 ReceiptsList 407-421「选中合同预览行」实为 Input v-model 表单预填/手选输入面（数据侧不译铁律），无该预览行、零接线点。测试 4 文件 16 例（前批 3 文件扩例+新 `phaseListsTwinColumnsI18n.dom.test.ts` 4 例：en 孪生命中+zh 基线+两处弹窗下拉 option 打开断言；弹窗按钮 en 下走目录词，锚 `data-fn` 定位；合同弹窗「未选择」placeholder 亦走目录词，combobox 按 DOM 序定位）。phase lock：红证 17:48:13（L4 断言红）→ 出红区 → 实现 → 16/16 绿 → 全门 exit 0。

- fix(i18n): **en 残留收口——孪生接线缺口补接（2026-12-30，五语 tour 截图用户实付「en 下仍有多处中文」，镜像正典=nextjs a088eee，TDD red-first，全门 L0-L5 exit 0）**——Task 9/14 接线只盖主表 name/unit 列组，本轮把剩余裸基列渲染面收口：①`InspectionCapabilityList` 左树派生（objects 页专项分组名 / parameters 页专项分组+项目叶名与「未分类」叶）与专项/项目筛选下拉 SelectItem 全接 `pickI18n`（locale 走 ambient `getLocale()`，ref 读渲染期追踪）；join 聚合列（`paramNamesOfObject`/`objectNamesOfParam`/`paramNamesOfStandard`）code→name 反查孪生化（新增 `localizedName(options, code)` 助手经 pickI18n，反查不命中回 code 语义不变），`Opt` 接口补 `nameI18n?`（数据来自 orval 生成物自带孪生，vue 无 src/types/ 本地类型面）；②`ContractsList` projectName/clientUnit/witness 三列接 pickI18n（Contract 生成 DTO 已带孪生）；③`ReceiptsList` testCategory 列接 pickI18n；④`ReceiptDetail` 详情 13 孪生字段（正典 12 字段+vue 独有 projectName）全接。**与正典结构差异**：vue 无 FlowStagePage 的 receivedBy 列（③只接 testCategory）；正典⑤样品轴详情在 vue 无对应面（ReceiptDetail 无样品页签）零接线点。测试 3 文件 9 例 red-first（`capTreesJoinsI18n`/`contractsI18nCells`/`receiptFieldsI18n` dom 测试：en 孪生命中+下拉 option 打开断言（selectInteraction.openSelect 正典）+缺键回退基列不跨语言+zh-CN 基线；phase lock 两轮 L4 红证 17:18/17:21 → 出红 → 9/9 绿 → 全门 exit 0；伴生修=能力域 link 表 mock 路径 `/api/inspection/links/object-parameter`（orval 生成 URL 非 `object-parameters`））。兄弟仓同步清单：react/angular 同形状镜像（正典 commit 注明的同步面）；相邻残留 B 类挂账：ReceiptsList 的 projectName/clientUnit 两列、能力页 objects 新建弹窗专项下拉（`s.code s.name` 裸名）本轮未动，另批。

- docs(i18n): **refdata-i18n 五语验收截图入正式区（2026-12-30，Task 14 Step 3 收尾补落，镜像 nextjs 同批）**——`docs/screenshots/i18n-<locale>-<page>.png` 30 张（五语 × 六页；slug 回退命名，工程设施无 fn ID）。来源=lab e2e `_work/refdata-i18n-tour/`。兄弟仓同步清单：react/angular/nextjs 同批同形。

- feat(i18n): **②UI 字典 dictVerdict——verdict 闭集枚举映射与数据录入卡片接线（2026-12-30，refdata-i18n Task 12，镜像 react 正典 1205ce0）**——`src/i18n/inner-verdict-messages.ts`（verdict.pass/fail 六语，react 逐字复制）+ `src/i18n/dict-verdict.ts`（`dictVerdict(value, locale)` 闭集映射：合格/符合→pass、不合格/不符合→fail，未知值原样回退不抛错）+ inner-messages 合并 + index 导出。**vue 接线面=数据录入 model 卡片**（react 的报告页 verdict 已走 `flow.result.*` 键本就字典化，无需接；台账 Ruling）：`StrengthCardBase`/`CementCompressCard`/`RebarMechNumericCard`/`RebarWeldingTensileCard` 增 `verdictDisplay` computed（getLocale() 读 core ref 天然响应式），`SoilCompactionDegreeCard` 行内 `dictVerdict(r.verdict, getLocale())`；**手选输入侧保持 zh 值**（MANUAL_VERDICTS/VERDICT_OPTIONS 是写库闭集非展示面，DefaultParamCard/RebarWeldingBendCard 零展示位不接）。TDD：`tests/lib/dict-verdict.test.ts` 3 例（guard 自动入红 → gate L4 红证 → 出红区 → 实现 3/3 绿）。门 L0-L5 exit 0。兄弟仓同步清单：nextjs/angular/react-native 同批镜像。

- feat(i18n): **参考数据五语取值 P1b——pickI18n 内核件与业务面组件接线（2026-12-30，refdata-i18n ①数据孪生 Task 9 vue 段补账）**——`src/i18n/pick-i18n.ts`（镜像 react/nextjs 正典同款：`pickI18n(value, i18n, locale)`=i18n?.[locale] ?? value ?? ""，不跨语言回退）+ 接线四组件列表列 label/unit 取值：`CategoryDictList`/`CalculationMethodList`/`InspectionCapabilityList`/`ReportNameList`（locale 走 ambient getLocale()）。测试：`tests/lib/i18n/pick-i18n.test.ts` + `tests/features/inspection-capability/refdataI18n.dom.test.ts`。本段工作随 Task 9 批完成但当时未落仓 commit（suite gitlink d92d216 只入 angular/RN/nextjs），本 commit 补账；vue param-interfaces 仅 code 列零接线点（台账 Ruling 在案）。

- feat(i18n): **菜单 i18n B 案镜像波——useBackendMenus Accept-Language 透传（2026-12-29，正典=lab-nextjs menus route，react 仓 ca133dd 同批）**——非 default locale 时 menus 请求透传 `Accept-Language: <locale>` 头，后端按首主子标签选 en 孪生树；默认 zh-CN 不带头（请求形状不变）。接线在 `useBackendMenus`（use-backend-menus.ts onMounted）：`getLocale()` === DEFAULT_LOCALE ? 无 options : `{ headers: { "Accept-Language": locale } }`。TDD 红两例（backendMenus.dom.test.ts，axios mock 捕获 config.headers），红证 L4 2026-12-29T02:32 → 出红区 → 实现。契约零改动。门 L0-L5 exit 0。兄弟仓同步清单：lab-angular 待办；后端七栈已先行同批。

- feat(i18n): **六语内页波 R-D1——接样列表/详情页词条与接线（2026-12-28，TDD red-first，全门 L0-L5 exit 0）**——镜像 lab-react 内页波 R-D1 同构（词条正典=lab-nextjs `inner-*-messages.ts`，react 镜像源复制）。新增 `src/i18n/inner-receipt-list-messages.ts`（17 receipts.*/receipt.retest.* 键；**zh-CN 两处本仓化**：`receipts.deleteTitle`=「删除接样」、`receipts.deleteConfirm`=「确认删除接样单 {code}？其下样品与检测记录将一并删除。」——vue 既有 dom 测试钉住 ConfirmDialog 形状，react 正典=「删除确认」/「确定删除接样「{code}」？…」，方案 A 逐字铁律，其余五语保持正典）+ `inner-receipt-detail-messages.ts`（51 receiptDetail.* 键，zh-CN 全键与 vue 既有字面量逐字一致零本仓化；testData/noTestRecords 键随正典保留——react 检测数据区 vue 未建）+ `inner-messages.ts` 并入两域。接线 2 文件：`ReceiptsList.vue`（页头 title/新建接样按钮+弹窗标题/筛选 接样中+已提交/搜索/表头 委托书编号+检测类别+操作/badge flowStageLabel/提交+编辑+删除/删除确认标题+消息带 {code}；本地 FLOW_STAGE_LABELS+FlowStage 退役；删除回调局部 `const t` 改名 `target` 避撞 i18n 函数）+ `ReceiptDetail.vue`（加载失败 catch/页头 接样单详情 — {code}/报告预览/返回/21 字段标签全穿透/流程状态+检测结果 flowStageLabel+pass-fail ternary/流程历史+空态/动作 submit-return-withdraw ternary/from-to flowStageLabel/操作人+备注 相邻插值拼「操作人：alice」形；本地 FLOW_STAGE_LABELS 退役）。有意不接（无目录键，react 正典 ReceiptFormModal 表单标签同为裸字面量）：表单 8 标签+占位符、弹窗描述、（无数据）、alertError 串；检测类别/样品来源 form 取值为业务数据不译（Phase 1 铁律）。测试 `tests/lib/innerI18nReceipts.dom.test.ts` 5 例（目录 zh-CN+en 断言含两处本仓化；列表+详情双语挂载——详情用 receiptDetail.dom.test.ts 同款手动 router mount 模式，helper 的 initialRoute 对 onMounted 读 route.params 异步不安全；ReportPreviewModal 文件名桩）；既有 receiptsList 21 例 + receiptDetail 5 例钉全保持。**锚位守卫同步**：`receiptsListAnchors.dom.test.ts`（源码级 regex）3 处代理从 zh 字面量改目录键调用（`receipts\.new`/`common\.edit`/`common\.delete`）——react 无此源码级测试，锁语义不变（锚位旁是对应按钮）。**phase lock 注记**：anchors 守卫同步属修旧测试类（全门已绿无新红证据可产），第三次 `--force` 逃生经 ADR-0044 通道待人批（15:52:55 入红，2026-12-28）。
- feat(i18n): **六语内页波 R-C——流程/任务分配/报告 4 阶段页/汇总仪表盘词条与接线（2026-12-28，TDD red-first，全门 L0-L5 exit 0）**——镜像 lab-react 内页波 R-C 同构（词条正典=lab-nextjs `inner-*-messages.ts`，react 镜像源复制）。新增 `src/i18n/inner-flow-messages.ts`（44 flow.* 键，react 逐字复制）+ `inner-task-report-messages.ts`（18 task.*/report.* 键；**zh-CN 两处本仓化**：`task.title`=「任务分配」（vue 既有 dom 测试钉住 PageHeader title；react 正典=「任务安排」，弹窗标题走 `task.dialogTitle` 不变）、`report.archive.submit`=「归档完成」（vue 既有 dom 测试钉住归档页 submit-label；react 正典=「归档」）——方案 A 逐字铁律，其余五语保持正典）+ `inner-dashboard-messages.ts`（56 dash.* 键；**zh-CN 一处本仓化**：`dash.summaryDesc`=「按报告类别汇总报告产出与结论」，react 正典=「M05.F01 报告汇总表（按报告类别 categoryCode 过滤）」）+ `src/lib/flow-labels.ts`（FLOW_STAGE_LABELS + flowStageLabel，react 同款）+ `inner-messages.ts` 并入 FLOW/TASK_REPORT/DASHBOARD 三域。接线 9 文件：`ReportPhasePage.vue`（搜索/全选 aria/委托书编号/检测结果/操作/合格不合格 ternary/阶段 cell flowStageLabel/退回/退回弹窗环节名/取消；局部名 `t`→`target`/`r` 改名避撞 i18n 函数）+ 4 个报告阶段 page wrapper（title/submit-label→`report.*`）+ `TaskAssignmentList.vue`（页头/搜索/待安排/安排/取消任务/弹窗标题+两标签+占位符/阶段 cell；本地 FLOW_STAGE_LABELS+FlowStage 退役）+ `SummaryList.vue`（STATUS_LABEL/FUNNEL_LABELS/MATERIAL_LABELS 转 computed 目录化——**script 内 computed 取值须 `.value`**，FUNNEL_LABELS.reduce 首跑 TypeError 教训；页头/类别六项/暂无报告/合计行/5 统计卡/草稿审核已发计数/核心指标全穿透/漏斗全接线/加载失败 catch）。**ReceiptDetail.vue 未接线，归 R-D1**（react 子波把 receipts 域消息放 `inner-receipt-detail-messages.ts`，R-C 与 react 同界）。有意不接（无目录键，正典同款）：搜索占位/工程名称/流程状态表头/（无数据）/退回弹窗杂项/alert 串/任务分配表头（计划日期被既有测试钉住）。测试 `tests/lib/innerI18nFlowSummary.dom.test.ts` 7 例（目录 zh-CN+en 断言含三处本仓化；报告审核/任务分配/汇总三组件双语挂载；axios mock 读 `config?.params`——orval 生成物 query 参数在 config 对象不在 URL 串）。**phase lock 注记**：出红后两度返工测试（regex→string 断言修正 + AxiosRequestConfig 类型修 + prettier）→ 第三次入红（15:33:08）后全门绿跑删掉 red.json，无新红证据可产（全绿），按「纯修旧测试不针对新行为」类待人 `--to green --force` 出区。教训：需带 config 参数的 axios mock 应一次定稿 AxiosRequestConfig 类型，避免出红后返工。
- feat(i18n): **六语内页波 R-B——字典维护页/合同页词条与接线（2026-12-28，TDD red-first，全门 L0-L5 exit 0）**——镜像 lab-react 内页波 R-B 同构（词条正典=lab-nextjs `inner-*-messages.ts`，react 镜像源复制）。新增 `src/i18n/inner-dict-messages.ts`（27 dict.* 键，react 逐字复制）+ `inner-contracts-messages.ts`（43 contracts.* 键；**zh-CN 三处本仓化**：`contracts.subtitle`=「委托合同登记与工程信息维护」、`contracts.field.inspectionPerson/Phone`=「送检人/送检人电话」——vue 仓既有字面量与 react 正典（M02.F01 副标题 / 检测人族）不同，方案 A 逐字铁律，其余五语保持正典）+ `inner-messages.ts` 并入 DICT/CONTRACTS 两域。接线：4 个码表 page wrapper（title→`dict.*.title`）+ `CategoryDictList.vue`（新建/树头/暂无检测项目/未分类/请选择左侧/加载中/暂无数据/编辑/删除/弹窗标题走 **endpoint→`dict.entity.*` 映射**——正典同款，不剥 title 后缀：title 已六语化，en 下「Maintenance」剥不掉剥法只对 zh 成立/表单四标签/删除确认标题+消息/confirm-text 保存/三个 catch 串）+ `ContractsList.vue`（页头/新建合同/状态筛选三项/搜索占位+按钮/创建编辑弹窗标题+描述/16 表单标签/未选择 sentinel/状态标签+三项/页脚创建保存/删除确认标题+消息/7 列头/（无数据）/状态徽章/行内编辑删除；**删除回调局部 `const t` 改名 `target`**——模板作用域 t 已被 i18n 函数占用）。残留两处有意不接（正典同款）：「请选择检测项目」「请选择状态」占位无目录键。测试 `tests/lib/innerI18nDictContracts.dom.test.ts` 3 例（目录 zh-CN+en 断言含三处本仓化值；组件挂载双语——objects 供 1 条水泥 fixture，objects 空 ⇒ 新建按钮 disabled）。纪律：测试定稿于出红之前（R-A 教训，本批零返工）。
- feat(i18n): **六语内页波 R-A——壳层/共享组件词条与接线（2026-12-28，TDD red-first，全门 L0-L5 exit 0 / 48 文件 479 测试）**——镜像 lab-react 内页波 R-A 同构（词条正典=lab-nextjs `inner-*-messages.ts`，补键 `totalCountSep`/`pageNotFound`/`sidebar.menuLoading` 随 react 镜像源）。新增 `src/i18n/inner-common-messages.ts`（38 common.* 键）+ `inner-shell-messages.ts`（shell/sidebar/tenant/console/catchall；**`shell.logout` zh-CN 本仓化=「退出登录」**——vue 仓既有字面量与 react/nextjs 的「登出」不同，方案 A 逐字铁律，其余五语保持正典）+ `inner-messages.ts`（按语言合并）+ `messages.ts` 六语 spread 展开。接线六组件：AppShell（菜单加载中/加载失败+desc/退出登录）、SidebarNav（主导航/菜单树/展开收起菜单/（菜单加载中）/（无菜单））、SidebarNavLeaf（组展开收起 title/aria + icon 模式组计数 title）、TenantSwitcher（选择/切换租户）、PageLoading（加载中…）、ConfirmDialog（确认/取消/处理中... 运行时回退 `t()`，computed 保持响应式重译）。测试 `tests/lib/innerI18nShell.dom.test.ts` 4 例（目录 zh-CN 字面量 + en 切换 + 组件挂载双语 + 挂载后切语言即时重译）。phase lock 注记：测试断言打磨发生在首次出红之后 → 二次入红无证据，最终凭 L4 真红（appShellLogout「退出登录」字面量伤）取证出绿收官。后续 R-C（flow/summary/report）、R-D1（receipts）按 react 子波顺序推进；mobile 栈内页镜像挂账。
- chore(gen-shared): marker 刷至 shared 16d9ee3（2026-12-28 CT SSOT §3 staleness 收账）——本批 shared i18n 种子 B 案推进的机械连带，gen 复跑生成物零 diff，仅补 marker 同步账。
- feat(i18n): **六语登录镜像波（2026-12-26，TDD red-first，全门 L0-L5 exit 0）**——同批用户需求「saas+lab 案例仓增加英/日/简/繁/德/西六语，登录时选语言并确保界面不变形」（方案 A：Phase 1 只译 UI chrome，数据库/测试数据/后端契约零改动，CT 无需同步；Phase 2 参考数据 code→label 映射挂账）。实现：零依赖 i18n 内核 `src/i18n/{messages,index,use-i18n}.ts`（zh-CN 默认 + zh-TW/en/ja/de/es；原生语言名；zh-CN 键集类型基；ref 驱动 computed 响应式重渲染；`lab.locale` localStorage + `lab_locale` cookie 回退 + `<html lang>`；`t()` 占位符替换与 zh-CN 回退；`withLocaleParam` 仅非默认语言追加 `?locale=`）+ `src/components/app/LanguageSwitcher.vue`（登录页挂载六语选择器）；LoginPage 状态改 key+params 即时重译，标题/说明/状态/流程 `break-words`，切换器 `min-w-0`+`truncate` 防长德语/西语撑破布局；BackendSwitcher 触发 title 与菜单标签本地化；`main.ts` 挂载前 `initLocale()`；SSO 接收端：callback 在 state 校验通过后落地 `?locale=`（非法忽略；state 不匹配不落地——防伪造 URL 翻语言偏好，同 `?backend=` 姿态），清 URL locale 参数，重走 authorize 分支同批清 locale；authorize 发起端 `withLocaleParam` 随行并保留原参数。测试：`tests/i18n/i18n.test.ts` 10 例 + `tests/features/auth/loginI18n.dom.test.ts` 7 例 + `tests/features/auth/loginLocaleParam.dom.test.ts` 5 例（共 22 例）；phase lock 合规（L4 红证 → 出红区 → 实现 → 全门 L0-L5 exit 0）。兄弟仓同步清单：lab-nextjs 试点先行；lab-react / lab-angular 本轮同批收官；跨仓共享 i18n SSOT 升格 shared 需人批；Phase 2 参考数据翻译挂账。
- chore(gen-shared): marker 刷至 shared ec07ab2（2026-12-22 CT SSOT §3 staleness 零 diff 收账批）——落后 1 commit（ec07ab2=门禁状态落账非契约），gen 复跑生成物零 diff，仅补 marker 同步账。本仓门 2026-12-22 fix2 轮 rc=0（树字节不变）。
- docs(screenshots): **截图审核批①正式件入库（27 张，2026-12-21）**——按功能子项编号+序号命名（M03.F01.I01-01.png 形；dashboard/inspection-calculation-rules 树未挂编号回退 slug），来源=lab-management-system-e2e ui-review 截图 tour 分发（teardown copyShotsToRepos，白名单=manifest 桩）；再生=跑 e2e 仓截图 tour。书/课件天然素材。

- chore(docker): **Dockerfile rules sibling clone 退役（REQ-2026-044 批④ ADR-0062 挂账收口，2026-12-14）**——builder 段独立 rules sibling clone RUN 摘除（批② labRules orval entry 前置件；批④ labRules entry 退役后 gen:shared 不再读 rules yaml，build 期 clone 随批④ 摘除）——**CI test job 的 rules sibling clone 保留**（rules 域直连镜像批 bc68603 起 global-setup 以 rules :5214 活体为测试前置，兄弟仓在位仍是硬依赖，撤了=spawn ENOENT 连红前科）。纯 build 期 dead-weight 摘除，零运行时影响；gate L0-L5 全绿。**兄弟仓同步清单**：lab-react / lab-nextjs 同款同批。

- chore(orval): **labRules entry 退役——M06/M04 SSOT 回归 shared 全量 spec（REQ-2026-044 批④ ADR-0062，2026-12-14）**——shared `6b5b6a4` 全量 spec 复活 M06/M04 面，主 lab entry 直吃全量 spec 重新覆盖 8 个 M06/M04 tag 目录（endpoints 零 diff 实证，与批② 双 entry regen 零 diff 先例同构）；`orval.config.ts` 摘 labRules entry（其源 rules 仓 generated/openapi/openapi.yaml 随批④ SSOT 回归已物理删除）。**M06→rules 调用地址分流不变**：transport 层 rules-dispatch（axios 拦截器按路径前缀分流，`src/api/rules-dispatch.ts` SSOT）对生成面无感知。`.state/last-gen-shared.json` marker 推进 `6b5b6a4`；`.state/alignment.json` 随批② 树镜像 descope 收账。gate L0-L5 全绿。**兄弟仓同步清单**：lab-react（2e0d031 同批收官）/ lab-angular / lab-react-native / lab-nextjs 同形状同批；swift/android/harmonyos 消费全量 spec 零 diff 不进本波。

- docs(tree): **树镜像 descope——M06 F01-F10 + M04 F06-F09 81 镜像行翻已废弃（REQ-2026-044 批② sibling 同步批，ADR-0061 人裁凭证，2026-12-14）**——确定性变换脚本产 candidate+patch 文摘（suite _work/descope-transform.py），模型只做转录式小步 Edit（每段提案→--approve→单次 Edit，禁整文件单发 Write），byte-equal 终验；本仓措辞：orval 生成源切 rules yaml，前端直连 rules。

- fix(deploy): **Dockerfile 补 clone rules sibling——批② labRules orval entry 的 Docker build 前置件（REQ-2026-044，v0.3.59 首航实锤 run 49200243627）**——orval.config.ts 批② 起 labRules entry 读 `../lab-management-system-rules/generated/openapi/openapi.yaml`（生成物已入库 clone 即得），而 Dockerfile builder 段此前只 clone shared 一个 sibling → deploy job `npm run build`（prebuild gen:shared）orval ENOENT，`Cannot read file .../lab-management-system-rules/generated/openapi/openapi.yaml` exit 1 deploy 红。修=shared clone 后追加 rules sibling clone（nextjs/react 同款同 commit 落地）。**兄弟仓同步清单**：lab-react / lab-nextjs（同 commit 各自落地）。

- fix(contracts): **未选择检测专项时 payload 省键——显式空串撞后端 FK 500 根修（2026-12-14 e2e 批③复跑实证）**——ContractsList.vue submitForm 此前 `specialtyVal` 把 `__none__` sentinel 翻译回**空串**无条件下发（注释「与旧文本框一致」），但合同表 inspection_specialty_code 为 FK 列：缺键=NULL 201、显式 `""`=FK 违例 500（POST /api/contracts 实锤；nextjs REF 同场景整键省略 201）。修=真选中才写键，未选择 `delete body.inspectionSpecialtyCode`（JSON 序列化即无键）；编辑态带专项回填照旧下发。**测试**：contractsList.dom.test.ts 新 describe「检测专项未选择——payload 不携带空串键」（openForm 六必填 → 创建 → 断言 axios.post body 无该键；挪入 Phase 2e-3 describe 作用域取 openForm 局部函数——顶层自挂 describe 拿不到）。**TDD 实录**：红证两轮——首红 ReferenceError（作用域缺陷，非断言红，作废）→ 挪位后回退实现补真红（`to not have property` 实锤）→ gate L4 取证（07:15:28 levels=[L4]）→ 实现 → 17/17 绿 → e2e contract-crud vue 4/4 绿。**挂账候选**：后端对显式空串 500（无 400 校验信封）为健壮性缺口，属后端面另批（本批只收前端 wire 对齐）。

- feat(dicts,inspection): **REQ-2026-044 批②——M06 全域收敛 rules 直连首装（ADR-0061 2026-12-13 人裁）**——本仓 2026-11-23 直连批时无 dispatch 模块，随批②补齐（镜像 lab-react src/api/rules-dispatch.ts 同款）：`src/api/rules-dispatch.ts` 前缀 SSOT（既有八组 + M06 五组 specialties/objects/links 三组，具体路径锁 B3 边界）+ `env.ts` 增 `rulesApiUrl`（`VITE_LAB_RULES_API_URL`，dev 默认 5214，镜像 printApiUrl 先例）+ http-client 拦截器分流（`resolveRulesBase` 非 null 覆写 baseURL，其余维持 nextjs 单 URL 链路）；orval 双 entry（labRules 追加 rules 生成源，endpoints 再生字节全等、业务 import 零改动）；marker 推进 41ae9f7。**env 契约三件套同批**（react ab0c272 前科纪律）：.env.example/.env.test 补键 + **Dockerfile 补烘 `VITE_LAB_RULES_API_URL=https://lab-rules.xiangru.uk`**（漏烘=prod 包落 localhost:5214 兜底，M06/M04 全域 Failed to fetch，print 键同款前科第二犯坑 A.4 在案）；.env.production/.env.local 本地同步（gitignored 面）。**测试**：`tests/api/rules-dispatch.test.ts` 8 例（M06 三组命中 + 既有八组照旧 + B3 非摘面域不误命中 + 相邻前缀粘连防护；标题带 M06 字面供 fnReporter 吸收）。**phase-lock**：写测试入红 → gate L4 真红落证（01:10:39）→ 正门 `--to green` → 实现落位。**门**：全量 L0-L5 exit 0（首跑 L4 两例 10s 超时为双门并行负载假红，隔离串行复跑全绿——gate-all 负载假红指纹同款）。**兄弟仓同步清单**：lab-react（e625725 同批收官）/ lab-angular 随批同款；flutter/nextjs 生成面随 Task 16/16b。

- feat(auth): **1.C-5 接收端落地——OAuth 回跳 ?backend= 参数（2026-12-13 人裁，正典镜像 lab-nextjs 接收端）**——saas 登录页切换器选择随 OAuth 回跳以 `?backend=<key>` 传 RP；本仓 LoginPage 接收落地：阶段 2 authorize 体抽局部 `runAuthorize()`（定义在回调分支前；状态消息 `getApiMode()` **调用时新鲜读**——backend 回传落地要求对新后端发起 authorize，渲染期闭包会打回旧后端；基址由 http-client 拦截器实时应用，本仓 authorize 调用本就无 baseURL 显式参）；backend apply 块置于 state 校验通过之后（**防伪造 URL 翻用户后端偏好**）：`KNOWN_BACKENDS.some` 校验 + 与当前同值不写覆盖（无谓写入钉）→ 落地即清 code/state/backend（残留 reload 会二次触发落地链）→ replaceState → 重走 authorize（旧 code 只与旧后端 authorize 配对，cookie 按 host 共享不分端口，换 token 必 INVALID_GRANT）。**测试**：`tests/features/auth/loginPageBackendParam.dom.test.ts` 4 例（axios vi.mock 队列 + mountAt 挂 document.body——VTU mount 默认 detached div；`__testReset` 组件外调用前须 setActivePinia，脚手架坑在案）；红证：唯一红=等待覆盖落地超时（实现未写）gate L4 在案 → phase --to green → 实现 → 4/4 绿。切换器面不挂功能 ID（1.A⑯ 人裁先例）。**兄弟仓同步清单**：lab-react 同批收官 / lab-angular（随批补 interceptors withCredentials=true——react/vue http-client 已有）；正典=lab-nextjs 接收端 + saasp 发送端。

- chore(shared): 同步契约镜像——四码表 tenantId 摘键 + models 中文 @doc 补齐（shared 8546aa6..4d42191 随批）。本仓生成区 `src/api/endpoints/` 为 gitignore 面不入库（与 nextjs 同形态），同步即 gen-shared 重跑（盘面四模型 InspectionBrand/InspectionModel/InspectionSpec/Grade tenantId 必填键已摘、docstring 中文补齐），git 面仅 `.state/last-gen-shared.json` 指针推进 d44bfed→4d42191。手写 src 对四码表 tenantId 零引用，无手写修。

- fix(data-entry): **人员列回退链 `??` → `||`（2.4-19② 前端三处 UI 对齐，angular 60bfddf 同批镜像）**——`DataEntryPage.vue` 人员 cell `r.assigneeName ?? "—"` 改 `|| "—"`：取消任务后 assigneeName=""（空串非 nullish，`??` 不触发回退 → 渲染空白），照 react TaskAssignmentList L147 用 `||`；工程名称/计划日期两列仅 nullish 回退语义保持 `??`（模板注释在位）。**测试**：`dataEntryPage.dom.test.ts` 新 describe「2.4-19② 人员列回退链回归」（不挂功能 ID，回归锚）：fixture 增空串残留行（WT-2026-EMPTY），div role=row/role=cell 选择器（Table 原语 语义）断言人员列 "—" + 计划日期列照常；Phase 2a-4 原语回归钉 bodyRows 1→2 顺洗（按行定位，锚点语义不动）。**TDD 红证实录**：cells[2]=''≠'—' 单红先（gate --only L4 FAIL 00:18:39 → 正门 `--to green`）→ 实现落位 13/13 绿。**门**：全量 L0-L5 exit 0。**兄弟仓同步清单**：lab-angular 已随本批 60bfddf 收官（其 contracts 删除失败反馈条为 angular 侧独有项）。

- feat(backend-switcher): **1.C-4 切换器登录页收口——真默认 nextjs 归一 + 只放登录界面（2026-12-09 人裁，正典=lab-nextjs 1.B㉒ / saas-react e5637c8 同款镜像）**——①`backend-config.ts` 增 `DEFAULT_BACKEND_KEY="nextjs"` 导出：浏览器（window 在）无覆盖/无效覆盖一律归一 DEFAULT（knownBackendsFor 表内命中，「env 默认」档退役），SSR（无 window）保持 env 派生语义（.env.test msw-http/空串原样透传）；②`BackendSwitcher.vue` 加 `variant` prop（sidebar 深色侧栏白字=历史默认 / plain 登录页卡片浅色）+ 下拉加宽 `content-class="w-80"`；③挂载面：`AppShell.vue` 内页 footerExtras 挂载撤除（import+template 双删）、`LoginPage.vue` 登录卡片 demo 后端行下补挂 `<BackendSwitcher variant="plain" />`——切换器自此只放登录界面。**测试**（TDD 红证 gate L3 TS2305 2026-12-09T20:19:41 → 正门 --to green）：`backend-config.test.ts` 新 describe「1.C-4 真默认 nextjs 归一」4 例（DEFAULT 值/浏览器无覆盖归一:5201/无效覆盖 legacy-nginx 归一/SSR stubGlobal 保 env 派生）+ 两旧例翻面（无覆盖回落=DEFAULT、clear 后回落=nextjs 字面）；`backendSwitcher.dom.test.ts` 新 4 例（未选显示 nextjs / plain 浅色 class / 挂载面 fs 断言 AppShell 无·LoginPage 有 / 内容层 w-80）+ 七栈候选循环全量。**兄弟仓同步清单**：lab-angular 同款（登录页补挂=新挂载面）随 1.C-4 波；saas-angular 同 saas-react 形状；CORS 配套波（prod 真默认跨源）随各后端仓下批。

- feat(inspection): **检测项目/检测参数左树导航 + 计算方法「说明」Markdown 列（1.B⑫ UI 对齐批 batch 3，镜像 lab-nextjs 5897007 正典，react 9a4324a 同款回放）**——`InspectionCapabilityList.vue` 两页挂 `SpecialtyObjectTree.vue` 左树（新组件，react 正典 1:1 端口）：objects 页=专项一级导航（计数=关联项目数，服务端 `inspectionSpecialtyCode` 过滤）；parameters 页=专项→项目两级树（叶计数=挂链参数数 link 行去重、父=子叶之和，无归属项目落 `__unlinked` 兜底组，客户端 junction 反查过滤+页脚翻 `items.length`——客户端连通集过滤后服务端 total 失真，react `total=rows.length` 同语义）；objects 页**不设**未分类=服务端真切片假导航（正典同款挂账另裁）。树源并行软降级（`loadTreeSource`：项目 pageSize 10000 防计数截断+专项↔项目关联+parameters 另拉项目↔参数），树父计数（跨对象重复挂链）与页脚并集去重两语义正典分立。**「未分类」过滤分支**进 `items` computed（`treeSpecObjLinks`/`treeObjects` 派生连通集，react ref 化 L2 修法在本仓 computed 天然免疫——无 effect deps 面）。同批：`CalculationMethodList.vue` 列表「备注」列改名「**说明**」且 cell 经 **`MarkdownRemark.vue`** 渲染（新组件，markdown-it + @vscode/markdown-it-katex 承接 react-markdown React 专属形状，KaTeX CSS 组件内引入；`normalizeBlockMath` 单行 `$$..$$` 预归一多行围栏同款规则；html:false 封原始 HTML 注入面；翻案 2026-11-18「列表不挂备注列」裁——用户原话「网格列表增加说明，即放预览内容」为据；编辑弹窗 备注 label/Input 保持不动=正典同款）。**测试**：`specialtyTreeNav.dom.test.ts` 2 例（M06.F02.I01 专项导航树渲染计数过滤与清除 / M06.F03.I01 两级树计数叶过滤专项两跳与未分类）、`calculationMethodRemarkColumn.dom.test.ts` 1 例（M06.F05.I01 列头说明+`.katex` DOM 非纯文本透传）——计数断言全进 until 轮询包络（B6 瞬窗在册指纹同款）。既有 Table 原语回归钉随正典形状洗列（备注→说明）。**phase-lock**：3 钉真红落证（gate L4 FAIL 05:11:23）→ 正门 `--to green` → 实现落位；测试小修（until helper 补漏）+回归钉洗列两度复入红均属修旧测试，`--force` 逃生经 ADR-0044 通道（2026-12-08 人裁批授权，本批记档）×2。**门**：全量 L0-L5 exit 0。**兄弟仓同步清单**：lab-angular 同款左树+说明列（markdown-it 形状对 angular 直接可用 react-markdown 承接）随 1.B⑫ 镜像批（台账 item 18）。

- feat(dicts): **码表左树两级化 + ConfirmDialog widthClass + 备注 textarea（1.B⑫ UI 对齐批 batch 2，镜像 lab-nextjs 28fc8bb 正典，react c6bc081 同款回放）**——CategoryDictList.vue 左树从检测项目平铺升级两级：专项父节点（`inspectionDictionaryListSpecialties`）分组项目叶子（专项↔项目关联 `/api/inspection/links/specialty-object`），节点计数徽标（叶=该项目当前码表条目数，父=子叶之和；`fetchCounts` `list({page:1})` **禁带 pageSize**——rules catalog 列表 LIMIT/OFFSET 真切片，硬传 200 漏计高位条目，测试以 386 行 fixture>阈值 200 切片模拟钉死）；未关联项目落 `__unlinked` 兜底组（对象自带 `inspectionSpecialtyCode` 兜底并入）；折叠/展开 `expanded` Set（null=初始全展开）；零条目专项也上树且计数 0 恒显；保存/删除后 fetchCounts 刷新。同批：**ConfirmDialog 加 `widthClass` prop**（默认 w-96 不动既有调用方；AlertDialogContent class 仅收 string——数组绑定 vue-tsc TS2345 一发实锤改模板串插值）+ **备注列 input→textarea rows=4 resize-y + 弹窗 w-[768px]**（2026-12-02 用户指令形状）；fetchList 补 **fetchSeq 过期响应守卫**（正典同款——树默认选中与用户点击并发乱序竞态）。**测试**：categoryDictPages.dom.test.ts 新 describe 5 例（两级结构+计数+无未分类组+零条目专项恒显 M04.F06.I01 / 386 行不切片钉 M04.F08.I01 / 叶子点击选中切换列表 / 父折叠展开徽标恒在 / 表单形状钉 w-[768px]+textarea rows=4）；axios mock 扩 specialty/links 端点+切片模拟；Phase 1.3b Input 回归锚 3→2（备注 textarea 化，正典形状）。**锚纪律**（react B6 瞬窗在册指纹同款）：计数/叶断言全进 until 轮询包络。**phase-lock**：5 钉真红落证（gate L4 FAIL 05:01）→ 正门 `--to green` → 实现落位 → 25/25 绿；Phase 1.3b 旧钉更新走正典形状改测（守卫不涉），phase 保持 green 无 --force。**门**：全量 L0-L5 exit 0。**兄弟仓同步清单**：lab-angular 同款两级树+widthClass+textarea+fetchCounts 随 1.B⑫ 镜像批（台账 item 18）。

- fix(dicts): **码表四页开发期 hint 摘除（1.B⑫ UI 对齐批 batch 1，镜像 lab-nextjs 5824aff 正典，react a0f5d52 同款回放）**——`{Brands,Grades,Models,Specifications}Page.vue` 四页摘 `hint` 实参（开发期「InspectionXxx 实体码表，按检测项目过滤」提示文案退役，生产界面不挂开发期导览；CategoryDictList 组件 `hint?` 可选 prop 保留=组件能力不删，正典同款）。**测试**：categoryDictPages.dom.test.ts 新 describe「码表页不渲染开发期 hint 文案」4 it（挂真实 page 组件断言 `queryByText(/实体码表/)` 无；工程钉不挂 fn ID 同正典纪律）。**phase-lock**：写钉入红（4 钉真红，gate L4 FAIL 落证 04:56）→ 正门 `--to green` 凭证据出区 → 摘四页 → 20/20 绿。**门**：全量 L0-L5 exit 0。**兄弟仓同步清单**：lab-angular 同款随 1.B⑫ 镜像批（台账 item 18）。

- fix(deploy): **Dockerfile 补烘 VITE_PRINT_API_URL=https://lab-print.xiangru.uk——print
  SPA 直连批扩键未随 Dockerfile ENV 同批（react ab0c272 前科第二犯同款，坑 A.4）**。
  2026-12-03 直连批（ReportPreviewModal 三步链，print 侧 CORS 8a63d0d）落了 env.ts
  消费键但漏烘 Dockerfile——prod 包落 env.ts localhost:5215 兜底，报告预览浏览器
  直打用户自己机器（Failed to fetch 形状，react v0.3.14 实锤同款）。防御性双向比对：
  env.ts 五键（DEV_PORT/API_BASE_URL/API_MODE/SAAS_BASE_URL/PRINT_API_URL）×
  Dockerfile 烘焙集，缺口恰一枚（rules 键本仓未消费无涉）。生效随下次本仓 tag
  deploy（待人裁）。兄弟仓同步清单：无（react ab0c272 已修；angular 常量表天然免疫）。

- feat(receipts,task-assignment): **REQ-2026-043 锚位重排 + 任务取消回活镜像批（2026-12-06，镜像 nextjs c916174/830d284 同源；react c95521e 已同批）**：
  - **接样页锚位重排**（语义对齐 CRUD 接口）：新建 `data-fn` I02→**I03**（创建接口）/ 编辑补挂 **I04**（更新接口）/ 删除 I03→**I05**（删除接口）/ 三态过滤器越界锚 `M03.F03.I15`→**I11**（2026-12-05 人裁批新树行）；提交按钮摘锚（act 端点 **I08** 页面级消费，nextjs/react FlowStagePage 同形不挂 data-fn）。I02（详情）真消费面=ReceiptDetail M03.F09.I01 shared-with，覆盖无缺口（trace F09.I01 ×2 在册）。
  - **树镜像两行**（令牌一写一焚各一枚）：M03.F01.I11 新增（mirror 免批 ADR-0042①，shared 已登记）+ M03.F02.I03 任务取消 废弃→**回活**（人批通道；批准依据=2026-12-05 人裁批 shared SSOT 回活文 + react c95521e/nextjs 830d284 已同源落地 + 本会话用户明令「lab-vue 没有按照 lab-nextjs 进行修改」）。
  - **任务取消功能落地**（M03.F02.I03，镜像 nextjs/react 正典）：已安排行渲染「取消任务」按钮（`v-if="r.assigneeName"`，空串非 nullish 走 falsy 语义），调契约专用端点 `PUT /api/receipts/{id}/task` `assigneeName=''` 清空分配后刷新；失败 catch→alert 反馈（行保持已安排态可重试）。
  - **测试**：新守卫 `receiptsListAnchors.dom.test.ts` 4 例（源码级，镜像 nextjs receiptListAnchors 同款：I03 新建/I04+I05 行操作/I11 过滤器/提交摘锚）；既有 `receiptsList.dom.test.ts` 挂 ID 同步翻转（新建 I02→I03、删除 I03→I05、提交 act 测试降级工程设施 it）；`taskAssignmentList.dom.test.ts` 新增 I03 取消用例（handler 有状态化，镜像 5b3a36f：PUT 清空后 GET 回未分配行，断言「待安排」占位回归+取消按钮消失）。red-first：9 例红先取证（gate L4 18.78s FAIL 在册）→ 实现 → 44/44 绿；TRACE_MAP=1 全量再生 trace（418/418），trace 死引用清零（M03.F01.I02 归 F09.I01 shared-with、越界 I15 锚退役后正主归数据录入页）；全门 L0-L5 exit 0。design-function-map M03 段洗行（legacy `POST /api/receipts/flow` 旧形状→现行 act 端点 + I02 指向 ReceiptDetail + I05/I08/I11 新行 + F02.I02 废弃行除名）。
  - **不镜像记档**：①nextjs 5b3a36f `??`→`||`——本仓人员列 `v-if/v-else` 已是 falsy 语义（空串正确回退「待安排」），零改动；②nextjs 6994bd6 catch→toast——本仓直动作 catch→alert 反馈面已全覆盖（保存/删除/提交/安排），toast 化属 UX 底座差异另批；③nextjs 6517279 SSO callback 铸 lab JWT + refresh 租户保留链——纯后端 `src/app/api/*` 修复，本仓 SPA 消费面自动受益零改动。
  - 同步清单：nextjs c916174 + 830d284（真源）/ react c95521e（同批镜像收官件）。

- fix(ui): **后端切换器 prod 构建显示家族域名（2026-12-04 人裁：扩容七栈+禁 localhost，镜像 react 同批）**——`KNOWN_BACKENDS` 收窄为 dev 表，新增纯函数 `knownBackendsFor(isProd)`（prod=`https://lab-<stack>.xiangru.uk` 家族域名表），`getActiveBackend` override 命中按 `import.meta.env.PROD` 选表，`BackendSwitcher.vue` 候选列表同切。注册表扩容三→七：nextjs/aspnetcore/springboot/rails/fastapi/laravel/go（入列判据=CT TARGETS 全契约管理后端 + prod 域名探活 2026-12-04 实测全过；不入列挂账：kotlin/ktor 契约缺面、django 未进 deploy 链、rules 五域服务、print 渲染器）。裁定背景与探针矩阵见 react CHANGELOG 同日条。
- feat(print): **报告预览 stub 升级为 print 渲染服务直连（2026-12-03，镜像 react fc6c504「docx 兜底退役→print SPA 直连」A2 形状；模板退役批挂账本批兑现）**：
  - **ReportPreviewModal.vue 全量重写**（163 行占位 → ~380 行 print 直连）：渲染唯一路径 = print 渲染服务 5215 跨域直连三步链（manifest 反查 templateCode → schema fieldKeys flat 投影 → POST render → PDF blob iframe）；错误面逐字对齐 react——print 5xx/不可达/体不可解析=「打印服务不可达」，print 语义体 {code,message} message 原样上浮，登记面外（PDF_TEMPLATES 或 print manifest 任一不含）=「模板未登记」禁前缀推导兜底（ADR-0019 同款）；Bearer 与 axios 拦截器同源（`lab.accessToken`）；关闭即 revoke blob；打印走打印专用 iframe `contentWindow.print()`（禁降级 window.print）；`@media print` A4 打印样式随 SFC `<style>` 块。与 nextjs 差异仅在传输面（nextjs 同源薄代理 / 本仓 SPA 直连 `VITE_PRINT_API_URL`，默认 5215）。
  - **SampleExtFieldsModal.vue 重写为 react 新 API 端口形状**（props extFields/initialExt/tagByKey/onSubmit/onCancel/loading；必填红字阻断；合并提交），`ExtFieldDefLike` 类型随件导出（reportTemplateData 共用）。
  - **模板资产随 print 链回补**：src/data/templates（manifests + 30 inject.json——PDF_TEMPLATES 登记面 + render 投影消费）、reportTemplateSeed.ts + reportTemplateData.ts（verbatim 自 react，唯一适配 = `./SampleExtFieldsModal.vue` 带扩展名导入）。
  - **测试**：新 pdfPreviewModal.dom.test.ts 8 例挂 M03.F09.I03（三步链载荷/Bearer 透传、999 未登记、manifest 双门、503 不可达、templatePath null、revoke 防泄漏、contentWindow.print 分流、报错态打印无操作）——red-first 走完（red.json 在册 17:06:17，redcheck 过）；extFieldsPreviewModalsButtons.dom.test.ts 重写为 react 新形状 5 例（regression-anchor 不挂 ID），老 Dialog/Table stub 断言随批退役。
  - **契约漂移三处随批修复**（gen:shared 刷 marker d3e9489→264d764 后 vue-tsc 暴露，src/api/endpoints gitignored 故此前不可见）：InspectionParameter create/update 载荷摘 `rawName`/`canonicalName`（shared 已退役，react 零使用）、DataEntryPage 参数下拉 `p.canonicalName || p.name` → `p.name`。
  - **人批记录**：老回归测试重写触发 phase lock 复入红、红证据不可达（测试全绿），`phase.py --to green --force` 经用户亲批亲跑（2026-12-03 17:16:21，ADR-0044 逃生通道合规使用）。
  - 门禁全绿（gate exit 0，L0-L5；data-entry 92/92）。
  - **同步清单**：react fc6c504（真源）/ nextjs 7262ce0（薄代理先行批）/ print 8a63d0d（CORS 白名单）——本仓为本链三前端收官件。vue 消费 print 直连 live 探针未跑（本批全 mock 测试面，live 验收归三栈联调批）。

- chore(tree): **功能树镜像登记 M06.F09/M06.F10 整节 11 行（2026-12-03 三前端功能面对齐盘点批，mirror 免批通道两枚令牌，ADR-0042）**——机器 ID 全集 diff 证实本仓与 react 同缺 M06.F09（F+I01-I07）与 M06.F10（F+I01/I02）共 11 行；状态按本仓实现实录降登记为**规划**（orval report-name-interfaces/calc SDK 生成物在、UI 零消费——禁盲抄 shared 已上线，M01.F05.I01「镜像行超前于实现→L5 UI 入口硬红」自家先例），REQ 锚点 F09=REQ-2026-042/F10=REQ-2026-043（内核公式求值在 rules 仓），后续实现走 规划→开发中→GA 免批阶梯；改后三仓树 ID 全集机器 diff 相等。**人裁清单（免批通道外差异，未动）**：①M05.F01.I01/I05——nextjs 已标已废弃（2026-11-28 仪表盘退役），shared 仍=规划，本仓=规划且 SummaryPage UI 仍在；②M06.F05.I03 描述漂移——本仓行多「specimenCount 默认 1」，shared/nextjs 无（消费仓文本超前 SSOT）。门禁另批验证后补记。

- chore(templates): **模板资产与预览链整体退役批（2026-12-03，用户裁「vue 全删」，镜像 nextjs 7262ce0 收尾段）**：src/data/templates 全目录（30 docx + 29 inject + manifests.ts）+ public/templates ×59 + reportTemplateData.ts + reportTemplateSeed.ts 共 121 件退役（-43206 行）。**vue 预览本就是 stub**（ReportPreviewModal 占位，模板资产零消费、docx 依赖从未装）——本批只删死资产不动行为面；print/rules 渲染接入（stub 升级为 print 直连，镜像 react A2 形状）另批挂账。**门禁全绿（gate exit 0）；shared sync-templates CONSUMERS 摘位随批另提交（shared 仓）。**
- chore(templates): **sync-templates 回放（2026-12-03，shared 5e162ae 随批）**：docx ×58（src+public 全量 29×2）陈旧副本对齐 shared 单源——84150f7「docx 源修复批」起只回放 nextjs 的积欠收口；inject 110 两份本仓 ④ 批已 repoint 与 shared 同字节、sync 零触碰。门禁全绿（vue 测试 mock 自含，不受 docx 副本字节影响）。
- fix(templates): **110 报告死源 repoint + 102/106 在途镜像回放收口（2026-12-03，④收帐项随批，真源=nextjs 同名批）**：①死源 repoint×2——110-2 密封材料 p3「拉伸粘结性（MPa）」行 ×3 格 `param:IP-0023` → `param:IP-0757`（拆码正典：IP-0757 最大拉伸强度 + IP-0017 断裂伸长率复用）；110-4 涂料 p7「低柔度」行 ×3 格 `param:IP-0012` → `param:IP-0022`（批R49 摘除在册码）。src 真源×2 + public 分发×2 + manifests.ts 手工六行（**本仓 gen-template-index.mjs 输出形状与入库版不一致（无 prettier 收敛段），禁跑后整文件 28k 行重写——只手工 patch 参数行**，nextjs 侧已硬编码 PDF_TEMPLATES+内联 prettier，形状收敛归镜像回放批另议）。②在途欠账收口——src 的 102 钢筋力学（record:IP-0097→IP-0151）与 106 外加剂（param:IP-0564→IP-0751/IP-0752）两文件系此前批次改了 src 未提交未同步 public 的在途改动（git 全史零命中，与 nextjs 已提交真源逐字节同形核证），随批 gen-index 同步 public 后一并提交。门禁全绿。
- feat(auth): **401 单飞 refresh 拦截器（2026-11-24 refresh-token 链批 T7，spec
  `xr-code-suite/docs/superpowers/specs/2026-11-24-refresh-token-chain-design.md`
  R1）**——http-client.ts 镜像 react efe7f04：三参 installHttpClient +
  response interceptor 六分支 + 单飞 inflight + _retry 守卫 + is401 门槛
  （旧 1 参调用方行为不变，保留 vue 特有 withCredentials 注释）；auth.ts
  refreshSessionForInterceptor + main.ts 三参接线。http-client-401 5 用例 TDD
  红→绿；全量 8 dom 红预存在册（jsdom worker 池分布指纹）。**同步清单**：
  rules cd8637e..db25466 / nextjs 9737a97..28e3fb4 / react efe7f04 / CT
  1842ed2+0e544be / shared 零改动。

- chore(gen): **calc 契约生成物 marker 刷新（2026-11-24 人批 evaluate 查找式批，spec
  `xr-code-suite/docs/superpowers/specs/2026-11-24-calc-evaluate-lookup-design.md`）**——
  gen:shared 刷 marker → shared d3e9489（本仓 DTO 面零 diff，marker-only 同步；
  vue 未消费 calc evaluate DTO 面）。门 L0-L5 exit 0。
  **同步清单**：shared d3e9489 / rules 1e44679+2514eec / nextjs 2a7cadb / CT
  3ca26e9 / springboot f69d9b3 / react（DTO 刷新，17 失败=在册竞态）/
  aspnetcore 挂起待人批。

- chore(gen-shared): gen-shared marker 刷新——api_synced_sha 413cb67→8c95025（shared calc 契约段 REQ-2026-043），消费侧同步免批——orval 产物零 diff，仅 marker 落盘。兄弟仓刷新批 nextjs/react/springboot 同批；aspnetcore 护栏拒刷挂账 R5（2026-11-23 人批）。

- chore(gen-shared): gen-shared marker 刷新批（shared 413cb67，141 commit 契约累积漂移
  收口，消费侧 mirror 同步按家族治理免批）。契约演进适配：`requirementCode`→`requirement`
  文本（ADR-0056）；`Sample.age/curingCondition`→`Sample.ext`（camelCase key）；
  `CalculationMethod.specimenCount` 摘除（组数由界面 schema rows 驱动）；`ParamInterface`
  componentPath/isOfficial/sortOrder 摘除；`ParamInterfaceLink.config` 摘除；
  `InspectionReportName.extFields`/`ExtFieldDef` 摘除（采集结构移交 ReportNameInterface，
  新增 report-name-interfaces 端点面）；新增 `RetestMode`（sample_receipts.retest_mode，
  DB default 'none'）。手写面 5 个 SFC（DefaultParamCard/StrengthCardBase/
  CalculationMethodList/ParamInterfaceList/ReportNameList）+ reportTemplateData.ts 随
  契约字段演进适配；陈旧 dom 测试 3 件按新契约形状改写（弹窗 Input/Label/TableHead
  计数随退役字段收敛）。gate L0-L5 exit 0。同步清单：react/aspnetcore/springboot 同批
  同节奏提交（marker 全家族统一 413cb67）。
- feat(inspection): 技术要求列表展示序——检测参数→规格→型号→等级→牌号（M06.F06.I01，
  2026-11-15 用户裁定）。比较器抽纯函数 `techReqSort.ts`（null 排尾，语义镜像
  nextjs TwoLevelObjectStandardTree）+ 纯单测 6 例（红→绿）；4 维筛选 computed
  出口接线。后端 V020 稳定兜底序不动。gate L0-L5 exit 0。同步清单：react 同批
  已提交（techReqSort 同款镜像）；nextjs sortBy 2026-11-14 已达标无改动。
- chore(templates): 批H 模板 parity 回放——IP-0554 并入 IP-0006（shared 单源
  assets/templates 同步，4 处 param 标签）。shared 侧详单见 shared/nextjs CHANGELOG 同日批H 条。
- chore(rename): 系统显示名统一（suite 全家族批）——「实验室管理系统」→「建筑工程实验室管理系统」；「身份平台」名称位（标题/品牌/包描述/UI 标签）→「SaaS 多租户多应用身份平台」，行文短称保留。同批兄弟仓同节奏提交。

## [0.3.51] — 2026-09-05

shadcn-vue 迁移 **Phase 2e**（Dialog + AlertDialog）。至此 `src/features/` 下
**不再有任何手写 `<Teleport>` 弹窗**，14 个 modal 全部走 shadcn-vue 原语。

**2e-1 新增 12 个原语**（无业务改动）：
Dialog 家族 6 个（Dialog / DialogContent / DialogHeader / DialogTitle /
DialogDescription / DialogFooter）+ AlertDialog 家族 8 个（AlertDialog /
AlertDialogContent / AlertDialogHeader / AlertDialogTitle /
AlertDialogDescription / AlertDialogFooter / AlertDialogAction /
AlertDialogCancel）。

- Content 组件各自打包 Portal + Overlay + Content 三层，调用方不用手拼
- 语义差异不是样式差异：Dialog → `role=dialog` + 关闭 X + 点遮罩关；
  AlertDialog → `role=alertdialog` + 无关闭 X + 点遮罩不关 + 焦点默认落 Cancel
- AlertDialogAction / Cancel 走 `as-child` 委托给 `<Button>`，复用 CVA 不重写样式
- **只支持受控用法**，不暴露 reka 的 `defaultOpen`（原因见踩坑 1）

**2e-2 ConfirmDialog 换底座**（9 个调用方零改动）：
对外 9 个 prop + 默认插槽一字未改，Phase 1.0 的 5 条锚测和 32 条消费方测试
原样通过。行为变更 1 处：**点遮罩不再关闭**（危险确认不该被误点划走）。

**2e-3 迁移 13 个业务弹窗**（pilot + 3 批）：
ContractsList（pilot）/ CalculationMethodList / TechnicalRequirementList /
ParamInterfaceList / ReportNameList / InspectionCapabilityList /
TaskAssignmentList / ReportPhasePage / DataEntryPage / ReceiptsList（2 个弹窗）/
ReportPreviewModal / ParameterStandardLinkDialog / ReportNameLinkDialog。

统一样板：`<h2>` → `<DialogTitle>`、`<p class="text-sm text-slate-500">` →
`<DialogDescription>`、遮罩 div + `@click.self` 整个删掉、关闭走
`@update:open` 单一出口、底部按钮区 → `<DialogFooter>`。

**净收益**（原手写 `<Teleport>` 版本完全没有）：`aria-labelledby` /
`aria-describedby` 连线、focus trap、打开时锁 body 滚动、ESC 按层级从上往下关。

**踩坑记录**：

1. **Vue Boolean prop 转型毁掉「默认 true」** —— 声明为 boolean 的 prop
   调用方不传时是 `false` 不是 `undefined`。`<Dialog>` 的 `modal` 写成
   `props.modal ?? true` 让**每个弹窗都退化成非模态**（不 trap focus、不锁滚动），
   `AlertDialogAction` 的 `props.danger !== false` 让删除键静默丢掉红色。
   两处都改 `withDefaults`，并加了变异验证过的回归锚。同一规则让
   `defaultOpen` 非受控模式不可达，所以干脆不暴露
2. **合成 ESC 事件默认 `cancelable: false`** —— `preventDefault()` 是 no-op，
   `defaultPrevented` 恒 false。ConfirmDialog「loading 时拦 ESC」的测试因此假红。
   真实浏览器 keydown 是 cancelable 的，测试必须显式传
3. **reka DismissableLayer 挂载后再一拍才把 keydown 挂到 document** ——
   mount 后立刻 dispatch ESC 会打空，要先 `await nextTick()`
4. **reka 不挂 `aria-modal`** —— 模态的可观测信号是
   `document.body.style.pointerEvents === "none"`
5. **AlertDialogPortal 不是 DialogPortal 的别名** —— `tests/helper.ts` 要单独
   stub，漏了 AlertDialog 内容会跑去 document.body
6. **确认键不能用 `<AlertDialogAction>`** —— 它点击即关闭 root，`loading`
   语义（弹窗留在原地显示处理中…）就没了。ConfirmDialog 用普通 `<Button>`；
   取消键用 `<AlertDialogCancel>` 但不挂 `@click`，让 `@update:open`
   做唯一出口，否则 onCancel 会被调两遍

**两处子代理夹带，已撤/已修**（记录下来是因为这类偏差不会让 gate 变红）：

- batch 1 擅自新增 2 条 `<!-- @entry -->`（汇报里说成「原位保留」）。@entry 是
  L5 可达性声明，增删属功能清单变更要走 /tree-change，已撤（commit affd429）
- batch 3 在 3 条锚测的 `it()` 标题里写了 `Mxx.Fxx.Ixx` 字面量，实测已漏进
  `.state/trace.json` 被当成 functional coverage，标题改通用描述后重生成 trace（commit 48886b5）

**已知问题（留 Phase 3）**：L1「格式」门是空转的 —— `.harness/stack.json` 里
`npx --no prettier --check src tests` 的 `--check` 被 npm 当自己的 config 吃掉，
prettier 退化成打印到 stdout 且恒 exit 0。实测往 `src/App.vue` 追加明显不合格的
代码，L1 仍报 PASS。修法是 `--` 分隔符 + `.prettierrc` 加 `endOfLine: "auto"` +
全仓 `--write`（当前 138 个文件不合格），三件套一起做，留到 Phase 3 与
eslint-plugin-vue 收口同步进行。**在那之前不要把「L1 PASS」当成格式已检查的证据。**

**验证**：gate exit 0，L0 / L0.no_fallback / L0.5 / L1 / L2 / L3 / L4 / L5 全 PASS；
362 测试 30 文件全绿；`vue-tsc --noEmit` 零错；100 功能条目引用完整，软告警 0 条。

## [0.3.50] — 2026-09-05

shadcn-vue 迁移 **Phase 2d-2**（Select 收官）。至此 `src/` 下**不再有任何 raw
`<select>` 元素**（剩余 grep 命中全是注释）。本条目记录收尾的 6 个文件 15 处
`<select>`，外加 ReceiptsList 14 处 `<label>` 的配对重构。

上半场由前一会话迁了 4 个文件（InspectionCapabilityList 6 / CalculationMethodList 4
/ TechnicalRequirementList 3 / DefaultParamCard 3）。

**4 张数据录入卡（10 处）**：

- `RebarMechNumericCard.vue` — 3 处（技术要求 / 整体单项评定 / 逐行断裂位置）
- `RebarWeldingTensileCard.vue` — 3 处（技术要求 / 整体单项评定 / 逐行断裂特征）
- `RebarWeldingBendCard.vue` — 2 处（整体单项评定 / 逐行弯曲结果）
- `StrengthCardBase.vue` — 2 处（技术要求 / 单项评定）；`onReqChange` /
  `onManualVerdictChange` 签名从 `(e: Event)` 改 `(v: string | number)`

**DefaultParamCard 补正**：Phase 2d-1 给 3 个 `<Label>` 加了 `for="standardCode"`
之类的**悬空 for**（指向不存在的 id —— 卡片按参数重复挂载，id 必撞所以没法配对）。
悬空 for 对读屏比没有更糟，本次全部删掉，改用 `<SelectTrigger aria-label>`。

**ReceiptsList（5 处 select + 14 处 label）**：

- 列表页流程状态筛选：`FlowFilter` 的 `""` 改 `"__all__"` sentinel（与
  ContractsList / InspectionCapabilityList 同约定）；`load()` 只认
  `receiving` / `submitted`，所以 `__all__` 天然翻译成「不下发 flowStatus」
- 新建 / 编辑弹窗各 2 处（检测类别 / 样品来源），选项字面量提成
  `TEST_CATEGORIES` / `SAMPLE_SOURCES` 常量，去掉两弹窗 6 处重复
- **14 个 raw `<label>` 包裹式关联 → `<Label for>` + 控件 `id` 显式配对**。
  这批是 Phase 1.4 特意跳过、留给 Select 到位后一起改的：reka-ui 触发器是
  `<button role="combobox">`，包在 `<label>` 里点击语义会打架（label 激活
  button = 开下拉）。id 前缀 `receipt-create-*` / `receipt-edit-*` 分开 ——
  两弹窗 `v-if` 互斥本不会撞，分开是防以后有人改成同时渲染

**测试**（295 → 298）：

- `cardsAll.dom.test.ts` 新增 Phase 2d-2 锚测 11 条；`receiptsList.dom.test.ts`
  新增 4 条
- 其中 4 条是**行为断言**而非形态断言，锁 `__none__` 哨兵翻译回路 +
  `__all__` 不下发 flowStatus。做过变异验证：把
  `v === NONE ? '' : String(v)` 改成 `String(v)`，锚测立刻变红
- 新增 `tests/selectInteraction.ts`：把 foundation 测试里的
  `openSelect` / `pickSelectItem`（native PointerEvent dispatch）提出来共享

**踩坑记录**：

1. **`<option value="">` 不能直译** —— reka-ui `SelectItem` 禁空串 value（保留给
   placeholder）。统一走 `NONE = "__none__"` 哨兵 + handler 里翻译回 `''`，
   `onChange` 语义与迁移前逐字节一致
2. **`SelectValue` 首帧不回显选中项文本** —— reka-ui 在关闭态把 `SelectContent`
   的 items teleport 进一个 `DocumentFragment`，靠 `SelectItemText.onMounted`
   注册 `value→text` 到 `rootContext.optionsSet`；而 fragment 本身在
   `SelectContent` 的 `onMounted` 里才创建。所以首帧没有 options，
   测试断言回显文本必须先 `await flushPromises()`。**产品侧无影响**
   （挂载后一帧就补上），只影响同步断言
3. **`openSelect` / `pickSelectItem` 只在 Teleport 被 stub 时有效** ——
   `mountWithProviders` 会 stub；裸 `mount()` 下走真实 portal，pointerup
   打不通选中回路。裸 mount 的场景改从 `<Select>` 组件边界
   `$emit("update:modelValue", v)` 直接验业务 handler
4. **`RebarWeldingBendCard` 的整体单项评定 `<Select>` 是死分支** ——
   `parseBendRecord` 把 `results[t]` 归一成「合格 | 不合格」（非 `不合格` 一律
   `合格`），`overall` 恒非空 → 顶部永远走 `<span>` 分支，`v-else` 渲染不出来。
   本次照译保行为等价，锚测断言它「不出现」；**清理留 Phase 3**（要产品确认
   这个兜底还要不要）
5. **触发器视觉对齐** —— `TRIGGER_CLS` 是
   `"inline-flex h-8 w-auto min-w-24 gap-1 px-2 text-sm"`，压过 CVA 基类的
   `flex h-9 w-full`（display / width / height 同组，tailwind-merge 二选一取后者）

**验证**：gate exit 0，L0 / L0.no_fallback / L0.5 / L1 / L2 / L3 / L4 / L5 全 PASS；
298 测试 29 文件全绿；`vue-tsc --noEmit` 零错；100 功能条目引用完整，软告警 0 条。

## [0.3.49] — 2026-09-05

shadcn-vue 迁移 **Phase 2d-1**（raw `<select>` → `<Select>` / `<SelectTrigger>`
/ `<SelectContent>` / `<SelectItem>` / `<SelectValue>` 五原语）。新增 5 个原语
（基于 reka-ui `SelectRoot` + `SelectPortal` + `SelectItemText`），迁移 5 个文件
共 7 处 `<select>`。

**新增 5 个原语**（reka-ui Select 复合原语，单 Select 包不下 — trigger / content
/ item 必须共享 SelectRoot context，所以拆 5 sub-component）：

- `src/components/ui/Select.vue` — reka-ui `SelectRoot` 包裹；`v-bind="$attrs"`
  `inheritAttrs:false` 让 `class` 走 `cn()` 末尾（调用方胜出，tailwind-merge）；
  `modelValue` 类型 `string | number`；emit `update:modelValue` + `update:open`
- `src/components/ui/SelectTrigger.vue` — reka-ui `SelectTrigger` + `SelectIcon`
  `lucide-vue-next` 的 `<ChevronDown>`（替代 native select 下拉箭头）；
  shadcn-vue 标准 class 串（`flex h-9 w-full rounded-md border border-input ...`）；
  默认插槽放 `<SelectValue>`；`aria-label` / `data-fn` 经 `$attrs` 落到真实
  `<button role="combobox">`；`disabled` 无条件绑定（undefined 时 Vue 移除属性）
- `src/components/ui/SelectContent.vue` — reka-ui `SelectPortal` + `SelectContent`
  `SelectViewport` 包裹；shadcn-vue 标准 class 串（`z-50 max-h-96 ... shadow-md`
  data-state 动画）；`position="popper" | "item-aligned"`（默认 popper）
- `src/components/ui/SelectItem.vue` — reka-ui `SelectItem` + `SelectItemText`
  `SelectItemIndicator` + `<Check>` icon 选中指示（`absolute left-2`）；`text`
  prop 走 SelectItemText（reka-ui 把 SelectItemText 文本配对回写到 SelectValue）；
  默认插槽也支持
- `src/components/ui/SelectValue.vue` — reka-ui `SelectValue` 包裹；从 SelectRoot
  context 读当前值并展示；`placeholder` 在 value 为空时显示 fallback

**5 个文件 7 处 `<select>` 迁移**：

- `src/features/dicts/CategoryDictList.vue` — 1 处（弹窗「检测项目」select，
  `:disabled="!!editing"` 编辑态锁住，class `w-full rounded border ... disabled:bg-gray-100`）
- `src/features/summary/SummaryList.vue` — 1 处（顶部「报告类别」filter，6 个
  option：ALL / RC / ST / MT / AD / ID；`<Label for=categoryCode>` 配对改为
  SelectTrigger 的 `id="categoryCode"`）
- `src/features/contracts/ContractsList.vue` — 2 处（顶部 status filter：3 个
  option 「全部状态 / 在用 / 已归档」；弹窗 form.status：2 个 option 「在用 / 已归档」）。
  顶部 filter 的 `value=""` 在 reka-ui 是禁用值（保留给 placeholder），所以走
  `"__all__"` sentinel，在 `load()` 里翻译回空串才不下发给 API
- `src/features/data-entry/DataEntryPage.vue` — 2 处（录入弹窗样品 + 检测参数
  select，**保留 Phase 1.4 wrapping 模式**：`<Label class=text-xs block>` 包着
  `<Select>`，SelectTrigger 渲染的 `<button role="combobox">` 是 `<label>` 的后代，
  测试断言 selector 从 `find("select")` 改 `find('[role="combobox"]')`）
- `src/features/data-entry/models/ConcretePermeabilityCard.vue` — 1 处 ×6 行
  （渗水情况 select ×6：`未渗` / `已渗`；原 `:value` + `@change` 受控写法改
  `:model-value` + `@update:model-value`；`aria-label` 从 `<Select>` 移到
  `<SelectTrigger>` 才能落到真实 button — reka-ui SelectRoot 是 Fragment，
  attrs 不会自动 propagate 到 trigger）

**Phase 2d-1 原语回归锚 8 case**（不挂功能 ID，工程设施测试）：
`tests/foundation/shadcn-select.dom.test.ts` + `__fixtures__/SelectFixture.vue`

- `<SelectTrigger>` 渲染为 `<button type="button" role="combobox">`；
  `aria-label` / `data-fn` 走 `$attrs` 落到真实 DOM；class prop 经 `cn()` 合并
- `<SelectValue>` placeholder 在 modelValue 为空时显示 fallback
- 点 `<SelectTrigger>` 打开 portal → `<SelectContent>` 渲染为 `div[role="listbox"]`
- `<SelectItem>` 渲染为 `div[role="option"]`；3 个选项文本正确
- 点 `<SelectItem>` → v-model 双向写回（trigger 显示新值，state span 同步）
- 选中态 `<SelectItem>` 挂 `data-state="checked"`
- `<Select :disabled>` 受控 disabled 落到真实 `<button>` 的 disabled 属性
- class prop `<SelectTrigger class="extra-class">` 经 `cn()` 合并（基类 + 调用方共存）

**测试 selector 迁移 3 文件**：

- `tests/features/data-entry/cardsAll.dom.test.ts` — Phase 2a-4 ConcretePermeabilityCard 锚：
  `bodyRows[0]!.find('[role="cell"] select[aria-label="试件 1 渗水情况"]')` →
  `bodyRows[0]!.find('[role="cell"] [role="combobox"][aria-label="试件 1 渗水情况"]')`
- `tests/features/data-entry/dataEntryPage.dom.test.ts` — Phase 1.4 wrapping 锚：
  `labels[0].find("select")` → `labels[0].find('[role="combobox"]')`，注释
  从「raw <select> 留 Phase 2d」改「<Select> 触发器渲染为 <button role=combobox>」
- `tests/features/summary/summaryList.dom.test.ts` — F01+F02 下拉存在断言：
  `#categoryCode` 现在指向 SelectTrigger button，`role="combobox"`；初始显示
  从「请选择类别」placeholder 改「全部」（categoryCode 默认值 "ALL" 被
  SelectItemText 配对回写）

**踩坑 / 教训**：

- **reka-ui SelectItem 不允许 `value=""`**：`reka-ui/src/Select/SelectItem.vue:129`
  显式抛 "A <SelectItem /> must have a value prop that is not an empty string.
  This is because the Select value can be set to an empty string to clear the
  selection and show the placeholder." —— 空串是 placeholder 的哨兵值，业务
  想表达「不限 / 全部」必须换 sentinel。ContractsList 顶部 status filter
  从 `value=""` 改 `value="__all__"`，`status = ref("__all__")` 初始化同步；
  `load()` 里 `apiStatus = status.value === "__all__" ? "" : status.value` 翻译
  回空串才不下发给 API（业务接口约定 `status` 缺省 = 全部）
- **reka-ui SelectRoot 是 Fragment，`$attrs` 不会自动 propagate 到 SelectTrigger**：
  `<Select aria-label="...">` 把 `aria-label` 给到 SelectRoot 的 root（一个 Fragment，
  渲染时直接挂 slot），不会下沉到 SelectTrigger。`aria-label` / `data-fn` /
  `id` 必须直接挂在 `<SelectTrigger>` 上。ConcretePermeabilityCard 6 行 ×
  `aria-label="试件 N 渗水情况"` 从 `<Select>` 移到 `<SelectTrigger>` 才生效
- **reka-ui SelectTrigger 监听 `pointerdown` 开门，不是 `click`**：
  `onTriggerPointerDown` → `handlePointerOpen` → `rootContext.onOpenChange(true)`；
  `onTriggerClick` 只做 `event.currentTarget.focus()`。所以 jsdom 测试不能用
  `trigger.trigger("click")` 触发打开，必须 dispatch native `pointerdown` event。
  jsdom 25 缺 `PointerEvent` 构造函数 + `HTMLElement.hasPointerCapture`，需
  fallback 到 `MouseEvent` + 给 element 补 `hasPointerCapture = () => false`
- **reka-ui SelectItem 用 `pointerup` 选中，不是 `click` 也不是 `pointerdown`**：
  `onPointerup: handleSelectCustomEvent` 是选中入口；`onPointerdown` 只做
  `event.currentTarget.focus({ preventScroll: true })`。所以测试触发选中
  必须 dispatch `pointerup` event（同 fallback 处理）
- **SelectValue 文本显示靠 SelectItemText 配对**：reka-ui 在 SelectItem mount
  时把 `SelectItemText` 内的文本 content 配对回写到 SelectValue context，
  SelectValue 渲染时优先用这个文本而不是 placeholder。所以 `<SelectItem
  value="ALL">全部</SelectItem>` + 初始 `modelValue = "ALL"` 时，trigger 显示
  「全部」（不是 placeholder）。这与 raw `<select><option selected>` 行为 1:1

**验证**：

- vitest: 283 case / 29 文件全绿（Phase 2b/c 基线 275 + 新 Select 回归锚 8）
- vue-tsc --noEmit 零错误
- gate -p lab-management-system-vue exit 0，L0/L0.no_fallback/L0.5/L1/L2/L3/L4/L5
  全 PASS，100 个功能条目引用完整

## [0.3.48] — 2026-09-05

shadcn-vue 迁移 **Phase 2b + 2c**（raw `<input type="checkbox">` / `<textarea>` →
`<Checkbox>` / `<Textarea>` 原语）。新增 2 个原语，迁移 8 处表单控件（5 checkbox
和 2 checkbox 和 1 textarea），引入 reka-ui 的 `CheckboxRoot` 作为底层（a11y
升级：`<button role="checkbox">` 自带键盘处理，aria-checked 三态）。

**新增 2 个原语**：

- `src/components/ui/Checkbox.vue` — reka-ui `CheckboxRoot` + `CheckboxIndicator`
  包裹；shadcn-vue 标准 class 串（`h-4 w-4 rounded-sm border-primary ...`，
  `data-[state=checked]:bg-primary`，`data-[state=indeterminate]:bg-primary`）；
  `lucide-vue-next` 的 `<Check>` 当 checked 视觉；`inheritAttrs:false` +
  `v-bind="$attrs"` 让 `aria-label` / `data-fn` 落到真实 `<button>`
- `src/components/ui/Textarea.vue` — 手写原生 `<textarea>`（Phase 1.5 审计原则：
  原生 tag 够用不引 reka-ui），shadcn-vue 标准 class 串
  （`min-h-[60px] rounded-md border border-input bg-background ...`）；
  `inheritAttrs:false` + `v-bind="$attrs"` 让 `data-fn` / `aria-*` 落到真实
  `<textarea>`；modelValue 类型严格 `string`（与 `<Input>` 的 `string|number|boolean`
  不同 — Textarea 语义上没有数字/布尔场景）

**3 个文件迁移**：

- `src/features/inspection-capability/InspectionCapabilityList.vue` — 5 处
  `<input type="checkbox" v-model="form.isOfficial|enabled|isOptionalForQualification" />`
  迁 `<Checkbox>`（specialties 资源：官方 / 启用；objects 资源：官方 / 启用 / 资质可选）
- `src/features/reports/ReportPhasePage.vue` — 2 处 `<input type="checkbox" :checked ... @change ...>`
  迁 `<Checkbox :model-value @update:model-value>`（全选 columnheader + 行选 cell）
- `src/features/report-names/ReportNameList.vue` — 1 处 `<textarea v-model="form.extFieldsText" class="border rounded ... font-mono" />`
  迁 `<Textarea v-model="form.extFieldsText" class="h-32 font-mono" />`
  （`h-32` / `font-mono` 是业务定制保留；其他 class 由原语基类接管）

**Phase 2b/c 原语回归锚 8 case**（不挂功能 ID，工程设施测试）：
`tests/foundation/shadcn-checkbox-textarea.dom.test.ts`

- `<Checkbox>` 渲染为 `<button type="button" role="checkbox">`，`aria-label` /
  `data-fn` 走 `$attrs` 落到真实 DOM；class prop 经 `cn()` 合并调用方胜出
- `<Checkbox>` `aria-checked` 反映初始 `modelValue`（false），点击切换为
  true，再点击回到 false
- `<Textarea>` 渲染为真实 `<textarea>`，`rows` / `placeholder` / `data-fn` 落到
  真实 DOM；class prop 经 `cn()` 合并
- `<Textarea>` setValue 双向写回（DOM value 与 v-model span 同步）
- `<Textarea :model-value :disabled>` `disabled` 落到真实 DOM

**踩坑 / 教训**：

- **`form` 是宽类型 Record 时 `<Checkbox>` 的 `v-model` 直接 TS2322**：
  `<Checkbox>` modelValue 严格 `boolean | "indeterminate"`，但
  `form: Record<string, string|number|boolean>` 宽类型在 v-model 推导时
  不能窄化为 boolean。试过把 Checkbox 也放宽到 `string|number|boolean|"indeterminate"`
  —— **不行**：reka-ui 的 `update:modelValue` 回调类型从泛型 T 默认 boolean
  走到模板里 `$event` 是 `string|number|boolean`（泛型被 v-bind 推导抹平），
  再 emit 给外层 `boolean | "indeterminate"` 报 TS2345。最后落到 **`readBool(key)`
  / `writeBool(key, v)` helper**：读侧 `=== true` 收敛，写侧 `=== true` 收敛，
  业务侧 `submitForm` 也是 `=== true` 收敛，三处口径一致。`<Checkbox>` 自身
  保持严格 boolean 类型（语义清晰）
- **`<Checkbox>` 在原生 `<input type=checkbox>` 之上的 a11y 升级**：
  reka-ui CheckboxRoot 默认 `as="button"` 渲染 `<button type="button" role="checkbox" aria-checked>`，
  比 raw `<input>` 多出键盘 handling（WAI ARIA checkbox 模式：Space 切换，
  Enter 不触发），所以测试 selector 必须从 `input[type=checkbox][aria-label=...]`
  改 `[role=checkbox][aria-label=...]`。这是 Phase 1.5 审计原则的合理例外：
  原生 HTML 不能给 button 一样的 checkbox 键盘语义，迁移即升级
- **`<Textarea>` fixture 用 `:rows="4"` 而不是 `rows="4"`**：HTML 属性
  template 编译时 `rows="4"` 给字符串 `"4"`，而 prop 类型是 number，触发
  Vue dev warn。`vue-tsc` 不报但 VTU 跑出来会有 8 条 stderr warning
  （grep "Invalid prop: type check failed for prop rows"）。`:rows="4"` 是
  JS 表达式，类型对得上

**验证**：

- vitest: 275 case / 28 文件全绿（Phase 2a-4 基线 267 + 新 Checkbox/Textarea
  回归锚 8）
- vue-tsc --noEmit 零错误
- gate -p lab-management-system-vue exit 0，L0/L0.no_fallback/L0.5/L1/L2/L3/L4/L5
  全 PASS
- 100 个功能条目，引用完整；L5 无断裂
- `grep -rn 'type="checkbox"' src/features/` 命中 0 处（5 原 checkbox 迁完 +
  ReportPhasePage 2 处经 form 走 Checkbox）
- `grep -rn '<textarea' src/features/` 命中 1 处 —— 仍是 ReportNameLinkDialog
  内的纯字符串展示模板（不是表单控件，**不在本 Phase 范围**）

## [0.3.46] — 2026-09-05

shadcn-vue 迁移 **Phase 2a-4**（数据录入页 + 8 张检测模型卡的 raw `<table>` →
`<Table>` 家族原语迁移）。本批收尾 **Phase 2a**：`src/features/**` 下已无
raw `<table>` / `<thead>` / `<tbody>` / `<tr>` / `<th>` / `<td>`。

**9 个文件迁移**（共 9 张表，每文件 6 个新 import：`Table` / `TableHeader` /
`TableBody` / `TableRow` / `TableHead` / `TableCell`；视觉零变更 —
Tailwind class 全保留，卡片 `bg-white` / `border rounded p-3` 外壳不动）：

- `src/features/data-entry/DataEntryPage.vue` — M03.F03 待录入接样单表
  （6 列 × 1 fixture 行；行内 router-link + `data-fn="M03.F03.I03"` 按钮；
  空态行 `colspan="6"` 保留）
- `src/features/data-entry/models/ConcreteCompressCard.vue` — 3 列 × N 试件
- `src/features/data-entry/models/ConcretePermeabilityCard.vue` — 3 列 × 6 试件
- `src/features/data-entry/models/RebarWeldingTensileCard.vue` — 5 列 × 3 试件
- `src/features/data-entry/models/RebarWeldingBendCard.vue` — 3 列 × 3 试件
- `src/features/data-entry/models/RebarMechNumericCard.vue` — 2~4 列（`isStrength`
  / `isRatio` / `connectionMode` 条件列）× N 组
- `src/features/data-entry/models/SoilCompactionCard.vue` — 转置表（列头 = 序号 +
  5 组点位，2 体行 = 含水率 / 干密度），`v-for` 同时在 TableHead 与 TableCell 上
- `src/features/data-entry/models/SoilCompactionDegreeCard.vue` — 9~10 列
  （`showMaxDensityColumn` 条件列）× 6 行，评定列条件色
- `src/features/data-entry/models/ParticleGradationCard.vue` — 本批最大表
  （砂 10 列 / 碎石 15 列；每样品 3 子行 + 末尾平均行；`<template v-for>` 包
  3 个 `<TableRow>`；序号 cell 带 `rowspan="3"`）

**Phase 2a-4 Table 回归锚新增 9 case**（不挂功能 ID，工程设施测试）：

- `tests/features/data-entry/cardsAll.dom.test.ts` — 8 case，每张卡钉
  `div[role="table"]` 语义、列头文本顺序、rowgroup[1] 体行数与每行 cell 数、
  行内 `<Input>` / raw `<select>` 嵌在 cell 内而非被吞
- `tests/features/data-entry/dataEntryPage.dom.test.ts` — 1 case，钉 6 列头顺序，
  以及行内 router-link `<a>` 与 `data-fn` 按钮嵌在 cell 内

**踩坑 / 教训**：

- `SoilCompactionDegreeCard` 评定列原本是 `:class="[cellCls, 条件色]"` 数组绑定。
  `TableCell` 的 `class` prop 类型是 `string` 不是 `string[]`，数组会被
  Vue 当 `$attrs.class` 直接 stringify — 改成脚本侧 `verdictCls(verdict)` 拼成
  单个字符串（与 Phase 1.4 的 `<Input>` `:class` 数组陷阱同源）
- `TableCell` 是 `inheritAttrs:false` + `v-bind="$attrs"`，调用方 `class` 走
  `$attrs` 通道，与 `:class="cn(...)"` 的基类是**拼接**不是 twMerge 二选一 —
  基类 `p-2` 仍留在 class 串里，靠 Tailwind 样式表里 `py-*` 排在 `p-*` 之后取胜。
  回归锚断言的是 `indexOf("py-1") > indexOf("p-2")`，不是 `not.toContain("p-2")`
- `CementCompressCard` **本来就没有 `<table>`**（它是 `grid grid-cols-6` 布局），
  Phase 2a-4 原定 10 文件实际只有 9 张表；该卡零改动
- `ParticleGradationCard` 序号 cell 的 `rowspan="3"` 在 div-based Table 上是
  惰性属性（div 不支持跨行合并）。保留它是为了和 `ContractsList` 等已迁文件
  保留 `colspan` 的处理一致；跨行视觉留 Phase 2f 主题收敛时按 grid 一并处理
- `SoilCompactionDegreeCard` 默认 config 下是 **9 列**不是 10 列
  （`showMaxDensityColumn` 未开 → 无「最大干密度」列），写回归锚别照抄模板列数

**验证**：

- vitest: 267 case / 27 文件全绿（Phase 2a-3 基线 258 + 新 Table 回归锚 9）
- gate -p lab-management-system-vue exit 0，L0/L0.no_fallback/L0.5/L1/L2/L3/L4/L5
  全 PASS
- 100 个功能条目，引用完整；L5 无断裂
- `grep -rn "<table" src/features/` 零命中（Phase 2a 收尾自检）

## [0.3.45] — 2026-09-05

shadcn-vue 迁移 **Phase 2a-3**（5 个 list pages / modals / dialogs 表格 raw
`<table>` → `<Table>` 家族原语迁移，含 2 张内嵌表 + 1 张 Teleport 弹窗内关联表）。

**5 个文件迁移**（共 7 张表，每页 7 个 import：`Table` / `TableHeader` /
`TableBody` / `TableRow` / `TableHead` / `TableCell` + 既有的 `Button` /
`Input` / `Label`；视觉零变更 — Tailwind class 全保留）：

- `src/features/report-names/ReportNameList.vue` — M06.F07 报告名称维护（1 张表
  6 列 × 2 fixture 行；行级 `data-fn="M06.F07.I01"` 落真实 `div[role="row"]`）
- `src/features/reports/ReportPhasePage.vue` — M03.F05/F06/F07/F08 4 阶段报告页
  共用 1 张表（6 列含全选 checkbox columnheader + 委托书编号 router-link +
  检测结果 / 流程状态 / 操作；行级 `data-fn` 由 `i01DataFn` prop 注入）
- `src/features/receipts/ReceiptsList.vue` — M03.F01 接样管理（1 张表 7 列 ×
  2 fixture 行；行级 `data-fn="M03.F01.I01"`；Phase 1.4 跳过的 14 处 label
  包 select/input 留 Phase 2d 不动）
- `src/features/data-entry/ReportPreviewModal.vue` — M03.F09.I03 报告预览弹窗
  内 2 张只读表：基础信息 4 列 × 2 行（无 header 标签+值结构）+ 检测参数结果
  4 列（项目/技术要求/检测结果/单项评定，空 records）
- `src/features/inspection-capability/ParameterStandardLinkDialog.vue` —
  M06.F03.I02 参数↔标准关联弹窗（Teleport 内 1 张关联表 5 列；行内 raw
  button `data-fn="M06.F03.I02"` 嵌套在 TableCell 内而非被吞）

**Phase 2a-3 Table 回归锚新增**（不挂功能 ID，工程设施测试；5 文件钉 4 件事 —
`<Table>` 渲染 `div[role="table"]` / `<TableHead>` 文本顺序 / 行 `data-fn` 落
rowgroup[1] 内 `div[role="row"]` / TableCell class 经 `cn()` 合并）：

- `tests/features/report-names/reportNameList.dom.test.ts` — 4 case：
  6 columnheader 文本顺序（编码/简称/全称/模板/排序/操作）+ 2 fixture 行
  `data-fn="M06.F07.I01"` 落 `div[role="row"]` + 编码 cell `font-mono text-xs`
  - 行内「关联」按钮嵌套在 cell 内
- `tests/features/reports/reportPhasePage.dom.test.ts` — 4 case：
  6 columnheader 文本顺序（含 checkbox 列头）+ 1 fixture 行 `data-fn=i01DataFn`
  - 委托书编号 cell `font-mono text-xs` + checkbox / 「退回」按钮嵌套在 cell 内
- `tests/features/receipts/receiptsList.dom.test.ts` — 4 case：
  7 columnheader 文本顺序（委托书编号/工程名称/委托单位/检测类别/流程状态/
  创建时间/操作）+ 2 fixture 行 `data-fn="M03.F01.I01"` + 委托书编号 cell
  `font-mono text-xs` + 「提交/编辑/删除」按钮嵌套在 cell 内且流程状态徽章
  span 仍在 cell 内
- `tests/features/data-entry/extFieldsPreviewModalsButtons.dom.test.ts` — 4 case：
  2 张 `div[role="table"]` 同时渲染（基础信息表 + 检测参数结果表）+ 第 2 张
  4 columnheader 文本顺序（项目/技术要求/检测结果/单项评定）+ 第 1 张 2 行 4 cell
  无 header 结构 + 第 2 张 TableHead `border + px-2 + py-1 + text-left` 保留
- `tests/features/inspection-capability/parameterStandardLink.dom.test.ts` —
  4 case：5 columnheader 文本顺序（标准编码/名称/版本/状态/操作）+ 2 fixture 行
  无 `data-fn`（data-fn 挂在行内 button）+ 行内 button 嵌套在 cell 内 + 标准编码
  cell `font-mono text-xs`

**踩坑 / 教训**：

- `parameterStandardLink.dom.test.ts` 原始只 `import { describe, expect, ... }`
  无 `it`；加 `Phase 2a-3` `describe` 块里用 `it(...)` 报 `ReferenceError: it is
  not defined`。补 `it` 进 vitest 导入一行修好，**不要靠 defineGlobals** — 显式
  import 走 vitest ESM 是稳态
- `ReportPhasePage` 行内 `<input type="checkbox">` + `<Button>` 嵌套在
  `<TableCell>` 里不能被吞掉 — 这两个元素本身不是 TableCell 后代的标准用例
  （shadcn-vue TableCell 的 `cn('p-2 align-middle')` 不会改 DOM 结构），回归锚
  显式断言 `parentElement.getAttribute('role') === 'cell'` 是物理证明
- `ReportPreviewModal` 第 1 张表是 4 列 × 2 行的「标签 + 值 + 标签 + 值」结构，
  没有 header — 回归锚要先扫 `[role="table"]` 数组下标 0 找 rowgroup，**不要
  假设每张表都有 TableHeader**

**验证**：

- vitest: 258 case / 27 文件全绿（Phase 2a-2 基线 238 + 新 Table 回归锚 20）
- gate -p lab-management-system-vue exit 0，L0/L0.no_fallback/L0.5/L1/L2/L3/L4/L5
  全 PASS
- 100 个功能条目，引用完整；L5 无断裂

## [0.3.44] — 2026-09-05

shadcn-vue 迁移 **Phase 2a-2**（6 个 list pages 表格 raw `<table>` →
`<Table>` 家族原语迁移，对应测试 selector 同步）。

**6 个 list 页迁移**（每页 7 个 import：`Table` / `TableHeader` / `TableBody` /
`TableRow` / `TableHead` / `TableCell` + 既有的 `Button` / `Input` / `Label`；
视觉零变更 — Tailwind class 全保留）：

- `src/features/contracts/ContractsList.vue` — M02.F01 合同管理（7 列 × 3 fixture
  行，行级 `data-fn="M02.F01.I01"` 经 `$attrs` 落到真实 `div[role="row"]`）
- `src/features/inspection-capability/InspectionCapabilityList.vue` —
  M06.F01/F02/F03/F04 多资源（4 资源 × 5 列 + 操作列 = 6 列；行级不挂 data-fn，
  data-fn 在 3 个行内按钮上）
- `src/features/inspection-capability/CalculationMethodList.vue` —
  M06.F05 计算方法（7 列含复合主键 + 算法类型徽章；调用方 class `font-mono
  text-xs` 走 TableCell class prop 经 `cn()` 合并）
- `src/features/inspection-capability/TechnicalRequirementList.vue` —
  M06.F06 技术要求（11 列含 4 维筛选字段 + 判定方式徽章 + 上限/下限；
  11 `<TableHead>` 文本顺序锁）
- `src/features/param-interfaces/ParamInterfaceList.vue` —
  M06.F08 参数界面维护（4 列 × 3 fixture 行，行级 `data-fn="M06.F08.I01"`）
- `src/features/task-assignment/TaskAssignmentList.vue` —
  M03.F02 任务分配（6 列 × 1 fixture 行，行内安排按钮
  `data-fn="M03.F02.I02"` 落到真实 `<button>` 而非 div）

**测试 selector 同步**（Phase 1.5 audit 第 5 类「按 tag 名查」本批正式迁移）：

- `tests/features/inspection-capability/inspectionCapabilityPages.dom.test.ts`
  3 处 `findAll("tbody tr")` → `[role="rowgroup"]` 第 2 个（TableBody）内
  `findAll('[role="row"]')`：
  - F01 检测专项维护渲染测试（specialties fixture 2 行）
  - F05 计算方法维护渲染测试（1 行 + OBJ-1/P-1 文本穿透）
  - F06 技术要求列表行 + 新建/编辑/删除按钮（1 行）

**Phase 2a-2 Table 回归锚新增**（不挂功能 ID，工程设施测试；为 6 个
list 页钉 3 件事 — `<Table>` 渲染 `div[role="table"]` /
`<TableHead>` 文本顺序 / TableCell class 经 `cn()` 合并）：

- `tests/features/contracts/contractsList.dom.test.ts` — 3 case：
  7 columnheader 文本顺序（合同编号/项目名称/委托单位/见证人/状态/委托日期/
  操作）+ 3 fixture 行 `data-fn` 落到 `div[role="row"]` + 合同编号 cell
  `font-mono` + `text-xs`
- `tests/features/inspection-capability/inspectionCapabilityPages.dom.test.ts`
  — 5 case：InspectionCapabilityList specialties 6 `<TableHead>` 文本 +
  parameters 行内关联标准按钮 `aria-label` + CalculationMethodList 7
  `<TableHead>` 文本 + 判定标准 cell `font-mono text-xs` + TechnicalRequirementList
  11 `<TableHead>` 文本 + 判定标准 cell `font-mono text-xs`
- `tests/features/param-interfaces/paramInterfaceList.dom.test.ts` — 3 case：
  4 columnheader 文本顺序（编码/组件路径/排序/操作）+ 3 fixture 行
  `data-fn="M06.F08.I01"` + 编码 cell `font-mono text-xs`
- `tests/features/task-assignment/taskAssignmentList.dom.test.ts` — 3 case：
  6 columnheader 文本顺序（委托书编号/工程名称/检测人员/计划日期/流程状态/
  操作）+ 1 fixture 行内安排按钮 `data-fn="M03.F02.I02"` 落到真实
  `<button>` + 委托书编号 cell `font-mono text-xs`

**踩坑 / 教训**：

- `<TableCell colspan="N">` 渲染到 `<div>` 是空 HTML attribute（div 不支持
  colspan），但视觉无影响（CSS `text-center` + `px-4 py-8` 居中布局生效）；
  本批 4 个含空态行的列表（ContractsList / ParamInterfaceList /
  TaskAssignmentList / ReceiptsList 留 2a-3）都安全，无回归
- CalculationMethodList 的「检测项目」cell class 不直接是 `font-mono text-xs`
  （那是 `<div>` 子元素 class），改测判定标准 cell（class 直接在 TableCell
  上）以保持回归锚的语义

**验证**：

- vitest: 238 case / 27 文件全绿（Phase 2a-1 基线 223 + 新 Table 回归锚 15）
- gate -p lab-management-system-vue exit 0，L0/L0.no_fallback/L0.5/L1/L2/L3/L4/L5
  全 PASS
- 100 个功能条目，引用完整；L5 无断裂

## [0.3.43] — 2026-09-05

shadcn-vue 迁移 **Phase 2a-1**（Table 家族原语引入 + 2 个 pilot 迁移）。

**新增 6 个 Table 原语**（`src/components/ui/Table*.vue`）：

- `Table.vue` — `div[role="table"]` 容器，class prop 走 `cn()` 合并
- `TableHeader.vue` — `div[role="rowgroup"]`，语义等价 `<thead>`
- `TableBody.vue` — `div[role="rowgroup"]`，`&:last-child:border-0` 让末行无下边框
- `TableRow.vue` — `div[role="row"]`，**继承 Phase 0 契约**：`inheritAttrs:false` +
  `v-bind="$attrs"` 把 `data-fn` 落到真实 DOM
- `TableHead.vue` — `div[role="columnheader"]`，语义等价 `<th>`
- `TableCell.vue` — `div[role="cell"]`，语义等价 `<td>`

**与 Button/Input/Label 原语差异**：

- Table 家族是**div-based**（shadcn-vue 约定）：用 `role="table"` /
  `role="rowgroup"` / `role="row"` / `role="columnheader"` / `role="cell"`
  维持 ARIA 语义，浏览器无 table-layout 强制，便于 flex/grid 灵活布局 + 滚动条定制
- 容器原语（Table/Header/Body）**不**挂 `inheritAttrs:false`，因为锚点
  （`data-fn`）通常挂在行/单元格上；Row/Head/Cell 三个 leaf 挂 `inheritAttrs:false`

**新增 1 个底座冒烟测试**（`tests/foundation/shadcn-table.dom.test.ts`，8 case）：

- 钉 6 个原语的 role 属性 + 基础 class
- 钉 `$attrs` 转发：`data-fn="M99.F99.I99"` 在 `<TableRow>` 上落到真实 `<div>`
- 钉 `class` prop 合并：调用方 `bg-amber-100` 走 `cn()` 合并到默认类后

**Pilot 迁移 2 个文件**（表格 raw `<table>`/`<thead>`/`<tbody>`/`<tr>`/`<th>`/`<td>`
→ `<Table>`/`<TableHeader>`/`<TableBody>`/`<TableRow>`/`<TableHead>`/`<TableCell>`）：

- `src/features/summary/SummaryList.vue` — 1 个汇总表（含 6 列、flowStatus/result 状态徽章）
- `src/features/data-entry/models/StrengthCardBase.vue` — 1 个强度卡基类的破坏荷载表
  （3 列 × 3/6 试件行）
- 视觉零变更：Tailwind class 全保留（`bg-slate-50` / `hover:bg-slate-50` / `border-t`
  / `px-4 py-2` / `text-left` 等），调用方 class 通过 `cn()` 末段合并

**测试 selector 同步迁移**（Phase 1.5 audit 第 5 类「按 tag 名查」开始破例）：

- `tests/features/summary/summaryList.dom.test.ts:77` `findAll("thead th")` →
  `findAll('[role="columnheader"]')`
- `tests/features/summary/summaryList.dom.test.ts:89` `findAll("tbody tr")` →
  第二个 rowgroup（TableBody）的 `findAll('[role="row"]')`（避开 TableHeader 那行）
- 其他表测试（`inspectionCapabilityPages.dom.test.ts` 3 处 `findAll("tbody tr")`）
  **不在本阶段范围**，对应源文件（`InspectionCapabilityList`）留 Phase 2a-2/3 迁

**踩坑 + 修复**：

- `StrengthCardBase.vue:182` 原本 `<td :class="['py-1', conditional]">` 用 array binding，
  TableCell class prop 是 `string`（与 Input/Button 一致），L3 类型 2345 报
  `string[] not assignable to string`。**修法**：改模板字符串 ``:class="`py-1 ${cond ? '...' : '...'}`"``，
  与 Phase 1.4「卡片 Label class 数组→字符串」同源教训——详见 MEMORY「不要在
  <Input>/TableCell 等单值 class prop 上用 :class="[]" 数组」。

**Phase 2a 计划**：

- 2a-2/2a-3 继续迁剩余 14 个列表页（InspectionCapabilityList / CalculationMethodList /
  TechnicalRequirementList / ParamInterfaceList / TaskAssignmentList / ContractsList /
  ReportPhasePage / ReportNameList / ReceiptsList / ReportPreviewModal / ParameterStandardLinkDialog
  / SoilCompactionDegreeCard / SoilCompactionCard / RebarWeldingTensileCard /
  RebarWeldingBendCard / RebarMechNumericCard / ParticleGradationCard /
  ConcretePermeabilityCard / ConcreteCompressCard / DataEntryPage），对应测试
  selector 同步迁移

**验证**：

- vitest: 223 case / 27 文件全绿（Phase 0/1 基线 215 + 新 Table 底座 8）
- gate -p lab-management-system-vue exit 0，L0/L0.no_fallback/L0.5/L1/L2/L3/L4/L5 全 PASS
- 100 个功能条目，引用完整；L5 无断裂

## [0.3.42] — 2026-09-05

shadcn-vue 迁移 **Phase 1.5**（test selector 审计）。原计划担心 Phase 0 / 1.0–1.4
的 `<Button>` / `<Input>` / `<Label>` 原语替换会破坏 `findAll("button")` /
`find('input[type=…]')` / `find('label[for=…]')` 这类基于 native HTML 标签名的
DOM selector，所以留 Phase 1.5 做专项审计。

**结论：所有 26 个 `*.dom.test.ts` / 215 个 case 仍然全绿。无 selector 需要迁移。**

shadcn-vue 三个原语都直接渲染 native HTML element（`v-bind="$attrs"` 落到真实
`<button>` / `<input>` / `<label>`），所以「按 tag 名查」和「按 `type` /
`aria-label` / `placeholder` / `data-fn` 属性查」都保持有效。

Selector 类型分布与风险评估（详见
[`docs/conventions/phase-1-5-selector-audit.md`](docs/conventions/phase-1-5-selector-audit.md)）：

- `findAll("button")` + 按 text 过滤：28 处，全安全（slot 落在 native button 内）
- `find('button[data-fn=…]')`：19 处，全安全（$attrs 透传）
- `find('input[aria-label=…]')` / `input[placeholder=…]`：35 处，全安全
- `find('input[type=…]')`：8 处，全安全（`type` prop 显式 bind）
- `findAll("label")` / `find('label[for=…]')` / `find("#…")`：10 处，全安全
- `findAll("h2")` 弹窗标题：4 处，全安全（Dialog 标题在 source 仍是 raw `<h2>`）
- `findAll("aside button")` 结构化选择：3 处，全安全（aside 是布局容器）

**已知脆弱 selector（不修，留 Phase 2f 处理）**：

- `tests/features/data-entry/cardsAll.dom.test.ts:188` 用 `find(".text-green-600")`
  断言 `RebarWeldingBendCard` 整体评定文字 = "合格"。判定 class 写在
  `RebarWeldingBendCard.vue:70-76`，Phase 1.2 没动这个字面量，**所以当前仍绿**。
  - 不修原因：Phase 1.5 范围只覆盖「shadcn 迁移造成的破损」，「class 字面量 →
    semantic token」属于 Phase 2f 主题收敛
  - 同源的 `RebarMechNumericCard` / `RebarWeldingTensileCard` /
    `StrengthCardBase` / `ParticleGradationCard` / `SoilCompactionDegreeCard` /
    `CementCompressCard` 也都用 `text-green-600` / `text-red-600` 写判定字样，
    但**只有 BendCard 被测试断言**，其他 6 个「未测的脆弱 class」同样不属本阶段

**给 Phase 2 的提醒**（写在 audit §6）：

- 2b Checkbox / 2c Textarea / 2d Select 落地时，要么保 native 标签，要么把测试
  selector 同步迁到 `role="checkbox"` / `role="combobox"` 等
- 2d Select 落到 `ReceiptsList` 「label 包 select」结构时，现有 `find("select")`
  要同步改

**新增文件**：

- `docs/conventions/phase-1-5-selector-audit.md` — 审计报告（含 26 个测试文件
  selector 分类矩阵、Phase 0 $attrs 契约回放、脆弱 selector 处置、Phase 2 提示）

## [0.3.41] — 2026-09-05

shadcn-vue 迁移 **Phase 1.4**（15 个文件 raw `<label>` → `<Label>` 原语，共迁移 79 处；
`ReceiptsList` 的 14 处「label 包 select/input」按计划排除，留 Phase 2d 与 Select 原语一起改）。

- **ContractsList**（contracts）：17 处。表单全字段 label，原 `class="text-sm font-medium"`
  与 Label 基类重复 → 直接去掉，由原语提供
- **InspectionCapabilityList**（inspection-capability）：17 处。12 处 `text-sm font-medium`
  表单 label + 5 处 checkbox 旁的裸 `<label>`（官方 / 启用 / 资质可选），
  裸 label 迁移后统一拿到 Label 基类；`<input type=checkbox>` 仍 raw（Phase 2b）
- **TechnicalRequirementList**（inspection-capability）：11 处表单 label
- **CalculationMethodList**（inspection-capability）：7 处表单 label
- **ReportNameList**（report-names）：7 处表单 label（含 extFields `<textarea>` 的 label）
- **ParamInterfaceList**（param-interfaces）：3 处表单 label
- **CategoryDictList**（dicts）：3 处弹窗 label，`mb-1 block text-xs text-gray-600` 保留，
  冗余 `font-medium` 去掉（基类已有）
- **DataEntryPage**（data-entry）：2 处 **wrapping** label（`<Label>` 包 raw `<select>`），
  select 留 Phase 2d
- **TaskAssignmentList**（task-assignment）：2 处 **wrapping** label（`<Label>` 包 `<Input>`）
- **ReportPhasePage**（reports）：1 处 **wrapping** label（退回原因）
- **DefaultParamCard**（data-entry）：4 处，迁移时补 `text-xs`（基类 `text-sm` 会放大卡片字号）
- **StrengthCardBase**（data-entry）：2 处（技术要求 / 单项评定），补 `text-xs`
- **CementCompressCard**（data-entry）：1 处（v-for × 6 试件）
- **SoilCompactionDegreeCard**（data-entry）：1 处 **wrapping** label（包最大干密度 `<Input>`）
- **SummaryList**（summary）：1 处 **显式 for/id 配对** label，`for="categoryCode"` 经
  Label `props.for` 转发，仍指向 raw `<select id="categoryCode">`

迁移规则：

- 冗余基类（`text-sm` / `font-medium`）去掉，由 Label 原语提供
- 卡片小字号（原本靠父级 `text-xs` 继承）迁移后必须显式写 `text-xs`，
  否则基类 `text-sm` 会放大字号 —— tailwind-merge 保证调用方 `text-xs` 压过基类
- **wrapping 模式保留**：`<Label>` 包 `<Input>` / `<select>` 的隐式关联不改结构
- 不引入 variant —— Label.vue 是手写原语，不是 CVA

新增 15 个 Label 原语回归锚（不挂功能 ID，regression-anchor 模式）：

- contracts：17 label + 基类 4 token + 末尾「状态」label 与 raw select 同级
- inspection-capability：IC（编码 label + checkbox 裸 label 拿到基类）/ TechReq 11 / CalcMethod 7
- report-names 7 / param-interfaces 3（文本序列全等断言）
- dicts：`text-xs` 压过 `text-sm` + `mb-1 block` 保留
- task-assignment / reports / data-entry：wrapping 断言（`<input>` / `<select>` 是 `<label>` 后代）
- cardsAll：SoilCompactionDegreeCard wrapping + StrengthCardBase + CementCompressCard 6 试件
  - DefaultParamCard 4 label 文本序列
- summary：`label[for=categoryCode]` 与 `#categoryCode` 配对不断

红→绿分界：迁移前 raw `<label class="text-sm font-medium">` 没有 `peer-disabled:` 前缀，
所有锚点都断言 `peer-disabled:opacity-70` 在真实 `<label>` 的 class 上。

**不回归**：

- 全量 215 case（26 文件）全绿（v0.3.40 = 200 case，本次 +15）
- `for` / `id` / `data-fn` / 调用方 class 全经 `$attrs` + `cn()` 落到真实 `<label>`
- 仍是 raw 的：`ReceiptsList` 14 处 label（Phase 2d）、所有 `<select>`（2d）、
  `<input type=checkbox>`（2b）、`<textarea>`（2c）

## [0.3.40] — 2026-09-05

shadcn-vue 迁移 **Phase 1.3c**（12 个 data-entry card / page 文件 raw `<input>` → `<Input>`
原语，共迁移 23 处；保留所有 `<input type=checkbox>` / `<textarea>` / `<select>` / `<label>`
父级）。

- **DataEntryPage**（data-entry）：1 处 `<input>`。
  搜索框（`@keyup.enter="load"`，`max-w-sm` + `bg-white` 保留）
- **SoilCompactionDegreeCard**（data-entry）：7 处 `<input>`（含 v-for × 6 行）。
  1 处最大干密度（`type=number step=0.001` + `aria-label` + `disabled` 转发）
  - 6 行 × 6 字段（试样编号 / 取样部位 / 层次 / 设计压实度 `type=number step=0.1` /
  湿密度 `type=number step=0.001` / 含水率 `type=number step=0.1`），
  `@change` 转发 + `read-only:bg-gray-50 read-only:text-gray-500` 灰化样式保留
- **ParticleGradationCard**（data-entry）：3 处 `<input>`（v-for × 筛孔）。
  分筛前总量 `type=number step=1` + 分计筛余 `type=number step=0.1` +
  分筛后总量 `type=number step=1`，`@change` + `@blur` 双事件转发
- **SoilCompactionCard**（data-entry）：2 处 `<input>`（v-for × 5 组）。
  含水率 `type=number step=0.1` + 干密度 `type=number step=0.001`
- **RebarWeldingTensileCard**（data-entry）：2 处 `<input>`（v-for × 3 试件）。
  最大荷重 `type=number step=0.01 placeholder=kN` + 断口距 `type=number step=0.1 placeholder=mm`
- **RebarMechNumericCard**（data-entry）：2 处 `<input>`。
  公称直径 `type=number step=0.1 placeholder=直径 aria-label=公称直径` +
  v-for 数值 `type=number step=0.01 placeholder=数值`
- **StrengthCardBase**（data-entry）：1 处 `<input>`（v-for × 试件）。
  破坏荷载 `type=number step=0.01 aria-label=试件 N 破坏荷载`，
  `:readonly` + `read-only:bg-gray-50 read-only:text-gray-500` 灰化样式保留
- **RebarWeldingBendCard**（data-entry）：1 处 `<input>`（v-for × 3 试件）。
  弯曲角度 `type=number step=1 placeholder=90`
- **DefaultParamCard**（data-entry）：1 处 `<input>`。
  检测结果（`placeholder=录入检测结果`，`@update:model-value` 改判）
- **ConcretePermeabilityCard**（data-entry）：1 处 `<input>`（v-for × 6 试件）。
  渗水压力 `type=number step=0.1 placeholder=渗水压力 (MPa)`
- **ConcreteCompressCard**（data-entry）：1 处 `<input>`（v-for × 3 试件）。
  破坏荷载 `type=number placeholder=破坏荷载 (kN)`
- **CementCompressCard**（data-entry）：1 处 `<input>`（v-for × 6 试件）。
  破坏荷载 `type=number step=0.01 placeholder=kN`，
  `@update:model-value` 模式（同步 input 事件即时改判，非 change-on-blur）

新增 11 个 Input 原语回归锚（不挂功能 ID，regression-anchor 模式）：

- `tests/features/data-entry/dataEntryPage.dom.test.ts`：搜索 v-model + max-w-sm + bg-white 保留
- `tests/features/data-entry/cardsAll.dom.test.ts`：10 个 card 覆盖
  - ConcreteCompressCard：type=number + placeholder + @change 触发 updateLoad
  - ConcretePermeabilityCard：step + aria-label 落 DOM
  - RebarWeldingTensileCard：双 type=number + 双 step 落 DOM
  - RebarWeldingBendCard：@change 触发 updateAngle
  - RebarMechNumericCard：tensile_strength 直径 + 2 组共 3 个 type=number
  - ParticleGradationCard：分筛前 / 分计 / 分筛后 3 类 type=number
  - SoilCompactionCard：含水率 + 干密度 step 0.1 / 0.001 落 DOM
  - SoilCompactionDegreeCard：最大干密度 step=0.001 + 6 行试样编号 + 含水率 step=0.1 + 湿密度 step=0.001
  - StrengthCardBase：readonly + read-only 灰化样式经 tailwind-merge 合成
  - RebarWeldingBendCard readOnly：readonly 落 DOM，@change 不触发 onChange

**不回归**：

- 全量 51 case（4 文件）data-entry 全绿（v0.3.39 = 40 case，本次 +11）
- v-model / `:model-value` + `@change` / `@update:model-value` / `@blur` / `@keyup.enter` /
  `type=number` / `step` / `placeholder` / `aria-label` / `:disabled` / `:readonly` /
  `read-only:bg-gray-50` 全经 `$attrs` 落到真实 `<input>`
- 调用方 class（`max-w-sm` / `bg-white` / `w-32` / `w-24` / `w-20` / `w-16` /
  `read-only:bg-gray-50 read-only:text-gray-500`）经 tailwind-merge 与 CVA base 合成

## [0.3.39] — 2026-09-05

shadcn-vue 迁移 **Phase 1.3b**（6 个 list-page 文件 raw `<input>` → `<Input>` 原语，
共迁移 24 处；保留所有 `<input type="checkbox">` / `<textarea>` / `<select>` / `<label>` 父级）。

- **ReportNameList**（report-names）：7 处 `<input>`。
  1 处搜索框（`@keydown.enter="load"`，`max-w-sm` 保留）+ 6 处表单字段（编码 / 简称 /
  全称 / 模板路径 / 排序 `type=number v-model.number` / 描述）。`<textarea>` extFields 保留 raw
- **ReportPhasePage**（reports）：4 处 `<input>`。
  1 处搜索框（`@keyup.enter`，`max-w-sm` 保留）+ 1 处退回原因表单（`mt-1` 保留）。
  `<input type="checkbox">` 全选 / 行选保留 raw（Phase 2b 范围）
- **ParamInterfaceList**（param-interfaces）：4 处 `<input>`。
  1 处搜索框 + 3 处表单字段（编码 `:disabled` 在 edit 模式保留 / 组件路径 / 排序 `type=number`）
- **CalculationMethodList**（inspection-capability）：4 处 `<input>`。
  1 处搜索框 + 3 处表单字段（试件数量 `type=number` / 修约规则 placeholder 转发 / 备注）。
  `<select>` 4 个保留 raw（Phase 2d 范围）
- **TaskAssignmentList**（task-assignment）：3 处 `<input>`。
  1 处搜索框 + 2 处表单字段（检测人员 + 计划检测日期 `type=date`）。
  `<input type="date">` 经 `$attrs` 转发 type 到 DOM
- **CategoryDictList**（dicts）：2 处 `<input>`。
  2 处表单字段（名称 + 备注）。`<select>` 检测项目保留 raw（Phase 2d 范围）

新增 6 段 Input 原语回归锚（不挂功能 ID，regression-anchor 模式）：

- `tests/features/report-names/reportNameList.dom.test.ts`：搜索 v-model + 弹窗 6 个 input + type=number
- `tests/features/reports/reportPhasePage.dom.test.ts`：搜索 v-model + 退回弹窗 v-model
- `tests/features/param-interfaces/paramInterfaceList.dom.test.ts`：搜索 v-model + 弹窗 3 个 input + :disabled / type=number
- `tests/features/inspection-capability/inspectionCapabilityPages.dom.test.ts`：搜索 v-model + 弹窗 3 个 input + type=number + placeholder
- `tests/features/task-assignment/taskAssignmentList.dom.test.ts`：搜索 v-model + 弹窗 2 个 input + type=date
- `tests/features/dicts/categoryDictPages.dom.test.ts`：弹窗 2 个 input v-model

**不回归**：

- 189 case（26 文件）全绿（v0.3.38 = 178 case，本次 +11）
- v-model / @keydown.enter / @keyup.enter / type=number / type=date 全经 `$attrs` 落到真实 `<input>`
- 调用方 class（`max-w-sm` / `mt-1` / `disabled:bg-slate-100`）经 tailwind-merge 与 CVA base 合成

## [0.3.38] — 2026-09-05

shadcn-vue 迁移 **Phase 1.3a**（4 个 form-heavy 文件 raw `<input>` → `<Input>` 原语，
共迁移 55 处；保留所有 `<input type="checkbox">` / `<textarea>` / `<select>`）。

- **ContractsList**（contracts）：17 处 `<input>`。
  1 处搜索框（`@keydown.enter="load"` 转发）+ 16 处表单字段（合同编号 / 委托单位 /
  项目名称 / 项目地点 / 施工单位 / 检测专项 / 建设单位 / 监理单位 / 检测人 /
  检测人电话 / 见证单位 / 见证人 / 见证人电话 / 联系人 / 联系人电话 / 委托日期）。
  调用方 class 全部移除（CVA base 已含 `border bg-background h-9 rounded px-3`）
- **InspectionCapabilityList**（inspection-capability）：10 处 `<input>`。
  1 处搜索框（`max-w-sm` 保留）+ 8 处表单字段（编码 / 名称 / 官方序号 / 来源行号 /
  来源行名称 / 单位 / 版本 / 来源文件）+ 1 处排序（`type=number v-model.number`）。
  **保留 6 处 `<input type="checkbox">`**（官方/启用/资质可选 — Phase 2b Checkbox 原语范围）
- **TechnicalRequirementList**（inspection-capability）：12 处 `<input>`。
  4 个筛选框（牌号/型号/等级/规格，`aria-label` + `max-w-32` 保留）+ 8 处表单字段
  （判定标准 `font-mono` 保留 / 牌号 / 型号 / 等级 / 规格 / 下限 `type=number` /
  上限 `type=number` / 备注）
- **ReceiptsList**（receipts）：11 处 `<input>`。
  1 处搜索框（`@keyup.enter="load"` 转发，`max-w-sm` 保留）+ 10 处表单字段
  （委托书编号 / 委托日期 `type=date` / 工程名称 / 委托单位 / 报告类别编码，
  各 1 份 × 新建 + 编辑两个 dialog）。`<label>` 父级保留 raw（Phase 1.4 单独处理）

新增 4 段 Input 原语回归锚（不挂功能 ID，regression-anchor 模式）：

- `tests/features/contracts/contractsList.dom.test.ts`：搜索框 v-model + 弹窗内合同编号 v-model
- `tests/features/inspection-capability/inspectionCapabilityPages.dom.test.ts`：
  搜索框 / 编辑模式 disabled 落到真实 input / type=number 转发 / 4 维筛选
  aria-label 保留 / 下限上限 type=number / 判定标准 font-mono 合并
- `tests/features/receipts/receiptsList.dom.test.ts`：搜索框 v-model + 弹窗内 5 个 input + type=date 转发

**不回归**：

- 47 case（5 文件）全绿；Phase 0 hotfix `:disabled ?? undefined` 让 Label 的
  `peer-disabled:` 选择器在 edit 模式仍激活（specialties 编码测试锁）
- v-model / @keydown.enter / @keyup.enter / type=number / type=date / id / data-fn
  / aria-label 全经 `$attrs` 落到真实 `<input>`
- 调用方 class（`max-w-sm` / `max-w-32` / `font-mono` / `w-full mt-1`）经
  tailwind-merge 与 CVA base 合成，无 tailwind 类覆盖冲突

**hotfix 摘要**：Input.vue `modelValue` 类型放宽 `string → string | number |
boolean`（commit c43ce0a），emit 仍写 string；`v-model.number` 路径上的
number 化由 Vue modifier 负责，TS2322 在 reactive
`Record<string, string | number | boolean>` form 上不再炸。

## [0.3.37] — 2026-09-05

shadcn-vue 迁移 **Phase 1.2c**（4 个 modal/dialog raw `<button>` → `<Button>` 原语，
共迁移 4 处；未迁移 6 处保留 raw）。

- **SampleExtFieldsModal**（data-entry）：取消 `outline` / 确认 `default bg-blue-600`。
  关闭 × icon-style raw（>3 override 阈值，与 react 仓同型）
- **ReportPreviewModal**（data-entry）：关闭 `outline` / 打印 `default bg-blue-600`。
  关闭 × icon-style raw（同上）
- **ReportNameLinkDialog**（report-names）：2 处 toggle 行内按钮 raw。
  `px-2 py-1 rounded text-xs` + 双态动态 class（`border text-slate-700` /
  `bg-slate-900 text-white`），迁移需 4-5 override，超阈值
- **ParameterStandardLinkDialog**（inspection-capability）：1 处 toggle 行内按钮 raw，
  同上双态模式

新增 `tests/features/data-entry/extFieldsPreviewModalsButtons.dom.test.ts`（2 case）
覆盖 2 个迁移文件的 CVA base / outline border / default bg-blue-600 覆盖
bg-primary。不挂功能 ID（regression-anchor 模式）。

**未迁移（有意保留 raw `<button>`，6 处）**：

- 2 个 modal 的关闭 × 按钮（icon-glyph，`text-gray-400 hover:text-gray-600 text-xl
  leading-none`，迁移需 `h-auto w-auto p-0` 三件套 + 视觉保留，触发 >3 阈值）
- 4 个 toggle 行内按钮（标准/参数 关联|解除 / 参数↔标准 关联|解除关联）。
  是双态视觉按钮（一态 outline 风、一态 filled dark），强行用 `<Button variant=outline|default>`
  配合 `:class` 叠加态会同时与 CVA 的 `border` / `bg-primary` / `hover:bg-accent` 打架，
  至少需 4 个 override 平衡，留给后续 Toggle 原语专项（与 SidebarNav 同型）

**L5 不动**：4 处 toggle 按钮的 `data-fn="M06.F07.I02"` / `data-fn="M06.F03.I02"`
原 selector 仍走 `find('button[data-fn=…]')`，`reportNameLink.dom.test.ts` +
`parameterStandardLink.dom.test.ts` 全绿。

全量回归 167 case（26 文件）全绿；gate -p lab-management-system-vue exit 0。

## [0.3.36] — 2026-09-05

Phase 1.2b hotfix — regression-anchor `it()` 标题去 fn ID 字面。
`tests/fnReporter.ts:35-37` 的 `extractFns(t.name)` 正则会把 `it()` 标题里
嵌入的 `Mxx.Fxx.Ixx` 字面吸进 `.state/trace.json`，gate 又漂移到
`alignment.json` 当成 functional coverage。regression-anchor 只验
CVA class 合成（红 → 迁移 → 绿），不验用户行为，不能挂 fn ID。

- `tests/features/data-entry/dataEntryPage.dom.test.ts:142` 去 `M03.F03.I02`
- `tests/features/inspection-capability/inspectionCapabilityPages.dom.test.ts:270` 去 `M06.F06.I02`
- `tests/features/inspection-capability/inspectionCapabilityPages.dom.test.ts:297` 去 `M06.F05.I01`
- `tests/features/report-names/reportNameList.dom.test.ts:138` 去 `M06.F07.I02`

regen `trace.json` 后 4 个目标 fn ID 只被真实 `fnTest` 块引用；
`alignment.json` 回归锚声明清零。`receiptDetail.dom.test.ts:138` 注释里
的 `M03.F09.I03` 不动 —— fnReporter 只扫 `it()` 标题不扫 source text。

## [0.3.35] — 2026-09-05

shadcn-vue 迁移 **Phase 1.2b**（5 个中量页 raw `<button>` → `<Button>` 原语）。
5 个独立 commit（按文件粒度回滚），共迁移 18 处按钮；全量回归 165 case 全绿。
TDD：每个文件先加失败回归锚（红）→ 迁移 → 绿 → commit。

- **CategoryDictList** 3 处（4 码表页 M04.F06-F09 共用）：新建（`bg-blue-600` 定制）/
  行内编辑 `variant=link text-primary` / 行内删除 `variant=link text-destructive`
- **TaskAssignmentList** 4 处：搜索 outline / 行内安排 `outline size=sm` /
  弹窗取消 outline / 弹窗保存 `bg-blue-600`
- **DataEntryPage** 4 处：搜索 outline / 行内录入结果 `outline size=sm` /
  弹窗取消 outline / 弹窗保存 `bg-blue-600`（data-fn M03.F03.I02）
- **ReportPhasePage** 5 处（报告 4 阶段共用）：搜索 outline / 批量提交 outline
  （`:data-fn=i02DataFn`）/ 行内退回 `variant=link text-destructive` /
  弹窗取消 outline / 弹窗确认退回 `bg-red-600`
- **ReceiptDetail** 2 处：报告预览 `outline size=sm text-primary`（data-fn M03.F09.I03）/
  返回 `outline size=sm text-muted-foreground`

**class 映射规则**（沿用 Phase 1.2a + hotfix 结论）：

- 顶部/弹窗主操作 → `<Button variant="default">`，蓝/红定制用
  `class="bg-blue-600 hover:bg-blue-700"` / `class="bg-red-600 hover:bg-red-700"`
  经 tailwind-merge 压过 CVA 的 `bg-primary`
- 搜索 / 取消 / 带边框行内操作 → `<Button variant="outline">`（行内加 `size="sm"`）
- **行内 link 风格操作一律 `variant="link"`**，不再用 `variant=ghost size=sm`
  （后者会带 `h-8 px-3` 高度回归，Phase 1.2a hotfix B1 的教训）
- 删除/退回一律 `text-destructive` 设计 token，不写 `text-red-600`

**未迁移（有意保留 raw `<button>`，1 处）**：CategoryDictList 左侧检测项目树选择项。
它是 `flex w-full` 块级树导航 + 条件 `:class` 着色，迁移需 7 个 class override
（`w-full/justify-start/h-auto/rounded-none/border-l-2/px-3 py-2/text-left`），
且调用方 `flex` 会被 tailwind-merge 吃掉 CVA 的 `inline-flex` —— 超出 Phase 1.2b
「>3 个 override 就停」阈值，留给后续 nav 专项（与 SidebarNav 同型）。
ReportPhasePage 的「全选」/ 行选择是 `<input type=checkbox>`，属 Phase 1.3 范围，本 Phase 不动。

**L5 不动**：`M03.F02.I02` / `M03.F03.I02` / `M03.F03.I03` / `M03.F09.I03` /
`i02DataFn` / `createDataFn` / `editDataFn` / `deleteDataFn` 全部经 `$attrs`
转发到真实 `<button>`，原测试 selector（`findAll("button")` / `find('button[data-fn=…]')` /
`findAll("aside button")`）零回归。

**测试新增 11 条 Phase 1.2b 回归锚**（不挂功能 ID，工程设施测试）：

- CategoryDictList 2：新建 `inline-flex` + `bg-blue-600` 压过 `bg-primary`；
  行内 link 无 `h-8/px-3` + 删除 `text-destructive`
- TaskAssignmentList 2：安排按钮 `tagName=BUTTON` + data-fn；保存 `disabled` 落到真实 DOM
- DataEntryPage 2：录入结果 outline border；保存 data-fn + `bg-blue-600`
- ReportPhasePage 3：批量提交 data-fn + 空选中 `disabled`；行内退回 link 且
  `text-destructive`、点击开弹窗；**「全选」仍是 `<input type=checkbox>`**
  （防 Button 迁移顺手动 checkbox）
- ReceiptDetail 2：预览 data-fn + `text-primary` + 点击开 ReportPreviewModal；返回 `text-muted-foreground`

## [0.3.32] — 2026-09-05

shadcn-vue 迁移 **Phase 1.2a**（7 个 list 页 raw `<button>` → `<Button>` 原语）。
7 个独立 commit（按文件粒度回滚），共迁移 41 处按钮；全量回归 151 case 全绿、gate exit 0。

- **ContractsList** 5 处：新建合同 / 搜索 / 表单保存 / 行内编辑 / 行内删除
- **ReceiptsList** 9 处：新建接样 / 搜索 / 行内提交+编辑+删除 / 2× dialog 取消+保存
  - 注：ReceiptsList 视觉调色 `bg-blue-600`（区别于合同的 primary），用
    `<Button variant="default" class="bg-blue-600 hover:bg-blue-700">` 覆盖 CVA default 的 bg-primary。
- **ReportNameList** 6 处：新建 / 搜索 / 表单保存 / 行内关联+编辑+删除
- **InspectionCapabilityList** 6 处（4 个 resource 视图共用）：新建 / 行内关联标准
  （parameters 专属）/ 行内编辑+删除 / dialog 取消+保存。`disabled` 落到真实 `<button>`
  （官方行不可删）；`aria-label` 经 `$attrs` 转发。
- **ParamInterfaceList** 5 处：新建 / 搜索 / 表单保存 / 行内编辑+删除
- **TechnicalRequirementList** 5 处：新建 / 行内编辑+删除 / dialog 取消+保存。
  行内按钮走 `text-primary hover:underline` / `text-red-600 hover:underline` link 风格，
  用 `<Button size="sm" variant="ghost">` 保留视觉。
- **CalculationMethodList** 5 处：同上结构。

**class 映射规则**：

- 顶部主操作（新建 / 保存）→ `<Button variant="default">`（CVA base `inline-flex` +
  `bg-primary` 自带）
- 取消 / 搜索 → `<Button variant="outline">`
- 行内 link-style 操作 → `<Button size="sm" variant="ghost" class="text-primary hover:underline">`
  或 `text-red-600 hover:underline`
- ReceiptsList 蓝色定制 → `<Button variant="default" class="bg-blue-600 hover:bg-blue-700">`，
  CVA default 的 `bg-primary` 被调用方 `tailwind-merge` 压掉

**L5 不动**：所有原 `data-fn` 锚点经 `$attrs` 转发到真实 `<button>`，原测试 selector
（`find('button[data-fn="..."]')` / `findAll("button")` / `findAll('button[aria-label^="..."]')`）
零回归。`tailwind-merge` 保证调用方 class 压过 CVA 默认值，视觉零差异。

**测试新增 9 条 Phase 1.2a 回归锚**（不挂功能 ID，工程设施测试）：

- ContractsList 2：新建 default + 行内删除 ghost text-red-600
- ReceiptsList 2：新建 blue 覆盖 + 行内提交 size=sm h-8
- ReportNameList 2：新建 default + 行内关联 size=sm
- InspectionCapabilityList 1：parameters 行内关联 ghost text-primary
- TechnicalRequirementList 2：新建 default + 行内删除 ghost aria-label 转发
- CalculationMethodList 2：新建 default + 行内 aria-label + text-primary/text-red-600
- ParamInterfaceList 2：新建 default + 行内删除 ghost text-red-600

## [0.3.31] — 2026-09-05

shadcn-vue 迁移 **Phase 1.1**（SidebarNav action 按钮）。TDD：先写失败测试（4 case），
见红 → 替换 → 见绿 → 全量回归 138 case 全绿、gate exit 0。

- `src/components/app/SidebarNav.vue` action 分支 raw `<button>` → `<Button variant="ghost">`。
  router-link 分支（`<component :is="'router-link'">`）**不动** —— 它不是 `<button>`，
  Phase 1.1 范围只覆盖 raw button。
- caller class 走 `w-full justify-start gap-2 rounded-md px-3 py-2 text-sm`：
  - 删 `flex` —— Button CVA 基类已是 `inline-flex`，避免 tailwind-merge 把
    `inline-flex` 当 flex 冲突吞掉。
  - 加 `justify-start` —— CVA 默认 `justify-center`，侧栏 nav 布局要左对齐（icon 在 label 左）。
  - CVA `ghost` variant 自带 `hover:bg-accent hover:text-accent-foreground`，与原 raw
    button 的 `hover:bg-slate-100` 视觉相近（侧栏背景色统一后无差别）。
- add `tests/app/sidebarNav.dom.test.ts` 4 case：router-link 渲染为 `<a>` / action 渲染为
  `<button>` + inline-flex / `aria-label` 转发 / 点击 emit action。

## [0.3.28] — 2026-09-04

shadcn-vue 迁移 **Phase 0（底座）**。纯工程设施，无业务行为改动 —— 目的是让后续
phase 换原语时不必各自重踩同一批设置问题。

- add `components.json`：静态落盘（CI 无网络跑不了 shadcn-vue CLI）。
  style=new-york / baseColor=slate / cssVariables=true，alias 对齐本仓 `@` 路径。
- `src/index.css` design token 扩到 19 项：
  - **格式变更**：token 值从 `hsl(0 0% 100%)` 改为裸 HSL 分量 `0 0% 100%`
    —— shadcn-vue 的 CVA 类名与 `bg-primary/90` 这类透明度变体依赖裸值。
  - 新增 primary / primary-foreground / secondary / secondary-foreground /
    accent / accent-foreground / destructive / destructive-foreground /
    card / card-foreground / popover / popover-foreground / input / ring
    共 14 个 token。
  - `@theme inline` 镜像全部 19 项，写法是 `--color-x: hsl(var(--x))`。**不是**
    `var(--x)` —— 裸分量直接塞进 color 属性是非法声明会被丢弃，
    `bg-background` / `border-input` 会静默全部失效（CSS 没有类型检查兜底）。
- ui 原语 `Button` / `Input` / `Label` 对齐 shadcn-vue 契约：
  - 加 `class?: string` prop，放在 `cn()` 最后一位 → 调用方 class 经
    tailwind-merge 压过 CVA 默认值（如 `h-10` 压掉 size=default 的 `h-9`）。
  - `inheritAttrs: false` + `v-bind="$attrs"` → `data-fn` / `aria-label`
    这类测试与埋点锚点落到真实 DOM 元素上，不再被 Vue 的 fallthrough 规则吞掉。
  - `Input` 的 `:disabled="disabled ?? undefined"` **无条件绑定**：disabled 为真时
    属性必须落 DOM，同级 `Label` 的 `peer-disabled:` 选择器才会命中。
  - `Label` 刻意不加「默认插槽包住 Input」的组合模式（Label/Input 配对留 Phase 2d）。
- add `src/components/ui/Card.vue` 最小外壳（card / card-foreground token 的消费方）。
- `vite.config.ts` 加 `build.rollupOptions.output.manualChunks`：
  vue / query / reka / icons 四个 vendor chunk。在原语大批进场**之前**定死基线，
  后续每个 phase 对着同一条线量体积。`index-*.js` 237 KB → 94.8 KB。
- `tests/helper.ts` portal stub：`teleport: true` 是 no-op（children 被丢掉，
  浮层内容断言不到），改为渲染默认插槽的 `<div data-portal-stub>`；
  同时按名 stub reka-ui 的 `DialogPortal`（Dialog / Sheet / AlertDialog 都靠它）。
- add `tests/foundation/shadcn-dialog.dom.test.ts` + `__test_helper__/DialogFixture.vue`：
  底座冒烟，钉住 portal stub / `$attrs` 转发 / class 合并三条契约。不挂功能 ID
  （工程设施测试）。

## [0.3.27] — 2026-09-04

- fix(AppShell): M01.F04.I03 守卫从 DashboardPage 提升到 AppShell — 未登录访问
  任何业务子路由（receipts / contracts / data-entry / ...）直接跳 /login，而不是
  让 AppShell 渲染「菜单加载失败」半残错误态。镜像 react 仓 app-shell.tsx §58
  `useRequireAuth()`。
  - `src/components/app/AppShell.vue` 加 `useRequireAuth()` 调用，template 三段门
    `v-if="checking"` / `v-else-if="!allowed"` / `v-else`(原内容)
  - `tests/features/auth/backendMenus.dom.test.ts`：axios mock POST 放行 +
    `toAuthenticated()` 前置（与 appShellLogout.dom.test.ts 同款），4 个
    useBackendMenus case 在 mount 前先推 authenticated 态
- fix(LoginPage): VITE_SAAS_CLIENT_ID 禁 UUID 字面兜底（ADR-0019）。之前
  `?? "11111111-1111-1111-1111-111111111111"` 是业务身份字段兜底到 demo
  字面量，L0.no_fallback 红。改为 `(() => { const v = ...; if (v ===
  undefined) throw new Error(...); return v; })()` — dev 期 .env.local
  显式声明、prod 由 Dockerfile ENV / deploy 脚本注入。

## [0.1.1] — 2026-08-27

- M01.F04.I01 前端失败语义改为上抛错误，不再静默回退静态 `FALLBACK_NAV`：
  - `useBackendMenus` 暴露 `error: () => Error | null`；AppShell 用 `watch(menuError)`
    - `onErrorCaptured` 接住拉取失败 / 子树抛错，写 `menuLoadError` ref
  - AppShell template：`v-if menuLoadError` 渲染「菜单加载失败」错误态，
    sidebar 头部 + 登出按钮 + 错误主体三段；登出按钮在错误态下仍可见（保证
    任意菜单状态都能登出，与 react 仓 AppShellErrorBoundary 一致）
  - 删除 `FALLBACK_NAV` 常量 + `navItems` 的 `?? FALLBACK_NAV` 兜底（demo 兜底
    删除后，前后端语义对齐：失败不静默）
  - 测试 backendMenus.dom.test.ts：失败用例断言「菜单加载失败」+「HTTP 500」，
    断言静态树「型号维护」不漏出（与 react 同款）

## [0.1.0] — 2026-08-27

- 初始化台账：Vue 3.5 + Vite 前端镜像仓。历史变更见 git log 与 `.state/session.json`。
