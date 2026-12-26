---
title: 命令行界面 | 指南
outline: deep
---

# 命令行界面。

## 命令

### `vitest`

在当前目录启动 Vitest。在开发环境中会自动进入监视模式，在 CI（或非交互式终端）中会自动进入运行模式。

你可以传递一个额外的参数作为要运行的测试文件的过滤器。例如：

```bash
vitest foobar
```

将只运行路径中包含 `foobar` 的测试文件。此过滤器仅检查包含关系，不支持正则表达式或 glob 模式（除非你的终端在 Vitest 接收过滤器之前处理了它）。

自 Vitest 3 起，你还可以通过文件名和行号指定测试：

```bash
$ vitest basic/foo.test.ts:10
```

::: warning
注意，Vitest 需要完整的文件名才能使此功能正常工作。它可以相对于当前工作目录，也可以是绝对文件路径。

```bash
$ vitest basic/foo.js:10 # ✅
$ vitest ./basic/foo.js:10 # ✅
$ vitest /users/project/basic/foo.js:10 # ✅
$ vitest foo:10 # ❌
$ vitest ./basic/foo:10 # ❌
```

目前 Vitest 也不支持范围：

```bash
$ vitest basic/foo.test.ts:10, basic/foo.test.ts:25 # ✅
$ vitest basic/foo.test.ts:10-25 # ❌
```

:::

### `vitest run`

执行单次运行，不进入监视模式。

### `vitest watch`

运行所有测试套件，但监视更改并在更改时重新运行测试。与不带参数调用 `vitest` 相同。在 CI 中或当 stdin 不是 TTY（非交互式环境）时将回退到 `vitest run`。

### `vitest dev`

`vitest watch` 的别名。

### `vitest related`

仅运行覆盖一系列源文件的测试。适用于静态导入（例如，`import('./index.js')` 或 `import index from './index.js`），但不适用于动态导入（例如，`import(filepath)`）。所有文件应相对于根文件夹。

