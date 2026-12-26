---
outline: deep
title: Vitest API
---

# Vitest

## mode <Deprecated /> {#mode}

自 Vitest 5 起，此属性始终为 `'test'`。

## 配置

根配置（或全局配置）。如果定义了项目，它们将把此项引用为 `globalConfig`。

::: warning
这是 Vitest 的配置，它不会扩展 _Vite_ 配置。它只包含来自 `test` 属性的解析值。
:::

## vite

这是一个全局 [`ViteDevServer`](https://vite.dev/guide/api-javascript#vitedevserver)。

## state <Experimental /> {#state}

::: warning
公共 `state` 是一个实验性 API（`vitest.state.getReportedEntity` 除外）。破坏性变更可能不会遵循 SemVer，请在使用时固定 Vitest 版本。
:::

全局状态存储当前测试的信息。默认情况下，它使用内部可序列化的 Task API，但我们建议改用 [Reported Tasks API](/api/advanced/reporters#reported-tasks)，方法是调用 `state.getReportedEntity()`：

```ts
const task = vitest.state.idMap.get(taskId) // 旧 API
const testCase = vitest.state.getReportedEntity(task) // 新 API
```

将来，旧 API 将不再暴露。

## 快照

全局快照管理器。Vitest 使用 `snapshot.add` 方法跟踪所有快照。

你可以通过 `vitest.snapshot.summary` 属性获取最新的快照摘要。

## 缓存

缓存管理器，存储之前测试运行的结果。Vitest 会在默认排序器中用它排列测试，也会用它通过 [`--last-failed`](/guide/cli#last-failed) 选择测试。

### cache.getTestSpecificationResult <Version type="experimental">5.0.4</Version> {#cache-gettestspecificationresult}

返回测试文件在之前测试运行中的结果；如果 Vitest 没有该文件的结果，则返回 `undefined`。

```ts
function getTestSpecificationResult(
  specification: TestSpecification
): CachedTestFileResult | undefined

interface CachedTestFileResult {
  /**
   * The file has a known failure.
   * A complete run of the file clears it, or a run in which every known failed test passes.
   */
  failed: boolean
  /**
   * Duration of the last complete run in milliseconds.
   */
  duration: number
  /**
   * Unix timestamp in milliseconds of the start of the last complete run.
   * It is not set if the file never ran completely.
   */
  lastRun?: number
  /**
   * Full names of the tests that failed in the last run of the file.
   * `--last-failed` runs only these tests.
   * It is not set if the failure happened outside of tests, for example in a hook or during collection.
   */
  failedTests?: string[]
  /**
   * The seed of the run that recorded the failure. `--last-failed` runs with this seed.
   * It is set only if the file has a known failure.
   */
  seed?: string
}
```

如果某次运行被取消，或仅执行了文件的一部分（例如因为测试名称模式、行过滤器或 `.only`），则该运行不完整。

::: warning
`vitest.cache.getFileTestResults` 和 `vitest.cache.getFileStats` 已弃用，并将在下一个主版本中移除。请使用 `getTestSpecificationResult` 替代 `getFileTestResults`。Vitest 不再缓存文件大小；如果你的排序器需要文件大小，请从文件系统中读取。
:::

## 监听器 <Version>4.0.0</Version> {#watcher}

Vitest 监听器的实例，具有跟踪文件更改和重新运行测试的有用方法。如果内置监听器被禁用，你可以将自己的监听器与 `onFileChange`、`onFileDelete` 或 `onFileCreate` 一起使用。

## 项目

属于用户项目的 [测试项目](/api/advanced/test-project) 数组。如果用户未指定这些项目，此数组将仅包含一个 [根项目](#getrootproject)。

Vitest 将确保此数组中始终至少有一个项目。如果用户指定了不存在的 `--project` 名称，Vitest 会在定义此数组之前抛出错误。

## getRootProject

```ts
function getRootProject(): TestProject
```

这会返回根测试项目。根项目通常不会运行任何测试，也不会包含在 `vitest.projects` 中，除非用户在配置中显式包含根配置，或者根本没有定义任何项目。

根项目的主要目标是设置全局配置。实际上，`rootProject.config` 直接引用 `rootProject.globalConfig` 和 `vitest.config`：

```ts
rootProject.config === rootProject.globalConfig === rootProject.vitest.config
```

## provide

```ts
function provide<T extends keyof ProvidedContext & string>(
  key: T,
  value: ProvidedContext[T],
): void
```

Vitest 暴露了 `provide` 方法，它是 `vitest.getRootProject().provide` 的简写。使用此方法，你可以将值从主线程传递给测试。所有值在存储前都会通过 `structuredClone` 检查，但值本身不会被克隆。

要在测试中接收值，你需要从 `vitest` 入口点导入 `inject` 方法：

```ts
import { inject } from 'vitest'
const port = inject('wsPort') // 3000
```

为了获得更好的类型安全，我们鼓励你扩充 `ProvidedContext` 的类型：

```ts
import { createVitest } from 'vitest/node'

const vitest = await createVitest('test', {
  watch: false,
})
vitest.provide('wsPort', 3000)

declare module 'vitest' {
  export interface ProvidedContext {
    wsPort: number
  }
}
```

::: warning
严格来说，`provide` 是 [`TestProject`](/api/advanced/test-project) 的方法，因此它仅限于特定项目。但是，所有项目都会继承根项目的值，这使得 `vitest.provide` 成为向测试传递值的通用方式。
:::

## getProvidedContext

```ts
function getProvidedContext(): ProvidedContext
```

这会返回根上下文对象。这是 `vitest.getRootProject().getProvidedContext` 的简写。

## getProjectByName

```ts
function getProjectByName(name: string): TestProject
```

此方法按名称返回项目。类似于调用 `vitest.projects.find`。

::: warning
如果项目不存在，此方法将返回根项目——如果返回的项目正是你要查找的项目，请再次检查名称。

如果用户没有自定义名称，Vitest 将分配一个空字符串作为名称。
:::

## globTestSpecifications

```ts
function globTestSpecifications(
  filters?: string[],
): Promise<TestSpecification[]>
```

此方法通过 [`project.globTestFiles`](/api/advanced/test-project#globtestfiles) 收集所有项目中的每个测试来构建新的 [测试规范](/api/advanced/test-specification)。它接受字符串过滤器来匹配测试文件——这些与 [CLI 支持](/guide/filtering#cli) 的过滤器相同。

此方法会自动缓存所有测试规范。下次调用 [`getModuleSpecifications`](#getmodulespecifications) 时，除非之前调用了 [`clearSpecificationsCache`](#clearspecificationscache)，否则它将返回相同的规范。

::: warning
从 Vitest 3 开始，如果 `poolMatchGlob` 有多个池或启用了 `typecheck`，则可能存在具有相同模块 ID（文件路径）的多个测试规范。此可能性将在 Vitest 4 中移除。
:::

```ts
const specifications = await vitest.globTestSpecifications(['my-filter'])
// [TestSpecification{ moduleId: '/tests/my-filter.test.ts' }]
console.log(specifications)
```

## getRelevantTestSpecifications

```ts
function getRelevantTestSpecifications(
  filters?: string[]
): Promise<TestSpecification[]>
```

此方法通过调用 [`project.globTestFiles`](/api/advanced/test-project#globtestfiles) 解析每个测试规范。它接受字符串过滤器来匹配测试文件——这些与 [CLI 支持](/guide/filtering#cli) 的过滤器相同。如果指定了 `--changed` 标志，列表将被过滤为仅包含已更改的文件。`getRelevantTestSpecifications` 不会运行任何测试文件。

::: warning
此方法可能很慢，因为它需要根据 `--changed` 标志进行过滤。如果你只需要测试文件列表，请不要使用它。

- 如果你需要获取已知测试文件的规范列表，请改用 [`getModuleSpecifications`](#getmodulespecifications)。
- 如果你需要获取所有可能测试文件的列表，请使用 [`globTestSpecifications`](#globtestspecifications)。

:::

## mergeReports

```ts
function mergeReports(directory?: string): Promise<TestRunResult>
```

合并位于指定目录中的多个运行报告（如果未指定，则使用 `--merge-reports` 的值）。此值也可以设置在 `config.mergeReports` 上（默认会读取 `.vitest/blob/` 文件夹）。

请注意，`directory` 将始终相对于工作目录解析。

如果设置了 `config.mergeReports`，[`startVitest`](/guide/advanced/tests) 会自动调用此方法。

## collect

```ts
function collect(
  filters?: string[],
  options?: {
    staticParse?: boolean
    staticParseConcurrency?: number
  }
): Promise<TestRunResult>
```

根据 `staticParse` 的值，此方法会通过静态分析收集测试文件（默认行为），或运行代码但不执行测试回调。`collect` 会返回未处理的错误和一个 [test module](/api/advanced/test-module) 数组。它接受字符串过滤条件来匹配测试文件，与 [CLI 支持的过滤条件](/guide/filtering#cli)相同。

此方法根据配置中的 `include`、`exclude` 和 `includeSource` 值解析测试规范。更多信息请参阅 [`project.globTestFiles`](/api/advanced/test-project#globtestfiles)。如果指定了 `--changed` 标志，列表将被过滤为仅包含已更改的文件；如果指定了 [`--shard`](/guide/cli#shard)，则只收集当前分片中的文件。

::: warning
请注意，从 Vitest 5 开始，默认通过静态分析收集测试。如果通过第二个选项禁用了静态分析，Vitest 会像运行常规测试一样隔离运行每个测试文件。这会让此方法变得很慢，除非你在收集测试前手动禁用隔离。
:::

## 启动

```ts
function start(filters?: string[]): Promise<TestRunResult>
```

初始化报告器、覆盖率提供者并运行测试。此方法接受字符串过滤器来匹配测试文件——这些与 [CLI 支持](/guide/filtering#cli) 的过滤器相同。

::: warning
如果还调用了 [`vitest.standalone()`](#standalone)，则不应调用此方法。如果你需要在 Vitest 初始化后运行测试，请改用 [`runTestSpecifications`](#runtestspecifications) 或 [`rerunTestSpecifications`](#runtestspecifications)。
:::

如果未设置 `config.mergeReports` 和 `config.standalone`，[`startVitest`](/guide/advanced/tests) 会自动调用此方法。

## 独立模式 <Version type="experimental">4.1.1</Version> {#standalone}

```ts
function standalone(): Promise<void>
```

- **别名:** `init` <Deprecated />

初始化报告器和覆盖率提供者。此方法不会运行任何测试。如果提供了 `--watch` 标志，即使未调用此方法，Vitest 仍会运行已更改的测试。

从内部实现来看，仅当启用 [`--standalone`](/guide/cli#standalone) 标志时才会调用此方法。

::: warning
如果同时调用了 [`vitest.start()`](#start)，则不应调用此方法。
:::

如果设置了 `config.standalone`，[`startVitest`](/guide/advanced/tests) 会自动调用此方法。

## getModuleSpecifications

```ts
function getModuleSpecifications(moduleId: string): TestSpecification[]
```

返回与模块 ID 相关的测试规范列表。ID 应该已经解析为绝对文件路径。如果 ID 不匹配 `include` 或 `includeSource` 模式，返回的数组将为空。

此方法可以根据 `moduleId` 和 `pool` 返回已缓存的规范。但请注意，[`project.createSpecification`](/api/advanced/test-project#createspecification) 始终返回一个新实例，并且不会自动缓存。然而，当调用 [`runTestSpecifications`](#runtestspecifications) 时，规范会自动缓存。

::: warning
自 Vitest 3 起，此方法使用缓存来检查文件是否为测试文件。为确保缓存不为空，请至少调用一次 [`globTestSpecifications`](#globtestspecifications)。
:::

## clearSpecificationsCache

```ts
function clearSpecificationsCache(moduleId?: string): void
```

当调用 [`globTestSpecifications`](#globtestspecifications) 或 [`runTestSpecifications`](#runtestspecifications) 时，Vitest 会自动缓存每个文件的测试规范。此方法会根据第一个参数清除给定文件的缓存或清除整个缓存。

## runTestSpecifications

```ts
function runTestSpecifications(
  specifications: TestSpecification[],
  allTestsRun = false
): Promise<TestRunResult>
```

此方法根据接收到的[规范](/api/advanced/test-specification)运行每个测试，不会应用 [`--shard`](/guide/cli#shard) 选项。覆盖率提供者会使用第二个参数 `allTestsRun`，判断是否需要在报告中包含未覆盖的文件。

::: warning
此方法不会触发 `onWatcherRerun`、`onWatcherStart` 和 `onTestsRerun` 回调。如果你是基于文件更改重新运行测试，请考虑使用 [`rerunTestSpecifications`](#runtestspecifications) 代替。
:::

## rerunTestSpecifications

```ts
function rerunTestSpecifications(
  specifications: TestSpecification[],
  allTestsRun = false
): Promise<TestRunResult>
```

此方法会发出 `reporter.onWatcherRerun` 和 `onTestsRerun` 事件，然后使用 [`runTestSpecifications`](#runtestspecifications) 运行测试。如果主进程中没有错误，它将发出 `reporter.onWatcherStart` 事件。

## runTestFiles <Version>4.1.0</Version> {#runtestfiles}

```ts
function runTestFiles(
  filepaths: string[],
  allTestsRun = false
): Promise<TestRunResult>
```

This automatically creates the specs to run based on the file path filter.

This differs from [`start`](#start) because it does not create a coverage provider, trigger the `onInit` and `onWatcherStart` events, or throw an error when there are no runnable files (in which case, the function returns an empty array without triggering a test run).

This function accepts the same filters as [`start`](#start) and the CLI.

## updateSnapshot

```ts
function updateSnapshot(files?: string[]): Promise<TestRunResult>
```

更新指定文件中的快照。如果未提供文件，它将更新包含失败测试和过时快照的文件。

## collectTests

```ts
function collectTests(
  specifications: TestSpecification[]
): Promise<TestRunResult>
```

执行测试文件而不运行测试回调。`collectTests` 返回未处理的错误和 [测试模块](/api/advanced/test-module) 数组。

此方法的工作方式与 [`collect`](#collect) 完全相同，但你需要自己提供测试规范。它不会应用 [`--shard`](/guide/cli#shard) 选项。

::: warning
请注意，Vitest 不使用静态分析来收集测试。Vitest 将像运行常规测试一样，隔离执行每个测试文件。这使得此方法非常慢，除非你在收集测试之前禁用了隔离。
:::

## cancelCurrentRun

```ts
function cancelCurrentRun(reason: CancelReason): Promise<void>
```

此方法会优雅地取消所有正在进行的测试。它将停止当前正在运行的测试，并且不会运行已经计划但尚未开始的测试。

## setGlobalTestNamePattern

```ts
function setGlobalTestNamePattern(pattern: string | RegExp): void
```

此方法覆盖全局 [测试名称模式](/config/testnamepattern)。

::: warning
此方法不会开始运行任何测试。要使用更新后的模式运行测试，请调用 [`runTestSpecifications`](#runtestspecifications)。
:::

## getGlobalTestNamePattern <Version>4.0.0</Version> {#getglobaltestnamepattern}

```ts
function getGlobalTestNamePattern(): RegExp | undefined
```

返回用于全局测试名称模式的正则表达式。

## resetGlobalTestNamePattern

```ts
function resetGlobalTestNamePattern(): void
```

此方法重置 [测试名称模式](/config/testnamepattern)。这意味着 Vitest 现在不会跳过任何测试。

::: warning
此方法不会开始运行任何测试。要不带模式运行测试，请调用 [`runTestSpecifications`](#runtestspecifications)。
:::

## 启用快照更新

```ts
function enableSnapshotUpdate(): void
```

启用允许在运行测试时更新快照的模式。调用此方法后运行的每个测试都将更新快照。要禁用该模式，请调用 [`resetSnapshotUpdate`](#resetsnapshotupdate)。

::: warning
此方法不会开始运行任何测试。要更新快照，请使用 [`runTestSpecifications`](#runtestspecifications) 运行测试。
:::

## 重置快照更新

```ts
function resetSnapshotUpdate(): void
```

禁用允许在运行测试时更新快照的模式。此方法不会开始运行任何测试。

## 使文件失效

```ts
function invalidateFile(filepath: string): void
```

此方法使每个项目缓存中的文件失效。如果你依赖自己的监视器（watcher），因为 Vite 的缓存会持续保留在内存中，所以此方法最有用。

::: danger
如果你禁用了 Vitest 的监视器但仍让 Vitest 保持运行，重要的是使用此方法手动清除缓存，因为无法禁用缓存。此方法还会使该文件的导入者（importers）失效。
:::

## 导入

<!--@include: ./import-example.md-->

使用 Vite 模块运行器导入文件。该文件将由 Vite 使用全局配置进行转换，并在单独的上下文中执行。请注意，`moduleId` 将相对于 `config.root`。

::: danger
`project.import` 会复用 Vite 的模块图，因此使用常规导入导入相同模块将返回不同的模块：

```ts
import * as staticExample from './example.js'
const dynamicExample = await vitest.import('./example.js')

dynamicExample !== staticExample // ✅
```

:::

::: info
从内部来看，Vitest 使用此方法导入全局设置、自定义覆盖率提供者和自定义报告器，这意味着只要它们属于同一个 Vite 服务器，它们就会共享相同的模块图。
:::

## 关闭

```ts
function close(): Promise<void>
```

关闭所有项目及其关联资源。这只能调用一次；关闭承诺（promise）会被缓存，直到服务器重启。

## 退出

```ts
function exit(force = false): Promise<void>
```

关闭所有项目并退出进程。如果 `force` 设置为 `true`，进程将在关闭项目后立即退出。

此方法还会强制调用 `process.exit()`，如果进程在 [`config.teardownTimeout`](/config/teardowntimeout) 毫秒后仍然处于活动状态。

## 是否保持服务器运行

```ts
function shouldKeepServer(): boolean
```

如果测试完成后应保持服务器运行，此方法将返回 `true`。这通常意味着启用了 `watch` 模式。

## 服务器重启时的回调

```ts
function onServerRestart(fn: OnServerRestartHandler): void
```

注册一个处理程序，当服务器因配置更改而重启时将调用该处理程序。

## 取消时的回调

```ts
function onCancel(fn: (reason: CancelReason) => Awaitable<void>): () => void
```

注册一个处理程序，当使用 [`vitest.cancelCurrentRun`](#cancelcurrentrun) 取消测试运行时将调用该处理程序。

自 4.0.10 起，`onCancel` 会试验性地返回一个清理函数，该函数将移除监听器。自 4.1.0 起，此行为被视为稳定。

## 关闭时的回调

```ts
function onClose(fn: () => Awaitable<void>): void
```

注册一个处理程序，当服务器关闭时将调用该处理程序。

## 测试重新运行时的回调

```ts
function onTestsRerun(fn: OnTestsRerunHandler): void
```

注册一个处理程序，当测试重新运行时将调用该处理程序。当手动调用 [`rerunTestSpecifications`](#reruntestspecifications) 或文件更改且内置监视器安排重新运行时，测试可能会重新运行。

## 过滤被监视规范时的回调

```ts
function onFilterWatchedSpecification(
  fn: (specification: TestSpecification) => boolean
): void
```

注册一个处理程序，当文件更改时会调用它。此回调应返回 `true` 或 `false`，表示是否需要重新运行该测试文件。

使用此方法，你可以接入默认监视器逻辑，以延迟或丢弃用户当前不想跟踪的测试：

```ts
const continuesTests: string[] = []

myCustomWrapper.onContinuesRunEnabled(testItem =>
  continuesTests.push(item.fsPath)
)

vitest.onFilterWatchedSpecification(specification =>
  continuesTests.includes(specification.moduleId)
)
```

Vitest 可以根据 `pool` 或 `locations` 选项为同一文件创建不同的规范，因此不要依赖引用。Vitest 还可以从 [`vitest.getModuleSpecifications`](#getmodulespecifications) 返回缓存的规范 - 该缓存基于 `moduleId` 和 `pool`。请注意，[`project.createSpecification`](/api/advanced/test-project#createspecification) 始终返回一个新实例。

## 匹配项目过滤器 <Version>3.1.0</Version> {#matchesprojectfilter}

```ts
function matchesProjectFilter(name: string): boolean
```

检查名称是否匹配当前的 [项目过滤器](/guide/cli#project)。如果没有项目过滤器，这将始终返回 `true`。

无法以编程方式更改 `--project` CLI 选项。

## 等待测试运行结束 <Version>4.0.0</Version> {#waitfortestrunend}

```ts
function waitForTestRunEnd(): Promise<void>
```

如果正在进行测试运行，返回一个会在测试运行完成时 resolve 的 Promise。

## 创建覆盖率提供者 <Version>4.0.0</Version> {#createcoverageprovider}

```ts
function createCoverageProvider(): Promise<CoverageProvider | null>
```

如果配置中启用了 `coverage`，则创建一个覆盖率提供者。如果你使用 [`start`](#start) 或 [`standalone`](#standalone) 方法运行测试，这会自动完成。

::: warning
如果 [`coverage.clean`](/config/coverage#coverage-clean) 未设置为 `false`，此方法还会清除所有先前的报告。
:::

## 启用覆盖率 <Version>4.0.0</Version> {#enablecoverage}

```ts
function enableCoverage(): Promise<void>
```

此方法为在此调用之后运行的测试启用覆盖率。`enableCoverage` 不会运行任何测试；它只会设置 Vitest 以收集覆盖率。

如果尚不存在覆盖率提供者，它会创建一个新的。

## 禁用覆盖率 <Version>4.0.0</Version> {#disablecoverage}

```ts
function disableCoverage(): void
```

此方法禁用在此之后运行的测试的覆盖率收集。

## 获取种子 <Version>4.0.0</Version> {#getseed}

```ts
function getSeed(): string
```

返回本次运行的种子，即 [`seed`](/config/seed) 选项的字符串值，或 Vitest 为本次运行生成的随机种子。

在 Vitest 5.2 之前，此方法返回一个数字。如果测试未按随机顺序运行，则返回 `null`。

## experimental_parseSpecification <Version type="experimental">4.0.0</Version> <Experimental /> {#parsespecification}

```ts
function experimental_parseSpecification(
  specification: TestSpecification
): Promise<TestModule>
```

此函数会收集文件内的所有测试而不运行它。它在 Vite 的 `ssrTransform` 之上使用 Rollup 的 `parseAst` 函数静态分析文件，并尽可能收集测试。只有第一个参数是字符串、模板字符串、数字、变量、类似 `MyClass.name` 的属性，或由这些形式构成的条件表达式（`a ? b : c`、`a ?? b`、`a || b`）时，才会收集该调用；因此 `test(getName(), fn)` 不会被收集。对于 `test(isWindows ? 'a' : 'b', fn)` 这类名称不是字面量的测试，收集时会将其源码作为名称。测试仍会保留位置信息，但测试名称模式无法匹配它。

::: warning
如果 Vitest 无法分析测试名称，它会向测试或套件注入一个 `dynamic: true` 属性。`id` 也会带有 `-dynamic` 后缀，以免破坏正确收集的测试。

Vitest 总是会在带有 `for` 或 `each` 修饰器的测试，或具有动态名称的测试（例如，`hello ${property}` 或 `'hello' + ${property}`）中注入此属性。Vitest 仍会为测试分配一个名称，但该名称不能用于过滤测试。

Vitest 无法让动态测试支持过滤，但你可以使用 `escapeTestName` 函数将带有 `for` 或 `each` 修饰器的测试转换为名称模式：

```ts
import { escapeTestName } from 'vitest/node'

// 转换为 /hello, .+?/
const escapedPattern = new RegExp(escapeTestName('hello, %s', true))
```

:::

::: warning
Vitest 只会收集文件中定义的测试。它永远不会跟踪导入到其他文件中的内容。

Vitest 会收集所有 `it`、`test`、`suite` 和 `describe` 定义，即使它们不是从 `vitest` 入口点导入的。
:::

## parseSpecifications <Version>5.0.0</Version> {#parsespecifications}

```ts
function parseSpecifications(
  specifications: TestSpecification[],
  options?: {
    concurrency?: number
  }
): Promise<TestModule[]>
```

此方法会从规范数组中 [收集测试](#parsespecification)。默认情况下，Vitest 一次只运行 `os.availableParallelism()` 数量的规范，以减少潜在的性能下降。你可以在第二个参数中指定不同的数字。

## clearCache <Version>5.0.0</Version> {#clearcache}

```ts
function clearCache(): Promise<void>
```

删除所有 Vitest 缓存，包括 [`fsModuleCache`](/config/fsmodulecache)。

此方法自 Vitest 4.0.11 起以实验性方法 `experimental_clearCache` 的形式提供。

## getSourceModuleDiagnostic <Version>5.2.0</Version> {#getsourcemodulediagnostic}

```ts
function getSourceModuleDiagnostic(
  moduleId: string,
  testModule?: TestModule,
): Promise<SourceModuleDiagnostic>
```

::: details 类型

```ts
export interface ModuleDefinitionLocation {
  line: number
  column: number
}

export interface SourceModuleLocations {
  modules: ModuleDefinitionDiagnostic[]
  untracked: ModuleDefinitionDiagnostic[]
}

export interface ModuleDefinitionDiagnostic {
  start: ModuleDefinitionLocation
  end: ModuleDefinitionLocation
  startIndex: number
  endIndex: number
  url: string
  resolvedId: string
}

export interface ModuleDefinitionDurationsDiagnostic extends ModuleDefinitionDiagnostic {
  selfTime: number
  totalTime: number
  external?: boolean
}

export interface UntrackedModuleDefinitionDiagnostic {
  url: string
  resolvedId: string
  selfTime: number
  totalTime: number
  external?: boolean
}

export interface SourceModuleDiagnostic {
  modules: ModuleDefinitionDurationsDiagnostic[]
  untrackedModules: UntrackedModuleDefinitionDiagnostic[]
}
```

:::

返回模块的诊断信息。如果未提供 [`testModule`](/api/advanced/test-module)，`selfTime` 和 `totalTime` 将在上次运行的所有测试中聚合。如果模块未转换或执行，诊断信息将为空。

::: warning
目前不支持 [浏览器](/guide/browser/) 模块。
:::

此方法自 Vitest 4.0.15 起以实验性方法 `experimental_getSourceModuleDiagnostic` 的形式提供。

## 创建报告 <Version>5.0.0</Version> {#createreport}

```ts
function createReport(scope: string): Report
```

创建一个仅限于给定作用域的报告。`Report` 遵循 Vitest 关于[在文件系统中存储产物](/guide/advanced/reporters#storing-artifacts-on-file-system)的规则。

`Report` 提供了一组用于在文件系统上写入测试结果、临时文件和其他工件的实用工具。它尤其适用于自定义报告器之类的第三方集成。

`Report` 的所有操作都仅限于给定的 `scope`。单个报告不能干扰其他报告。在内部，Vitest 会创建 `.vitest` 目录，其中每个 `scope` 都会创建自己的目录。这种 `.vitest` 目录约定减少了最终用户需要在 `.gitignore` 中指定的条目数量。

```ts
import type { Report } from 'vitest/node'

const scope = 'example-yaml-reporter'

// 如果目录尚不存在，则自动创建 `<project-root>/.vitest/example-yaml-reporter/`
// 目录
const report: Report = vitest.createReport(scope)
```

### Report.root

```ts
const root: string
```

此作用域的根目录。

```ts
const report = vitest.createReport('my-json-reporter')

// 是 <project-root>/.vitest/my-json-reporter
const root = report.root
```

### Report.clean

```ts
function clean(): Promise<void>
```

清理此作用域的报告目录。

```ts
const report = vitest.createReport('my-json-reporter')

// 删除 <project-root>/.vitest/my-json-reporter/ 内的所有内容
await report.clean()
```

### Report.writeFile

```ts
function writeFile(
  filename: string,
  content: string | Uint8Array,
  encoding?: BufferEncoding
): Promise<void>
```

将文件写入此作用域的报告目录。默认情况下，文件将使用 UTF-8 编码写入。文件名相对于作用域目录。

```ts
const report = vitest.createReport('my-json-reporter')

// 将文件写入 .vitest/my-json-reporter/test-report.json
await report.writeFile('test-report.json', JSON.stringify(results))
```

### Report.readFile

```ts
function readFile(filename: string, encoding?: BufferEncoding): Promise<string>
```

从此作用域的报告目录中读取文件。

```ts
const report = vitest.createReport('my-json-reporter')

// 从 .vitest/my-json-reporter/test-report.json 读取文件
const content: string = await report.readFile('test-report.json')
```

### Report.readdir

```ts
function readdir(): Promise<string[]>
```

读取此作用域的报告目录内容。

```ts
const report = vitest.createReport('my-json-reporter')

// 读取 .vitest/my-json-reporter 中的内容
const filenames: string[] = await report.readdir()
```

### Report.delete

```ts
function delete(filename: string): Promise<void>
```

从此作用域的报告目录中删除文件。

```ts
const report = vitest.createReport('my-json-reporter')

// 删除 .vitest/my-json-reporter/test-report.json 中的文件
await report.delete('test-report.json')
```
