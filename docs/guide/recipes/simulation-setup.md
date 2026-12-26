---
title: 搭建完整的模拟测试环境 | 配方
description: "从配置到修复，演示如何在有故障的网络中测试客户端与服务器。"
---

# 搭建完整的模拟测试环境 {#a-full-simulation-setup}

本配方测试一个通过可能丢失消息的网络向服务器发送消息的客户端。测试种子控制网络和时间，因此测试能在不到一秒内运行 100 种不同的故障序列，每次失败都可以复现。背后的原理请参阅[模拟测试](/guide/seeded-tests/simulation-tests)。

## 配置 {#the-config}

通过一个[标签](/guide/test-tags)设置所有模拟测试的选项。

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

## 代码 {#the-code}

客户端通过参数接收网络。如果 200 毫秒内没有收到响应，就会重新发送消息。

```ts [src/network.ts]
export interface Network {
  // calls `deliver` when the message arrives
  send: (deliver: () => void) => void
}
```

```ts [src/client.ts]
import type { Network } from './network'

export class Server {
  log: string[] = []

  receive(id: number, text: string): void {
    this.log.push(text)
  }
}

export class Client {
  private nextId = 0

  constructor(private network: Network, private server: Server) {}

  async send(text: string): Promise<void> {
    const id = this.nextId++
    for (let attempt = 0; attempt < 5; attempt++) {
      const answered = await new Promise<boolean>((resolve) => {
        this.network.send(() => {
          this.server.receive(id, text)
          this.network.send(() => resolve(true))
        })
        setTimeout(() => resolve(false), 200)
      })
      if (answered) {
        return
      }
    }
    throw new Error(`no answer for "${text}"`)
  }
}
```

## 模拟网络 {#the-simulated-network}

```ts [test/simulated-network.ts]
import type { RandomSource } from 'vitest'
import type { Network } from '../src/network'
import { expect } from 'vitest'

export class SimulatedNetwork implements Network {
  constructor(private random: RandomSource) {}

  send(deliver: () => void): void {
    const { lost, delay } = this.random.span('message', () => ({
      lost: this.random.bool(0.1),
      delay: this.random.int(1, 100),
    }))
    expect.sometimes(lost, 'a lost message')
    if (!lost) {
      setTimeout(deliver, delay)
    }
  }
}
```

## 编写测试 {#the-test}

```ts [test/client.test.ts]
import { expect, test } from 'vitest'
import { Client, Server } from '../src/client'
import { SimulatedNetwork } from './simulated-network'

test('the server stores each message 1 time', { tags: 'simulation' }, async ({ random }) => {
  const server = new Server()
  const client = new Client(new SimulatedNetwork(random.fork('network')), server)
  const messages = ['create', 'update', 'delete']

  for (const message of messages) {
    await client.send(message)
  }

  expect(server.log).toEqual(messages)
})
```

当客户端等待响应时，标签的 [`tickMode`](/guide/seeded-tests/fake-time#async-code) 设置会将模拟时钟推进到下一个计时器触发的时间。

## 失败原因 {#the-failure}

<<< ./snippets/simulation-failed.ansi [输出]

在 100 次运行中，有 23 次服务器将同一条消息存储了多次。缩减简化了其中一次的输入，报告的 `Keep` 行会以示例的形式显示结果。

```ts
examples: [{
  network: {
    $message: [
      { lost: false, delay: 1 },
      { lost: false, delay: 1 },
      { lost: false, delay: 1 },
      { lost: false, delay: 1 },
      { lost: false, delay: 1 },
      { lost: true, delay: 1 },
      { lost: false, delay: 1 },
      { lost: false, delay: 1 },
    ],
  },
}]
```

客户端的每条消息对应 2 个条目，即消息本身和它的响应。第六个条目是 `delete` 的响应，也是网络唯一丢失的条目。客户端没有收到响应，就再次发送 `delete`，于是服务器将其存储了 2 次。

要查看这些事件发生的顺序和时间，请参阅[模拟中的事件顺序](/guide/seeded-tests/debugging#the-order-of-events-in-a-simulation)。

## 修复方法 {#the-fix}

服务器必须忽略已存储的消息。

```ts [src/client.ts]
export class Server {
  log: string[] = []
  private seen = new Set<number>() // [!code ++]

  receive(id: number, text: string): void {
    if (this.seen.has(id)) { // [!code ++]
      return // [!code ++]
    } // [!code ++]
    this.seen.add(id) // [!code ++]
    this.log.push(text)
  }
}
```

## 保留示例 {#keep-the-example}

将 `Keep` 行复制到测试选项中。

```ts [test/client.test.ts]
test('the server stores each message 1 time', {
  tags: 'simulation',
  examples: [{ // [!code ++]
    network: { // [!code ++]
      $message: [/* the 8 entries of the `Keep` row */], // [!code ++]
    }, // [!code ++]
  }], // [!code ++]
}, async ({ random }) => {
  // ...
})
```

之后每次运行时，都会先测试响应丢失的情况，然后使用新种子运行 100 次。修复后，全部 101 次运行都会通过。
