---
title: 限制与规则 | 种子测试
outline: deep
---

# 限制与规则 {#limits-and-rules}

只有当种子能够控制导致失败的所有因素时，才能复现失败。[限制](#limits)部分列出了种子无法控制的因素，以及某些功能不适用的情况。[规则](#rules)部分介绍了大多数测试很少遇到的情况下的具体行为。你无需从头到尾阅读本页，指南中的其他页面会链接到相应的小节。

## 限制 {#limits}

### 种子无法控制的因素 {#what-a-seed-does-not-control}

- 真实计时器、真实 I/O，以及等待它们的 Promise 的完成顺序。
- 其他工作线程、子进程和 iframe。它们都有各自的随机函数。
- 操作系统提供的值，例如端口、进程 ID 和临时文件名。
- 未设置 `now` 选项的[模拟计时器](/guide/seeded-tests/fake-time)的起始时间。此时计时器从真实时间开始，所以依赖日期的失败可能在另一天运行时通过。

### 每次重复运行都相同的值 {#values-that-are-the-same-in-every-repeat}

[重复运行](/guide/seeded-tests/many-seeds)之间只有测试本身的值会发生变化。以下值来自运行种子，因此保持不变，[缩减](/guide/seeded-tests/shrinking)也不会改变它们。

- [`vi.createRandom`](/api/vi#vi-createrandom) 和 [`project.createRandom`](/api/advanced/test-project#createrandom)。
- `beforeAll` 钩子以及文件和工作线程作用域的夹具中的模拟随机值。
- 模块加载时取得的模拟随机值。

### 种子很少覆盖的输入 {#inputs-that-seeds-rarely-reach}

每次[重复运行](/guide/seeded-tests/many-seeds)都会随机取得一个新种子，Vitest 不会根据之前的运行结果选择下一个种子。因此，需要多个值同时精确匹配的情况极少出现。假设解析器为以 `%PDF` 开头的文件设置了一条单独的处理路径，调用 `random.bytes(4)` 大约每 40 亿次才会生成一次这样的文件头。单靠增加重复次数几乎无法覆盖这条路径。

请将这种情况作为输入选项之一，做法参见[构造有效的值](/guide/seeded-tests/random-values#build-a-valid-value)。

```ts
// half of the runs test a PDF header
const header = random.bool() ? new TextEncoder().encode('%PDF') : random.bytes(4)
```

如果种子始终没有覆盖你预期的某种情况，[`expect.sometimes`](/guide/seeded-tests/many-seeds#check-that-the-seeds-reach-a-case) 会提示你。

### 模拟随机函数 {#fake-random-functions}

[模拟函数](/guide/seeded-tests/fake-random)无法让以下值稳定复现。

- 在启动模拟前就已加载，并保留了真实函数引用的库所生成的值。请使用 [`fakeRandom.enableGlobally`](/config/fakerandom#fakerandom-enableglobally)。
- `nanoid` 和 `uuid` 等将随机字节保存在池中的库生成的值。这些库先使用之前调用时生成的字节，因此一个测试取得的值取决于同一文件中先于它运行的测试。
- OpenSSL 在 `node:crypto` 和 `crypto.subtle` 中生成的密钥、签名和其他值。请在夹具中从固定数据加载密钥。

设置固定的 [`seed`](/config/seed) 后，每次运行都会得到相同的值。如果某些值在每次运行时必须不同，例如写入在多次运行之间保留数据的数据库中的数据行，请勿对其使用模拟函数。

### 并发测试 {#concurrent-tests}

在 Node.js 24 及更高版本中，Vitest 能判断是哪个[并发](/api/test#test-concurrent)测试调用了某个函数。在 Node.js 22 和浏览器模式下则无法判断（请参阅[并发测试](/guide/test-context#concurrent-tests)）。在这些环境中需要注意以下事项。

- [`fakeRandom`](/api/test#fakerandom) 和 [`vi.useFakeRandom`](/api/vi#vi-usefakerandom) 提供的模拟函数在并发测试中会抛出错误。请使用 [`context.random`](/guide/seeded-tests/random-values)。
- [`expect.sometimes`](/api/expect#expect-sometimes) 可能会将调用计入错误的测试。请使用[测试上下文](/guide/test-context)中的 `expect`。

在所有版本中，并发测试都不能使用 [`fakeTimers`](/api/test#faketimers)，因为它们共享同一个时钟。

### 项目和浏览器模式 {#projects-and-browser-mode}

- 每个项目都会得到不同的值。在浏览器模式下，每个[浏览器实例](/config/browser/instances)都是独立的项目。
- [缩减](/guide/seeded-tests/shrinking)后，截图和失败时的[追踪记录](/config/experimental#experimental-tracetimeline)仍展示失败种子对应的运行过程，未应用缩减后的输入。

## 规则 {#rules}

### 测试种子 {#the-seed-of-a-test}

Vitest 根据运行种子、项目名称、文件路径、测试及其所属各级套件的名称推导出测试种子。请参阅[随机值](/guide/seeded-tests/random-values#the-values-of-a-test)。

在运行种子相同的情况下，以下操作不会改变测试生成的值。

- 使用过滤条件只运行这个测试或这个文件，
- 打乱测试顺序，
- 添加、删除或更改其他测试。

以下操作会改变生成的值。

- 重命名测试或其所属的任一套件，
- 将测试移动到另一个文件或套件，
- 在另一个项目或浏览器实例中运行测试，
- 在你关注的调用之前添加或删除一次随机调用。使用[派生随机源](/guide/seeded-tests/random-values#forks)可以将影响限制在测试的某一部分。

[重试](/api/test#retry)会用相同的值重新运行测试。每次[重复运行](/guide/seeded-tests/many-seeds)都会得到不同的值。

### 重复运行 {#repeats}

以下规则补充了[多个种子](/guide/seeded-tests/many-seeds)中的说明。

- `repeats: 99` 会额外运行 99 次，因此测试共运行 100 次。首次运行使用的值与未设置 `repeats` 时相同。
- 即使某次重复运行失败，其余重复运行也会执行。只要有一次重复运行失败，整个测试就算失败。
- `--repeats` 标志和 [`repeats`](/config/repeats) 配置项不会影响自行设置了 `repeats` 的测试。如果希望集中调整这类测试的重复次数，请使用[标签](/guide/seeded-tests/many-seeds#repeats-for-many-tests)设置。
- 使用 [`retry`](/api/test#retry) 时，失败的重复运行会用相同的种子重试。如果重试通过，该次重复运行就算通过。如果希望任何一次重复运行失败都能让整个测试失败，请勿设置 `retry`。

在某次重复运行中调用 [`skip()`](/guide/test-context#skip) 会产生以下效果。

- 仅跳过当前这次运行，其余重复运行照常进行。
- 跳过的运行会计入总运行次数（例如 `Failed  8 of 20 runs`），但不计入失败次数。
- 如果测试的每次运行都被跳过，报告就会将该测试标为已跳过。
- [缩减](/guide/seeded-tests/shrinking)会将导致跳过的输入视为不会引起失败的输入。

### `expect.sometimes` {#expect-sometimes}

以下规则补充了[检查种子是否覆盖某种情况](/guide/seeded-tests/many-seeds#check-that-the-seeds-reach-a-case)中的说明。

- Vitest 只在设置了 `repeats` 的测试中检查标签。未设置 `repeats` 的测试和使用 `--replay-seed` 的运行都不会因标签而失败。
- 只有执行到该调用的运行才参与统计。如果大多数运行在调用之前就返回或被跳过，错误信息中显示的运行次数就会很少。
- 使用同一标签的调用会合并统计，即使它们来自代码中的不同位置。

### 失败种子的报告 {#the-report-of-a-failed-seed}

以下规则补充了[失败种子](/guide/seeded-tests/failed-seeds)中的说明。

- 当测试读取 `context.random`、调用[模拟随机函数](/guide/seeded-tests/fake-random)或设置了 [`now` 范围](/guide/seeded-tests/fake-time#a-start-time-from-the-seed)时，就算使用了自己的种子。只有使用了种子且运行失败的测试才会显示种子详情。即使未设置 `Replay`，也会显示 `repeats` 行。
- 在代码同一位置失败的种子会归为一个区块，显示其中一个种子的错误和重放命令。不同位置的失败会单独显示。
- 在[合并报告](/guide/cli#merge-reports)中，每个测试的重放命令都包含运行其所在文件时使用的标志和种子。

### 失败种子的第二次运行 {#the-second-run-of-a-failed-seed}

Vitest 会用失败种子再运行一次，以确认能否复现失败。请参阅[无法复现的失败](/guide/seeded-tests/debugging#a-failure-that-does-not-repeat)。

- 如果测试设置了 `repeats` 或 `seeds`，Vitest 就会用该种子运行第二次。如果两者均未设置，则仅在[缩减](/guide/seeded-tests/shrinking)之前运行第二次。
- 导致超时的种子不会再次运行。
- 使用 [`retry`](/api/test#retry) 时，重试会代替第二次运行。
- 第二次运行不会改变测试结果。
- 第二次运行与失败的那次运行位于同一进程中。[重放](/guide/cli#replay-seed)命令则会启动一个新进程，只运行这一个测试。如果测试依赖其他测试的状态，重放命令可能得到不同的结果。

### 缩减 {#shrinking}

以下规则补充了[缩减](/guide/seeded-tests/shrinking)中的说明。

在以下情况下，Vitest 不会缩减输入。

- 使用相同的种子无法[复现](/guide/seeded-tests/debugging#a-failure-that-does-not-repeat)失败。
- 测试超时，因为每次缩减都可能耗尽整个超时时间。
- 测试没有设置 `repeats` 或 `seeds`，且只读取了[模拟随机函数](/guide/seeded-tests/fake-random)的返回值。如需缩减这些值，请将种子添加到 [`seeds`](/api/test#seeds) 中。
- 失败已触及 [`bail`](/config/bail) 上限。

缩减本身遵循以下规则。

- 对于在同一位置失败的种子，Vitest 只缩减其中一个。
- 缩减每次改变一个随机数。因此，如果必须同时改变 2 个数字才能让输入更简单，缩减就可能停在该输入上。
- 如果 `Shrunk` 行显示为黄色，说明缩减后的输入未能再次以相同方式触发失败。此时，错误和 `Replay` 行都对应失败种子，与缩减后的输入无关。
- 缩减期间的运行不会上报日志、注解和产物，也不会保存快照。
- 如果某次缩减的计时器或 Promise 在该次运行结束后抛出错误，Vitest 会按发生位置合并显示这些未处理的错误，并给出各自的出现次数。

缩减无法改变以下值。

- `beforeAll` 钩子、文件和工作线程作用域的夹具以及 [`vi.createRandom`](/api/vi#vi-createrandom) 生成的值。这些值来自运行种子。
- 使用自带生成器且仅从 `random` 获取种子的库生成的值。对于 fast-check，请使用 [`random.draw`](/guide/recipes/property-based-seed)。faker 可以[从 `random` 读取数字](/guide/recipes/reproducible-fake-data#a-faker-fixture)。

### 保留示例和种子 {#kept-examples-and-seeds}

以下规则补充了[保留种子和示例](/guide/seeded-tests/kept-seeds)中的说明。

- [`examples`](/api/test#examples) 和 [`seeds`](/api/test#seeds) 中的每个条目都会在其他运行之前增加一次运行，不会改变重复次数。
- 如果示例中的某个键没有被任何调用使用，测试就会失败，例如重命名标签后就可能出现这种情况。

#### 重放记录与代码不匹配 {#a-tape-that-does-not-fit-the-code}

种子和重放记录都依赖测试代码。如果测试读取的随机值数量与记录中的数量不一致，运行摘要就会给出提示。

<<< ./snippets/tape-mismatch.ansi [输出]

此时条目已无法测试原来的输入。请更新或移除它。

### 模拟时间 {#fake-time}

以下规则补充了[模拟时间](/guide/seeded-tests/fake-time)中的说明。

- 每次重试和重复运行都会得到一个新时钟。
- `now` 范围包含 `min` 和 `max`。
- 种子生成的起始时间在所有机器上都相同。本地日期还取决于[时区](/guide/common-errors#time-zone-does-not-change-in-worker-threads)。
- 如果测试开始时计时器已经处于模拟状态，例如之前在 `beforeAll` 钩子中调用过 `vi.useFakeTimers()`，测试就会失败。
- [`vi.useFakeTimers()`](/api/vi#vi-usefaketimers) 不接受 `now` 范围。
- `fakeTimers: false` 会禁用测试从套件或[标签](/guide/test-tags)中继承的该选项。
- [并发](/api/test#test-concurrent)测试无法使用此选项。请参阅[并发测试](#concurrent-tests)。
