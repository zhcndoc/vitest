---
title: 调试失败种子 | 种子测试
outline: deep
---

# 调试失败种子 {#debugging-a-failed-seed}

种子失败意味着测试在一个并非由你选定的输入下失败了。调试方式和其他失败一样，只是开始时要多做一步，查明当时的输入。本页以一次失败为例，演示如何从报告追查到问题的根源。

```ts [src/queue.test.ts]
import { expect, test } from 'vitest'
import { enqueue } from './queue.js'

test('the queue keeps every job', { repeats: 99 }, ({ random }) => {
  const jobs = random.many('jobs', () => random.int(0, 1000))
  expect(enqueue(jobs)).toEqual(jobs)
})
```

[报告](/guide/seeded-tests/failed-seeds)显示 100 次运行中有 71 次失败，并给出其中一次的错误信息 `expected [ 63 ] to deeply equal [ 575, 63 ]`。

## 1. 重放种子 {#replay-the-seed}

执行报告中 `Replay` 行给出的命令。它只会使用失败的种子运行这一个测试，且只运行一次。

```sh
vitest run src/queue.test.ts -t '^the queue keeps every job$' --seed 0 --replay-seed 46f01f11a800ae42
```

请在失败运行对应的提交上执行命令。只有代码相同，种子才能产生相同的输入。如果测试读取随机值的顺序发生变化，相同种子就会产生不同的输入。

下面的所有步骤都基于这一次运行。如果不使用重放命令，同一条日志会输出 100 次，断点也会在 100 次运行中分别触发。

