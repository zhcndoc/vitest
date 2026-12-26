---
title: bail | 配置
outline: deep
---

# bail

- **Type:** `number`
- **Default:** `0`
- **CLI:** `--bail=<value>`

当指定数量的测试失败时停止测试执行。

默认情况下，即使某些测试用例失败，Vitest 也会运行所有测试用例。这在 CI 构建中可能不是想要的，因为你只关心 100% 成功的构建，并且希望在测试失败时尽早停止测试执行。`bail` 选项可用于通过在发生失败时阻止运行更多测试来加快 CI 运行速度。

达到上限的那次失败还会停止该测试后续的[重复运行](/api/test#repeats)和[缩减](/guide/seeded-tests/shrinking)。