适合与 [`lint-staged`](https://github.com/okonet/lint-staged) 或你的 CI 设置一起运行。

```bash
vitest related /src/index.ts /src/hello-world.js
```

`vitest related` 无法与 [`--changed`](/config/changed) 或 `--since-last-run` 一起使用。若要运行受 Git 报告为已变更的文件影响的测试，请使用 `vitest run --changed`。

::: tip
请记住，Vitest 默认以监视模式运行。如果你使用 `lint-staged` 之类的工具，还应传入 `--run` 选项，使命令可以正常退出。

```js [.lintstagedrc.js]
export default {
  '*.{js,ts}': 'vitest related --run',
}
```

:::

### `vitest bench`

只运行用于比较性能结果的[基准测试](/guide/features#benchmarking)。

### `vitest init`

`vitest init <name>` 可用于设置项目配置。目前，它仅支持 [`browser`](/guide/browser/) 值：

```bash
vitest init browser
```

### `vitest list`

`vitest list` 命令继承所有 `vitest` 选项以打印所有匹配测试的列表。此命令忽略 `reporters` 选项。默认情况下，它将打印所有匹配文件过滤器和名称模式的测试名称：

```shell
vitest list filename.spec.ts -t="some-test"
```

```txt
describe > some-test
describe > some-test > test 1
describe > some-test > test 2
```

你可以传递 `--json` 标志以 JSON 格式打印测试或将其保存到单独的文件中：

```bash
vitest list filename.spec.ts -t="some-test" --json=./file.json
```

如果 `--json` 标志没有接收值，它将把 JSON 输出到 stdout。

路径必须以 `.json` 结尾。输出到标准输出时，请将文件过滤条件放在该标志之前，否则过滤条件会被当作输出路径，Vitest 会抛出错误。

```bash
vitest list filename.spec.ts --json
```

你还可以传递 `--filesOnly` 标志仅打印测试文件：

```bash
vitest list --filesOnly
```

```txt
tests/test1.test.ts
tests/test2.test.ts
```

从 Vitest 5 开始，`vitest list` 会通过[静态解析测试文件](/api/advanced/vitest#parsespecifications)来收集测试，而不是运行这些文件。传入 `--no-static-parse` 可改为运行文件。Vitest 会以有限并发度解析测试文件，默认值为 `os.availableParallelism()`。可以通过 `--static-parse-concurrency` 选项更改并发度。

### `vitest doctor`

`vitest doctor` 会通过在每种候选配置下运行测试套件，测量在替代配置下测试套件的运行速度可以提升多少。候选配置根据当前配置选定：

```bash
vitest doctor
```

```
结果（每种配置取 3 次运行中的最短时间）

  基准（pool: forks · isolate: true）     4.08s
  pool: 'threads'                         3.64s (-11%)
  pool: 'vmThreads'                       1.33s (-67%)
  isolate: false                          1.28s (-69%)

建议：pool: 'vmThreads' (-67%)

  // vitest.config.ts
  import { defineConfig } from 'vitest/config'

  export default defineConfig({
    test: {
      pool: 'vmThreads', // 在此套件中测得快 67%
    },
  })
```

`isolate: false` 候选配置还会通过以随机文件顺序运行两次测试套件进行额外验证：如果任何测试依赖隔离，该候选配置会被报告为失败，而不会被推荐。当多个候选配置与最快配置相差不大时，doctor 会优先选择能够保留文件级隔离的配置。

Doctor 还会在获胜配置的基础上测试较低的 [`maxWorkers`](/config/maxworkers) 值：每个 worker 都会将其转换请求通过同一个主线程 Vite 服务器处理，因此超过某个数量后，增加 worker 会使运行变慢而不是变快。Doctor 从当前 worker 数量的一半开始，只要测试套件至少快 5%，就会继续将数量减半，并在建议中包含获胜的值。

在 DOM 或自定义环境中运行的测试套件，会分别在 `vmThreads` 和 `vmForks` 两个 VM 池下进行测量：它们让每个 worker 保留一个环境，从而摊销环境创建成本，同时仍为每个文件提供全新的 VM 上下文。`vmForks` 使用子进程而非 worker 线程；每个子进程都有自己的堆和垃圾回收器，因此哪个池更快取决于测试套件。对于无法在 worker 线程中运行的套件，应使用 VM 选项 `vmForks`。

如果安装了 `jsdom`，运行 `jsdom` 的项目也会在 `environment: 'happy-dom'` 下进行测量。该替换会针对每个项目单独应用；使用其他环境的项目会保留原环境。happy-dom 与 jsdom 采用不同的 DOM 实现，因此在采用此替换方案前，应验证依赖布局或导航功能的测试。当 [fs 模块缓存](/config/fsmodulecache) 关闭时，doctor 会在一次不计时的预热运行（用于填充缓存）之后测量 `fsModuleCache: true`，因此报告的时间就是重复运行时实际付出的时间。

每次测量都会运行完整的测试套件，包括浏览器项目：`isolate: false` 也会影响浏览器模式。无法影响浏览器项目的候选配置（`pool`、`environment`、fs 模块缓存）会根据仅运行 Node 端项目的结果选定。

失败的候选配置会附带其错误信息摘录。如果测试套件在当前配置下失败，doctor 会中止并显示错误：它需要一个通过测试的基准配置才能进行比较。

较短的测试套件会被多次测量，并报告其中的最佳时间，因此比较结果能够反映预热后的稳定状态。Doctor 会多次运行完整的测试套件，因此所需时间是普通运行时间的数倍。有关每个候选配置背后权衡的详细信息，请参阅[改进性能](/guide/improving-performance)。

即使没有候选配置可供比较，doctor 也会测量并报告基准配置。在 `vm` pool 上的配置还会与 `pool: 'threads'` 和 `isolate: false` 进行额外比较，该配置同样会复用 worker，但会在文件之间共享模块状态；已经使用其中一个 vm pool 的配置仍会在另一个 vm pool 下进行测量。

## Shell 自动补全

Vitest 为命令、选项和选项值提供 Shell 自动补全，由 [`@bomb.sh/tab`](https://github.com/bombshell-dev/tab) 提供支持。

### 设置

要在 zsh 中永久设置，请将此添加到你的 `~/.zshrc`：

```bash
# 添加到 ~/.zshrc 以实现永久自动补全（其他 shell 也可以这样做）
source <(vitest complete zsh)
```

### 包管理器集成

`@bomb.sh/tab` 与[包管理器](https://github.com/bombshell-dev/tab?tab=readme-ov-file#package-manager-completions)集成。直接运行 vitest 时自动补全生效：

::: code-group

```bash [npm]
npm vitest <Tab>
```

```bash [npm]
npm exec vitest <Tab>
```

```bash [pnpm]
pnpm vitest <Tab>
```

```bash [yarn]
yarn vitest <Tab>
```

```bash [bun]
bun vitest <Tab>
```

:::

对于包管理器自动补全，你应该单独安装 [Tab 的包管理器补全](https://github.com/bombshell-dev/tab?tab=readme-ov-file#package-manager-completions)。

## 选项

::: tip
Vitest 支持 [CLI 参数](https://github.com/cacjs/cac#dot-nested-options) 的驼峰式和短横线式。例如，`--passWithNoTests` 和 `--pass-with-no-tests` 都有效（`--no-color` 和 `--inspect-brk` 除外）。

Vitest 还支持不同的指定值的方式：`--reporter dot` 和 `--reporter=dot` 都有效。

如果选项支持值数组，你需要多次传递该选项：

```
vitest --reporter=dot --reporter=default
```

布尔选项可以用 `no-` 前缀否定。将值指定为 `false` 也有效：

```
vitest --no-api
vitest --api=false
```

:::

<!--@include: ./cli-generated.md-->

### shard

- **类型:** `string`
- **默认值:** 已禁用

要执行的测试套件分片，格式为 `<index>`/`<count>`，其中

- `count` 是一个正整数，分割部分的数量
- `index` 是一个正整数，分割部分的索引

此命令将所有测试分为 `count` 个相等的部分，并仅运行恰好位于 `index` 部分的那些测试。例如，要将测试套件分为三部分，请使用此命令：

```sh
vitest run --shard=1/3
vitest run --shard=2/3
vitest run --shard=3/3
```

:::warning
你不能在启用 `--watch` 的情况下使用此选项（开发模式下默认启用）。
:::

::: tip
如果在未指定输出文件的情况下使用 `--reporter=blob`，默认路径将包含当前分片配置以及来自 `VITEST_BLOB_LABEL` 的 blob 标签，或来自 blob reporter 的 `label` 选项，以避免与其他 Vitest 进程发生冲突。
:::

### merge-reports

- **类型:** `boolean | string`

合并指定文件夹中的所有 blob 报告（默认情况下为 `.vitest/blob/`）。你可以在此命令中使用任意 reporter（除了 [`blob`](/guide/reporters#blob-reporter)）：

```sh
vitest --merge-reports --reporter=junit
```

### since-last-run <Version type="experimental">5.1.0</Version> {#since-last-run}

- **类型：** `boolean`
- **默认值：** `false`

只运行自该测试上次运行以来依赖项发生变化的测试。如果测试上次运行时加载的某个文件，其修改时间晚于那次运行，或该文件已被删除，就会选中此测试。之前未使用此标志运行过的测试没有记录，因此始终会运行。上次运行失败的测试文件也会继续运行，直到通过为止，因为失败原因可能在记录的文件之外，例如环境变量或当时不可用的服务器。

```sh
vitest run --since-last-run
```

此标志会启用 [`changed`](/config/changed)、[`experimental.recordDependencies`](/config/experimental#experimental-recorddependencies) 和 `mtime`[提供者](/config/experimental#experimental-vcsprovider)。每次使用此标志运行时，都会更新已运行测试的记录，因此下次运行只会选中期间所做更改影响到的测试。若要再次运行所有测试，请不带此标志运行 Vitest，或使用 [`--clearCache`](#clearcache) 删除缓存。

此标志需要启用 [`cache`](/config/cache)。如果缓存已禁用，Vitest 会报错。

::: warning
修改时间来自文件系统。若 `git checkout` 或解压归档时将文件修改时间设为过去的时间，就无法检测到变化。测试上次运行时未加载的文件也无法检测，例如新建的 `.env` 文件或 `__mocks__` 文件。记录文件的完整列表请参阅 [`experimental.recordDependencies`](/config/experimental#experimental-recorddependencies)。
:::

关于它与 `--changed` 的比较，请参阅[仅运行受影响的测试](/guide/recipes/affected-tests)。

### last-failed

- **类型：** `boolean`
- **默认值：** `false`

只运行上次运行时失败的测试。Vitest 会从[结果缓存](/config/cache)中读取失败信息，并跳过其他所有测试文件和测试：

```sh
vitest run --last-failed
```

如果测试文件在测试之外失败（例如在 `beforeAll` 钩子或收集期间失败），Vitest 会运行该文件中的全部测试。Vitest 根据测试的完整名称进行选择，因此重命名的测试要等到不带此标志再次运行该文件时才会运行。如果上次运行没有测试失败，Vitest 会打印 `No failed tests found` 并以代码 1 退出，除非设置了 [`--passWithNoTests`](/config/passwithnotests)。

此标志可以与其他过滤条件组合使用。例如，`vitest run --last-failed -t login` 只运行名称匹配 `login` 的失败测试。在监听模式下，只有第一次运行会限制为失败测试。

本次运行会沿用测试失败时那次运行的[种子](/config/seed)，以便复现依赖种子的失败。

### replay-seed <Version>5.2.0</Version> {#replay-seed}

- **类型:** `string`

使用此种子为 [`context.random`](/api/random) 和 [`vi.useFakeRandom`](/api/vi#vi-usefakerandom) 生成值，每个选中的测试各运行一次。种子由 16 位十六进制数字组成。测试失败时，Vitest 会输出种子和带有此标志的命令。

```sh
vitest run src/raft.test.ts -t '^log entries are never lost$' --seed 158412337095872 --replay-seed 3fa2c9e1b07d5a44
```

::: warning
请注意，`replay-seed` 指定单个测试的种子，与全局 `seed` 不同。

请将它与失败运行的 [`--seed`](/config/seed) 一起使用，因为测试外部的值（例如 `beforeAll` 钩子中的值）由后者生成。设置了 [`repeats`](/api/test#repeats) 的测试也只运行一次。请参阅[种子测试](/guide/seeded-tests/failed-seeds#replay-a-seed)。
:::

[缩减](/guide/seeded-tests/shrinking)后，重放命令包含种子和缩减后输入的[重放记录](/guide/seeded-tests/kept-seeds#seeds)，格式为 `--replay-seed <seed>:<tape>`。此时测试会使用缩减后的输入运行一次，不再进行缩减。如果测试读取的随机值数量超过记录中的数量，其余值由种子生成。
