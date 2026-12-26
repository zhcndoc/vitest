---
title: shrink | 配置
outline: deep
---

# shrink <CRoot /> <Version>5.2.0</Version> {#shrink}

- **类型：** `boolean | number`
- **默认值：** `false`
- **CLI:** `--shrink [time]`, `--no-shrink`

如果测试使用 [`context.random`](/api/random) 或 [`vi.useFakeRandom`](/api/vi#vi-usefakerandom) 产生的值时失败，Vitest 可以缩减输入。它会用更少、更简单的随机值再次运行测试，并显示能以相同方式触发失败的更简单的输入。请参阅[缩减](/guide/seeded-tests/shrinking)。

默认不启用缩减。缩减会反复运行失败的测试及其钩子和夹具。设为 `true` 可启用缩减，每个失败测试的时间上限为 10 秒。设为数字时，表示以毫秒为单位的时间上限。

```ts [vitest.config.ts]
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    shrink: true,
  },
})
```

可以通过标签为一组测试启用缩减，例如模拟测试。

```ts [vitest.config.ts]
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    tags: [{ name: 'simulation', shrink: true }],
  },
})
```

[测试选项](/api/test#shrink)可为单个测试或 `describe` 启用或禁用缩减。如果配置中启用了缩减，你可以覆盖此设置。

```ts
test('saves the order', { shrink: false }, async ({ random }) => {
  // ...
})
```

如果只想缩减某一次失败的输入，请将 `--shrink` 添加到它的重放命令中。

```sh
vitest run src/queue.test.ts -t '^the queue keeps every job$' --seed 0 --replay-seed 4b22ec81796e2c5c --shrink
```

按照以下顺序，首个适用的选项决定 Vitest 是否缩减以及采用的时间上限。

1. 测试选项中的 `false` 会禁用此测试的缩减。
2. CLI 中的 `--no-shrink` 或 `--shrink <time>`。未指定时间的 `--shrink` 会启用缩减，此时测试选项中的数字仍会设置时间上限。
3. 来自测试、其所在 `describe` 或标签的测试选项，其值可以是 `true` 或数字。`true` 沿用配置的时间上限，未配置时为 10 秒。
4. `shrink` 配置项。

## Vitest 何时缩减输入 {#when-vitest-shrinks}

启用缩减后，如果失败的测试读取了由种子生成的值，并且再次运行时以相同方式失败且没有超时，Vitest 就会缩减它的输入。

以下值来自测试的种子。

- [`context.random`](/api/random) 的值，
- [`now` 范围](/api/test#faketimers)中的起始时间，
- [`vi.useFakeRandom`](/api/vi#vi-usefakerandom) 和 [`fakeRandom`](/config/fakerandom) 产生的模拟值，仅适用于设置了 [`repeats`](/api/test#repeats) 或 [`seeds`](/api/test#seeds) 的测试。

未设置 `repeats` 或 `seeds` 时，如果失败的测试仅读取了模拟值，该测试只运行一次，输出中只显示重放命令。若要缩减这些模拟值，请将其种子添加到 `seeds` 中。

缩减之前，Vitest 会再运行一次失败种子，检查能否[复现](/guide/seeded-tests/debugging#a-failure-that-does-not-repeat)失败。对于设置了 `repeats` 或 `seeds` 的测试，即使禁用缩减也会执行这一步，超时的情况除外。使用 [`--replay-seed`](/guide/cli#replay-seed) 时，缩减会在首次运行后开始。使用 [`retry`](/api/test#retry) 时，由重试完成这项检查。Vitest 不会缩减超时的测试，因为每次缩减都可能耗尽整个超时时间。如果多个种子在同一处失败，Vitest 只会缩减其中一个。
