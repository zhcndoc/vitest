---
title: 在本机复现 CI 中的失败 | 配方
description: "使用重放命令在本机重新运行 CI 中失败的种子测试。"
---

# 在本机复现 CI 中的失败 {#a-ci-failure-on-a-local-machine}

使用随机值的测试可能在 CI 中失败，在本机却通过，因为每次运行都会得到一个新的[种子](/config/seed)。CI 日志中会给出复现失败的命令。

## 1. 查找重放命令 {#find-the-replay-command}

如果使用了种子的测试失败，Vitest 会在每个失败测试的错误信息后输出相应的命令。

<<< ../seeded-tests/snippets/queue-failed-rows.ansi [输出]

使用 [GitHub Actions 报告器](/guide/reporters#github-actions-reporter)时，作业摘要也会在“Failed Seeds”部分列出这些命令。

## 2. 在同一提交上运行命令 {#run-it-on-the-same-commit}

```sh
git checkout <commit of the CI run>
npx vitest run src/queue.test.ts -t '^the queue keeps every job$' --seed 0 --replay-seed 46f01f11a800ae42
```

测试会使用失败种子运行一次，失败方式与 CI 中相同。你可以按需重复运行这条命令。[调试失败种子](/guide/seeded-tests/debugging)介绍了如何输出输入值以及如何在调试器中暂停执行。

## 3. 缩减输入 {#shrink-the-input}

添加 `--shrink` 来[缩减](/guide/seeded-tests/shrinking)输入，找到能以相同方式触发失败的更简单的输入。

```sh
npx vitest run src/queue.test.ts -t '^the queue keeps every job$' --seed 0 --replay-seed 46f01f11a800ae42 --shrink
```

<<< ../seeded-tests/snippets/queue-keep.ansi [输出]

## 如果命令执行成功 {#if-the-command-passes}

此时，除了种子外，还有其他因素影响失败。

- 此命令只运行一个测试。如果失败依赖同一文件中其他测试留下的状态，请使用本次运行的种子运行整个文件，例如 `vitest run src/queue.test.ts --seed 0`。
- 测试读取了真实时间，或使用了真实服务。请参阅[无法复现的失败](/guide/seeded-tests/debugging#a-failure-that-does-not-repeat)。

## 在运行前就能确定的种子 {#a-seed-that-you-know-before-the-run}

在 CI 中将提交哈希设为种子。这样，重跑作业就会使用相同的值，所有[分片](/guide/cli#shard)也都会使用同一个种子。

```yaml
- run: npx vitest run --seed=${{ github.sha }}
```

```sh
# the same run on your machine
npx vitest run --seed $(git rev-parse HEAD)
```