::: tip
在 [Vitest UI 和 HTML 报告](/guide/ui#seeds)中，点击错误旁边的按钮即可复制重放命令。对于 CI 中的失败，请参阅[在本机复现 CI 中的失败](/guide/recipes/replay-ci-failure)。
:::

## 2. 查看输入 {#look-at-the-input}

输出随机值，以及任何想要查看的状态。

```ts
const jobs = random.many('jobs', () => random.int(0, 1000))
console.log('jobs', jobs) // [!code ++]
expect(enqueue(jobs)).toEqual(jobs)
```

重放会输出这一次运行的日志。

```
stdout | src/queue.test.ts > the queue keeps every job
jobs [ 575, 63 ]
```

输入包含 2 个任务，但队列只返回了第二个。丢失的是较大的那个任务。

## 3. 在调试器中暂停 {#stop-in-a-debugger}

重放命令适用于所有[调试测试](/guide/debugging)的方式。在 VS Code 中，打开 JavaScript 调试终端，设置断点，然后在该终端中运行命令。使用其他工具时，请添加 Node.js 检查器的标志。

```sh
vitest run src/queue.test.ts -t '^the queue keeps every job$' --seed 0 --replay-seed 46f01f11a800ae42 --inspect-brk --no-file-parallelism
```

调试器会在使用失败种子的那次运行中暂停，因此每个变量的值都与失败时相同。

## 4. 缩减输入 {#shrink-the-input}

随机输入中有些部分与失败无关。请在重放命令中加入 `--shrink`，让 Vitest [缩减](/guide/seeded-tests/shrinking)输入，找出能够以相同方式触发失败的更简单的输入。

```sh
vitest run src/queue.test.ts -t '^the queue keeps every job$' --seed 0 --replay-seed 46f01f11a800ae42 --shrink
```

<<< ./snippets/queue-keep.ansi [输出]

能触发失败的最小输入是一个大小为 501 的任务。这让我们可以初步推断，`enqueue` 会丢失所有大小超过 500 的任务。

## 5. 手动更改输入 {#change-the-input-by-hand}

`Keep` 行给出的测试选项会使用该输入运行测试，你也可以编辑它。要验证对失败原因的猜测，请将这个选项添加到测试中，并加入第二个示例。

```ts
test('the queue keeps every job', {
  repeats: 99,
  examples: [{ jobs: [500] }, { jobs: [501] }], // [!code ++]
}, ({ random }) => {
  // ...
})
```

值为 500 的示例通过了测试，报告会指出失败的是哪个示例，例如 `Failed  1 of 102 runs: 2nd example`。队列能保留大小为 500 的任务，却会丢失大小为 501 的任务。由此可以定位到 `enqueue` 中的限制。

```js [src/queue.js]
export function enqueue(jobs) {
  return jobs.filter(size => size <= 500)
}
```

修复后，请将示例留在测试中。它[每次都会运行](/guide/seeded-tests/kept-seeds)，有助于防止错误再次出现。

## 无法复现的失败 {#a-failure-that-does-not-repeat}

有时重放会通过。这说明种子只是失败的原因之一，还有某些种子无法控制的因素在 2 次运行中发生了变化。

Vitest 会帮你检查这一点。设置了 [`repeats`](/api/test#repeats) 或 [`seeds`](/api/test#seeds) 的测试在某个种子下失败时，Vitest 会用该种子再运行一次，并比较两次运行。如果第二次没有以相同方式失败，报告中就会出现 `Reproduced` 行。

::: code-group

```ts [src/rates.test.ts]
import { expect, test } from 'vitest'
import { convert } from './rates.js'

test('a converted price is lower', { repeats: 9 }, ({ random }) => {
  const cents = random.int(100, 10_000)
  const currency = random.pick(['EUR', 'GBP'])
  expect(convert(cents, currency)).toBeLessThan(cents)
})
```

```js [src/rates.js]
let rates

export function convert(cents, currency) {
  // the first call starts to load the rates, and converts with a rate of 1
  const rate = rates?.[currency] ?? 1
  rates ??= { EUR: 0.92, GBP: 0.79 }
  return Math.round(cents * rate)
}
```

:::

<<< ./snippets/not-reproduced.ansi [输出]

`Reproduced` 下方的几行说明了差异以及从何处着手排查。

| 提示行 | 含义 |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `the failed run and the replay read the same random values` | 随机值没有导致失败。请检查先前运行留下的状态、真实时间或 I/O |
| `the failed run and the replay made other random calls on ...` | 2 次运行走了不同的路径。Vitest 会使用该种子运行第三次，并将结果与重放进行比较 |
| `the replay and a second replay made the same 3 random calls` | 只有失败的那次运行不同，例如当时缓存为空 |
| `the replay and a second replay differ at random call 1:` | 每次运行都走了不同的路径。下面 2 行会分别显示每次运行的调用及其在代码中的位置 |

这里 2 次运行读取了相同的随机值，可以排除随机值的影响。`convert` 在第一次调用时才加载汇率，并且只在这一次返回了错误结果。第一次运行留下了状态，第二次运行读取到了这个状态。

以下是常见原因及其解决方法。

- **一次运行给下一次运行留下了状态**，例如模块变量、缓存或数据库中的数据行。请在 `beforeEach` 中重置状态，或在测试作用域的夹具中创建它。
- **随机值并非由种子生成。** 请使用 [`context.random`](/guide/seeded-tests/random-values)，对于调用 `Math.random()` 的代码则使用[模拟随机函数](/guide/seeded-tests/fake-random)。
- **真实时间。** 请使用 [`fakeTimers`](/guide/seeded-tests/fake-time)，并将 `now` 设置为一个范围，或使用固定的 `now`。
- **真实 I/O。** 数据库、文件或套接字返回了不同的数据，或响应顺序发生了变化。请参阅[在内存中完成 I/O](/guide/seeded-tests/simulation-tests#keep-io-in-memory)。

[限制与规则](/guide/seeded-tests/limits-and-rules#the-second-run-of-a-failed-seed)介绍了 Vitest 会在何时进行第二次运行。

## 模拟中的事件顺序 {#the-order-of-events-in-a-simulation}

在[模拟测试](/guide/seeded-tests/simulation-tests)中，输入是一系列事件，首先要弄清楚发生了哪些事以及它们的先后顺序。使用[模拟计时器](/guide/seeded-tests/fake-time)时，`performance.now()` 会返回模拟时钟自启动以来经过的毫秒数。在每行日志前加上这个值。这里以《搭建完整的模拟测试环境》中的[模拟网络](/guide/recipes/simulation-setup#the-simulated-network)为例。

```ts [test/simulated-network.ts]
send(deliver: () => void): void {
  const { lost, delay } = this.random.span('message', () => ({
    lost: this.random.bool(0.1),
    delay: this.random.int(1, 100),
  }))
  expect.sometimes(lost, 'a lost message')
  console.log(`${performance.now()}ms`, lost ? 'lost' : `arrives in ${delay}ms`) // [!code ++]
  if (!lost) {
    setTimeout(deliver, delay)
  }
}
```

此时，重放[搭建完整的模拟测试环境](/guide/recipes/simulation-setup)中缩减后的输入会输出以下日志。

```
0ms arrives in 1ms
1ms arrives in 1ms
2ms arrives in 1ms
3ms arrives in 1ms
4ms arrives in 1ms
5ms lost
204ms arrives in 1ms
205ms arrives in 1ms
```

网络在第 5 毫秒丢失了一条消息。客户端等待 200 毫秒的超时时间，在第 204 毫秒重新发送消息。这些时间都来自模拟时钟，因此每次重放时都相同，可以逐行比较 2 次运行的日志。
