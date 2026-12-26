---
title: repeats | Config
outline: deep
---

# repeats

- **类型：** `number`
- **默认值：** `0`
- **CLI：** `--repeats=<number>`

无论结果如何，将每个测试重复指定次数。使用 [`repeats`](/api/test#repeats) 测试选项的测试优先于此值。

这有助于验证测试在多次运行中是否稳定。只要任意一次重复运行失败，整个测试就会报告为失败。达到 [`bail`](/config/bail) 上限的失败会停止后续的重复运行。如果某次重复运行调用 `skip()`，Vitest 只会跳过该次运行。仅当所有重复运行都被跳过时，整个测试才会被跳过。

每次重复运行都为 [`context.random`](/api/random) 和 [`vi.useFakeRandom`](/api/vi#vi-usefakerandom) 分配独立的种子。请参阅[种子测试](/guide/seeded-tests/)。

由于测试选项优先，`--repeats` 不会改变已单独设置 `repeats` 的测试。如果只想在某个 CI 作业中增加部分测试的重复次数，请在配置中的[标签](/guide/test-tags)上设置 `repeats`，避免直接在测试中设置。

```ts [vitest.config.ts]
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    tags: [
      { name: 'simulation', repeats: process.env.NIGHTLY ? 1999 : 99 },
    ],
  },
})
```
