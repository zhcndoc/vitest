---
title: 查找不稳定的测试 | 配方
description: "使用 `--repeats` 找出仅在部分运行中失败的测试。"
---

# 查找不稳定的测试 {#finding-flaky-tests}

不稳定的测试大多数时候会通过，偶尔会失败。如果想在 CI 之前发现这些测试，可以将每个测试运行多次。

```sh
vitest run --repeats 9
```

每个测试会运行 10 次。你可以像平常一样将运行范围缩小到单个文件或单个测试。

```sh
vitest run src/session.test.ts --repeats 9
```

## 依赖状态的测试 {#a-test-that-depends-on-state}

```ts [src/session.test.ts]
import { expect, test } from 'vitest'
import { login, sessions } from './session.js'

test('a user can log in', () => {
  login('alice')
  expect(sessions.size).toBeGreaterThan(0)
})
```

<<< ./snippets/flaky-session.ansi [输出]

标题会列出失败的是哪几次重复运行。这里从第 4 次开始，每次都失败，说明测试留下了影响下次运行的状态。`login` 添加了一个会话，但没有地方移除它。请在 `beforeEach` 中重置状态，或在夹具中创建该状态。

## 使用随机值的测试 {#a-test-with-random-values}

如果测试使用 [`context.random`](/guide/seeded-tests/random-values) 或[模拟随机函数](/guide/seeded-tests/fake-random)，每次重复运行都会得到不同的值。当某次重复运行失败时，Vitest 会再用对应的种子运行一次。输出可以帮助判断随机值是否导致了失败。

| 输出 | 原因 |
| ---------------------------------------- | --------------------------------------------------------------- |
| 有 `Replay` 行，没有 `Reproduced` 行 | 原因是该种子生成的值。使用重放命令可以复现失败 |
| `Reproduced  no, the replay passed, ...` | 原因是状态、时间或 I/O。相同的值在第二次运行中通过了测试 |

请参阅[无法复现的失败](/guide/seeded-tests/debugging#a-failure-that-does-not-repeat)。

## 注意事项 {#notes}

- `--repeats` 不会更改自行设置了 [`repeats`](/api/test#repeats) 的测试。
- 使用 [`retry`](/config/retry) 时，重复运行如果先失败后通过，将算作通过。要查看所有失败，请在运行时禁用 `retry`，例如 `vitest run --repeats 9 --retry 0`。
