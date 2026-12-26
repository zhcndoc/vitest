---
title: 模拟随机函数 | 种子测试
outline: deep
---

# 模拟随机函数 {#fake-random-functions}

[`context.random`](/guide/seeded-tests/random-values) 可以控制测试自身生成的值。但被测代码及其依赖库也经常生成自己的值，例如调用 `Math.random()` 打乱顺序，或调用 `crypto.randomUUID()` 生成 ID。这些调用不受种子控制，因此由它们引发的失败无法通过种子复现。

测试选项 [`fakeRandom`](/api/test#fakerandom) 会在测试运行期间替换这些函数，让其返回值由测试种子决定。

```ts{4} [src/cards.js]
export function shuffleDeck() {
  const deck = Array.from({ length: 52 }, (_, card) => card)
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}
```

```ts [src/cards.test.ts]
import { expect, test } from 'vitest'
import { shuffleDeck } from './cards.js'

test('a shuffled deck has every card', { repeats: 20, fakeRandom: true }, () => {
  expect(new Set(shuffleDeck()).size).toBe(52)
})
```

`shuffleDeck` 无需改动，也无需感知测试的存在。现在，使用相同种子运行时就会以相同方式洗牌，而每次[重复运行](/guide/seeded-tests/many-seeds)又会得到不同的顺序。

## 被替换的函数 {#replaced-functions}

| 环境 | 函数 |
| ----------------------- | ------------------------------------------------------------------------ |
| 所有环境 | `Math.random`、`crypto.getRandomValues`、`crypto.randomUUID` |
| `node:crypto` (Node.js) | `randomBytes`, `randomFill`, `randomFillSync`, `randomInt`, `randomUUID` |

`import { randomUUID } from 'node:crypto'` 等具名导入也会得到模拟函数。

## 在测试之外使用 {#in-code-without-a-test}

测试选项适用于测试本身、它的 `beforeEach`、`afterEach` 和 `aroundEach` 钩子以及它的夹具。在测试外部运行的代码（例如 `beforeAll` 钩子）没有对应的选项可设置。请在那里调用 [`vi.useFakeRandom()`](/api/vi#vi-usefakerandom)，并在代码执行完毕后调用 [`vi.useRealRandom()`](/api/vi#vi-userealrandom)。

```ts
import { afterAll, beforeAll, vi } from 'vitest'
import { shuffleDeck } from './cards.js'

let deck: number[]

beforeAll(() => {
  vi.useFakeRandom()
  // `Math.random()` in `shuffleDeck` returns the same values in a run with the same seed
  deck = shuffleDeck()
  vi.useRealRandom()
})
```

## 在整个项目中使用 {#in-the-whole-project}

一些库在加载时会保存对随机函数的引用。例如，lodash 会保存 `Math.random`，`uuid` 会保存 `node:crypto` 的 `randomUUID`。如果在库加载之后才启动模拟，就无法改变这个引用，因此库仍会调用真实函数。

[`fakeRandom.enableGlobally`](/config/fakerandom#fakerandom-enableglobally) 可以解决这个问题。它会在 Vitest 导入设置文件和测试文件之前替换这些函数，让所有库都获取到模拟函数。

```ts [vitest.config.ts]
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    fakeRandom: {
      enableGlobally: true,
    },
  },
})
```

如需让某个测试使用真实函数，请在该测试上设置 `fakeRandom: false`。

模拟函数无法让所有值都可复现，在[并发测试](/guide/seeded-tests/limits-and-rules#concurrent-tests)中也有专门的规则。请参阅[限制与规则](/guide/seeded-tests/limits-and-rules#fake-random-functions)。
