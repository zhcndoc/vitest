---
title: 模拟测试 | 种子测试
outline: deep
---

# 模拟测试 {#simulation-tests}

有些错误只在碰巧遇到特定情况时才会出现，例如消息延迟到达、超时恰好在不合适的时刻触发，或 2 个事件以意想不到的顺序发生。普通测试很难主动制造这种巧合，真实网络中也只会偶尔出现，而且难以复现。

模拟测试在运行系统时，由种子决定其中所有随机因素，包括数据、时间以及网络或磁盘故障。每次重复运行都会测试不同的事件序列，每次失败都能通过对应的种子复现。这就是确定性模拟测试。

只有某个部分的决策来自种子，种子才能控制它。本页的规则可以帮助你做到这一点。包含失败和修复过程的完整示例，请参阅[搭建完整的模拟测试环境](/guide/recipes/simulation-setup)。

## 将每个随机部分作为依赖传入 {#pass-each-random-part-as-a-dependency}

被测代码不应自行访问真实的网络、磁盘或时钟。请将这些部分分别作为参数传入。生产代码传入真实的实现，测试传入模拟的实现。

```ts [src/network.ts]
export interface Network {
  // calls `deliver` when the message arrives
  send: (deliver: () => void) => void
}
```

```ts [test/simulated-network.ts]
import type { RandomSource } from 'vitest'
import type { Network } from '../src/network'

export class SimulatedNetwork implements Network {
  constructor(private random: RandomSource) {}

  send(deliver: () => void): void {
    const { lost, delay } = this.random.span('message', () => ({
      lost: this.random.bool(0.1),
      delay: this.random.int(1, 100),
    }))
    if (!lost) {
      setTimeout(deliver, delay)
    }
  }
}
```

这个模拟网络会丢失 10% 的消息，其余消息则在随机延迟后送达。每个决定都来自随机源，因此使用相同的种子运行就会丢失相同的消息。

## 为每个部分分配派生随机源 {#give-each-part-a-fork}

模拟系统中的多个部分都会读取随机值，你在编写测试时还会不断修改它们。请为每个部分分配一个独立的[派生随机源](/api/random#fork)。

```ts
const network = new SimulatedNetwork(random.fork('network'))
const messages = random.fork('messages')
```

这样，在某个部分新增随机调用就不会改变其他部分的值。即使修改了测试生成消息的方式，之前发现的网络故障也不会消失。

## 使用模拟时间 {#use-fake-time}

模拟系统经常需要等待，例如等待延迟、超时或重试。使用测试选项 [`fakeTimers`](/guide/seeded-tests/fake-time) 后，30 秒的超时无需实际等待，计时器在每次运行时也会以相同的顺序触发。下面的测试使用了[搭建完整的模拟测试环境](/guide/recipes/simulation-setup#the-code)中的 `Server` 和 `Client`。

```ts [test/client.test.ts]
import { expect, test } from 'vitest'
import { Client, Server } from '../src/client'
import { SimulatedNetwork } from './simulated-network'

test('the server stores each message 1 time', {
  fakeTimers: { tickMode: 'nextTimerAsync' },
}, async ({ random }) => {
  const server = new Server()
  const client = new Client(new SimulatedNetwork(random.fork('network')), server)

  await client.send('create')

  expect(server.log).toEqual(['create'])
})
```

使用 [`tickMode: 'nextTimerAsync'`](/guide/seeded-tests/fake-time#async-code) 时，测试在等待期间，时钟会自动前进到下一个计时器触发的时间，无需手动推进。

## 在内存中完成 I/O {#keep-io-in-memory}

真实的数据库、文件或套接字存在种子无法控制的延迟和状态。只要一次响应变慢，就可能改变事件的顺序，使失败无法复现。请将它们替换成在内存中保存状态的实现，并在测试或测试作用域的夹具中创建它们，确保每次重复运行都使用新实例。有关文件的处理，请参阅[模拟文件系统](/guide/mocking/file-system)。

## 使用标签设置选项 {#set-the-options-with-a-tag}

模拟测试需要使用相同的一组选项，通常还需要集中修改这些选项，例如在每夜作业中增加重复次数。通过一个[标签](/guide/test-tags)即可为所有模拟测试设置相同选项。

```ts [vitest.config.ts]
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    tags: [
      {
        name: 'simulation',
        repeats: 99,
        shrink: true,
        fakeRandom: true,
        fakeTimers: { tickMode: 'nextTimerAsync' },
      },
    ],
  },
})
```

```ts
test('the server stores each message 1 time', { tags: 'simulation' }, async ({ random }) => {
  // ...
})
```

| 选项 | 效果 |
| ----------------------------------------------- | ---------------------------------------------------------- |
| [`repeats`](/guide/seeded-tests/many-seeds) | 使用 100 个种子运行 100 次 |
| [`shrink`](/guide/seeded-tests/shrinking) | 失败时显示缩减后的输入 |
| [`fakeRandom`](/guide/seeded-tests/fake-random) | 代码中的 `Math.random()` 和 `crypto` 也使用种子 |
| [`fakeTimers`](/guide/seeded-tests/fake-time) | 每次运行都获得一个新的模拟时钟 |

## 检查故障是否发生 {#check-that-the-faults-occur}

一次从未丢失消息的模拟虽然能够通过，却可能没有检查你以为自己检查了的情况。出现这种问题并不难，例如丢失消息的概率过低，或某个条件永远不会成立。请使用 [`expect.sometimes`](/guide/seeded-tests/many-seeds#check-that-the-seeds-reach-a-case) 标记每种故障。

```ts
expect.sometimes(lost, 'a lost message')
```

这样，如果所有重复运行都没有丢失消息，测试就会失败。

模拟失败时，首先需要弄清楚发生了哪些事以及它们的先后顺序。请参阅[模拟中的事件顺序](/guide/seeded-tests/debugging#the-order-of-events-in-a-simulation)。
