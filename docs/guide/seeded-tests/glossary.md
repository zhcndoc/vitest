---
title: 术语表与常见问题 | 种子测试
outline: deep
---

# 术语表与常见问题 {#glossary-and-faq}

## 术语表 {#glossary}

### 示例 {#example}

以可读形式表示的测试输入，即带标签的 [`span`](/api/random#span)、[`many`](/api/random#many) 和 [`draw`](/api/random#draw) 调用的返回值。使用 [`examples`](/guide/seeded-tests/kept-seeds#examples) 选项可以在每次运行时都执行该示例。

### 模拟时钟 {#fake-clock}

测试运行期间替代 `Date` 和计时器的时钟。[`fakeTimers`](/guide/seeded-tests/fake-time) 选项为每次测试运行提供一个新时钟。

### 模拟随机函数 {#fake-random-functions}

用于替换 `Math.random()` 和 `crypto` 随机函数的函数。它们的返回值来自测试种子。请参阅[模拟随机函数](/guide/seeded-tests/fake-random)。

### 派生随机源 {#fork}

带有标签且独立于其父随机源的随机源。在一个派生随机源中新增随机调用，不会影响另一个派生随机源的值。请参阅[派生随机源](/guide/seeded-tests/random-values#forks)。

### 模糊测试 {#fuzzing}

使用大量生成的输入运行代码，以找出能触发失败的输入。设置了 [`repeats`](/guide/seeded-tests/many-seeds) 的种子测试就是一种模糊测试。每次重复运行都使用新种子生成新输入，失败的输入则可以通过其种子再次运行。

### 保留种子 {#kept-seed}

通过测试的 [`seeds`](/guide/seeded-tests/kept-seeds#seeds) 选项指定的种子。每次运行都会先运行保留种子，再运行新种子。

### 标签 {#label}

你为派生随机源、span、`many` 生成的数组或 `draw` 生成的值指定的名称。标签用来在缩减输出中标识各个值，同时也是示例的键。

### 随机源 {#random-source}

通过 `int`、`pick` 和 `uuid` 等方法返回随机值的对象。测试通过 [`context.random`](/guide/seeded-tests/random-values) 获得其随机源。所有方法请参阅 [Random API](/api/random)。

### 重复运行 {#repeat}

在同一次 Vitest 运行中再执行一次测试，使用独立的种子。通过 [`repeats`](/guide/seeded-tests/many-seeds) 选项设置重复次数。

### 重放 {#replay}

使用之前失败的种子运行一次测试。你可以通过报告中的[重放命令](/guide/seeded-tests/failed-seeds#replay-a-seed)启动重放。Vitest 也会自动重放，以确认能否[复现失败](/guide/seeded-tests/debugging#a-failure-that-does-not-repeat)。

### 运行种子 {#run-seed}

一次 Vitest 运行使用的种子，即 [`seed`](/config/seed) 选项的值。本次运行的其他所有种子均由它推导得出。

### 种子 {#seed}

生成器用来生成随机数序列的值。相同种子总会产生相同的序列。

### 测试种子 {#seed-of-a-test}

Vitest 根据运行种子、项目、文件、测试名称及所属各级套件的名称，为单个测试推导出的种子。报告中以 16 位十六进制数字显示，例如 `--replay-seed 46f01f11a800ae42`。

### 缩减 {#shrinking}

测试失败后，Vitest 会用数量更少、更简单的随机值重新运行该测试，寻找能以相同方式触发失败的更简单的输入。使用 [`shrink`](/config/shrink) 选项即可启用。请参阅[缩减](/guide/seeded-tests/shrinking)。

### 缩减后的输入 {#shrunk-input}

[缩减](#shrinking)的结果，即使用更少、更简单的随机值，仍能以与失败种子相同的方式触发失败的输入。

### 模拟测试 {#simulation-test}

由种子控制系统中所有随机因素的测试，包括数据、时间，以及网络或磁盘故障。请参阅[模拟测试](/guide/seeded-tests/simulation-tests)。

### Span {#span}

共同生成一个值的一组随机调用，带有一个标签。缩减会将这个值作为整体删除或简化。请参阅 [`span`](/api/random#span)。

### 重放记录 {#tape}

一段短文本，记录一次输入所用的随机数和各次 [`random.draw`](/api/random#draw) 调用的缩减步骤。重放记录以冒号分隔，紧跟在种子之后，例如 `46f01f11a800ae42:AQEAAwKr1arVAoT2goEI`。缩减后，重放命令和 `Keep` 行可通过重放记录运行缩减后的输入。

### 推进模式 {#tick-mode}

模拟时钟向前推进的方式。使用 [`tickMode: 'nextTimerAsync'`](/guide/seeded-tests/fake-time#async-code) 时，测试处于等待状态期间，时钟会自动前进到下一个计时器触发的时间。

## 常见问题 {#faq}

### 为什么测试在 CI 中失败，在我的机器上却能通过？ {#why-does-my-test-fail-in-ci-and-pass-on-my-machine}

每次运行都会获得新的种子，因此这 2 次运行测试的是不同的值。CI 日志中会提供一条命令，用于再次运行导致失败的值。请参阅[在本机复现 CI 中的失败](/guide/recipes/replay-ci-failure)。

### 为什么测试使用的值变了？ {#why-did-the-values-of-my-test-change}

未设置 `seed` 选项时，每次运行使用的值都会变化。即使种子相同，重命名或移动测试，或在其他随机调用之前新增随机调用，也会改变生成的值。请参阅[测试种子](/guide/seeded-tests/limits-and-rules#the-seed-of-a-test)。

### 为什么重放命令会通过？ {#why-does-the-replay-command-pass}

除了种子，失败还取决于其他运行或测试留下的状态、真实时间、真实 I/O，或失败后对代码所做的更改。请参阅[无法复现的失败](/guide/seeded-tests/debugging#a-failure-that-does-not-repeat)。

### 为什么失败测试的下方没有 `Replay` 行？ {#why-is-there-no-replay-row-below-my-failed-test}

该测试没有使用自身的种子。它没有从 `context.random` 或模拟随机函数中读取值，也没有设置 `now` 范围。Vitest 只为使用了种子的测试添加种子详情。

### `retry` 和 `repeats` 有什么区别？ {#what-is-the-difference-between-retry-and-repeats}

[`retry`](/api/test#retry) 用相同的值重新运行失败的测试，只要有一次运行通过，测试就算通过。[`repeats`](/api/test#repeats) 则用不同的值再次运行测试，即使上次运行通过也会继续。只要有一次失败，整个测试就算失败。

### 为什么 `--repeats` 没有改变测试的运行次数？ {#why-does-repeats-not-change-my-test}

测试自身的选项中已设置 `repeats`，该标志只会改变未指定重复次数的测试。可以通过[标签](/guide/seeded-tests/many-seeds#repeats-for-many-tests)设置次数。

### 监听模式下重新运行测试时，生成的值会改变吗？ {#do-the-values-change-when-a-test-runs-again-in-watch-mode}

不会。监听模式会在整个会话中保留相同的种子，因此测试每次重新运行时都会得到相同的值。请参阅 [`seed`](/config/seed#a-new-seed-on-every-run)。

### 我应该在配置中设置固定的 `seed` 吗？ {#should-i-set-a-fixed-seed-in-the-config}

固定种子会让每次运行得到相同的值。对随机值进行快照测试时需要这样做，但测试也就无法检查新值。一个折中方案是在 CI 中用提交哈希作为种子。请参阅[运行种子](/guide/seeded-tests/random-values#the-seed-of-the-run)。

### 应该保留示例还是种子？ {#should-i-keep-an-example-or-a-seed}

请保留 `Keep` 行显示的内容。示例保存的是值，代码更改后仍会测试相同的输入。种子保存的是随机数，代码更改后可能生成不同的值。请参阅[示例还是种子](/guide/seeded-tests/kept-seeds#an-example-or-a-seed)。

### 种子测试属于模糊测试吗？ {#is-a-seeded-test-a-fuzz-test}

启用重复运行时属于。它使用大量生成的输入运行代码，这正是[模糊测试](#fuzzing)的含义。Vitest 随机选取每个种子，因此需要多个值恰好同时出现的情况很少发生。请参阅[种子很少覆盖的输入](/guide/seeded-tests/limits-and-rules#inputs-that-seeds-rarely-reach)。

### 可以在 fast-check 或 faker 中使用 Vitest 的种子吗？ {#can-i-use-fast-check-or-faker-with-the-seed-of-vitest}

可以。请参阅[使用 fast-check 进行基于属性的测试](/guide/recipes/property-based-seed)和[可复现的模拟数据](/guide/recipes/reproducible-fake-data)。

### 为会写入数据库的测试缩减输入安全吗？ {#is-shrinking-safe-for-a-test-that-writes-to-a-database}

仅当每次运行都从相同状态开始时才安全，因为缩减会多次运行该测试。请参阅[有副作用的测试](/guide/seeded-tests/shrinking#tests-with-side-effects)。

### 种子测试可以与 `test.concurrent` 一起使用吗？支持浏览器模式吗？ {#do-seeded-tests-work-with-test-concurrent-and-in-browser-mode}

`context.random` 在所有环境下都可用。在 Node.js 22 和浏览器模式下，模拟随机函数和 `expect.sometimes` 在并发测试中存在限制，并发测试也无法使用 `fakeTimers`。请参阅[限制与规则](/guide/seeded-tests/limits-and-rules#concurrent-tests)。
