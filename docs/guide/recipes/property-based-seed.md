---
title: 使用 fast-check 进行基于属性的测试 | 配方
description: "通过 `random.draw` 使用 fast-check 生成器，让 Vitest 的种子能够复现失败，并在缩减时使用 fast-check 的缩减器。"
---

# 使用 fast-check 进行基于属性的测试

[fast-check](https://fast-check.dev/) 为许多数据类型提供了生成器，每个生成器都有自己的缩减器。使用 [`random.draw`](/api/random#draw) 时，测试从这些生成器中获取值，运行过程由 Vitest 控制。

- 本次运行的[种子](/config/seed)决定生成的值。
- [`repeats`](/guide/seeded-tests/many-seeds) 设置输入的数量。
- 失败时会输出一条[重放命令](/guide/seeded-tests/failed-seeds#replay-a-seed)。
- [缩减](/guide/seeded-tests/shrinking)使用 fast-check 的缩减器，`Keep` 行以[示例](/guide/seeded-tests/kept-seeds#examples)的形式显示缩减后的值。

如果想改用 `context.random` 和普通函数编写生成器，请参阅[不依赖第三方库的基于属性的测试](/guide/recipes/random-generators)。

## 适配器 {#the-adapter}

适配器告诉 `random.draw` 如何生成和缩减 fast-check 的值。请在安装 `fast-check` 的同时安装 `pure-rand`，因为适配器要使用 `pure-rand` 的生成器，而 fast-check 并未导出该生成器。

```sh
npm install -D fast-check pure-rand
```

然后在[设置文件](/config/setupfiles)中注册适配器。

::: code-group

```ts [test/fast-check.ts]
import fc from 'fast-check'
import { xoroshiro128plus } from 'pure-rand/generator/xoroshiro128plus'
import { vi } from 'vitest'

vi.addRandomAdapter({
  label: 'fast-check',
  test: (value): value is fc.Arbitrary<unknown> => value instanceof fc.Arbitrary,
  generate: (arbitrary, random) => {
    // fast-check prefers small values more in its first runs, so the run comes from the seed too
    const run = random.int(0, 99)
    const generated = arbitrary.generate(
      new fc.Random(xoroshiro128plus(random.uint32())),
      2 + Math.floor(Math.log10(run + 1)),
    )
    return { value: generated.value, context: generated }
  },
  shrink: (arbitrary, _value, generated) =>
    arbitrary
      .shrink(generated.value_, generated.context)
      .map(value => ({ value: value.value, context: value })),
})

declare module 'vitest' {
  interface RandomDrawable<T> {
    fastCheck: fc.Arbitrary<T>
  }
}
```

```ts [vitest.config.ts]
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    setupFiles: ['./test/fast-check.ts'],
  },
})
```

:::

适配器调用 `random` 的 2 个方法，`random.int(0, 99)` 用于选择运行序号，`random.uint32()` 用于给 fast-check 生成器提供种子。由于适配器提供了 `shrink`，缩减不会改变这两个方法的返回值。fast-check 使用自己的生成器生成值，因此测试在 `draw` 返回后才读取的值（例如 `fc.infiniteStream` 中的元素）也来自测试的种子。

## 编写测试 {#the-test}

::: code-group

```ts [src/refund.test.ts]
import fc from 'fast-check'
import { expect, test } from 'vitest'
import { refund } from './refund.js'

test('every refund is paid', { repeats: 99, shrink: true }, ({ random }) => {
  const amounts = random.draw('amounts', fc.array(fc.integer({ min: -100, max: 100 })))
  expect(refund(amounts)).toEqual(amounts)
})
```

```js [src/refund.js]
// a refund above 3 needs a manager, so the automatic refunds skip it
export function refund(amounts) {
  return amounts.filter(amount => amount >= -3)
}
```

:::

- 测试运行 100 次，每次使用不同的金额。每次都是完整的测试运行，因此每个输入都会执行一遍钩子和夹具。
- 测试体与普通测试相同，可以使用夹具、测试上下文以及 `random` 提供的其他值。
- fast-check 的缩减器会找出导致失败的最小金额，`Keep` 行会显示这些值，例如 `examples: [{ amounts: [-4] }]`。将这一行复制到测试选项中，即可[把失败用例保留为回归测试](/guide/recipes/failure-regression-test)。

如果 `refund` 会原地更改数组，请传入副本，例如 `expect(refund([...amounts])).toEqual(amounts)`。Vitest 和 `fc.assert` 都可能在缩减过程中复用 `amounts`。

## 使用 `fc.assert` 的测试 {#a-test-with-fc-assert}

调用 `fc.assert` 的测试会沿用 fast-check 自己的循环和缩减器。给它传入来自 [`context.random`](/guide/seeded-tests/random-values) 的种子，就能用 Vitest 的运行种子复现失败。

::: code-group

```ts [src/refund.test.ts]
import fc from 'fast-check'
import { expect, test } from 'vitest'
import { refund } from './refund.js'

test('every refund is paid', ({ random }) => {
  fc.assert(
    fc.property(fc.array(fc.integer({ min: -100, max: 100 })), (amounts) => {
      expect(refund(amounts)).toEqual(amounts)
    }),
    { seed: random.fork('fast-check').uint32() | 0 },
  )
})
```

```js [src/refund.js]
// a refund above 3 needs a manager, so the automatic refunds skip it
export function refund(amounts) {
  return amounts.filter(amount => amount >= -3)
}
```

:::

`| 0` 用于生成 fast-check 所需的 32 位有符号整数。

当属性不成立时，fast-check 会在错误中输出反例，Vitest 则在其下方添加 `Replay` 行。重放命令会将相同的种子传给 fast-check，因此会找到相同的反例。

- fast-check 在一次测试运行中会验证属性 100 次。不要再给这个测试添加 [`repeats`](/api/test#repeats)，因为两个循环的次数会相乘。请改为设置 fast-check 的 `numRuns`。
- 100 个输入共用一次钩子和夹具的执行。
- Vitest 无法缩减这些值。fast-check 会自行缩减并输出反例。
