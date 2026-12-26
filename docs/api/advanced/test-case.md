# 测试用例

`TestCase` 类代表单个测试。此类仅在主线程中可用。如果你正在处理运行时任务，请参阅 ["Runner API"](/api/advanced/runner#tasks)。

`TestCase` 实例始终具有值为 `test` 的 `type` 属性。你可以用它来区分不同的任务类型：

```ts
if (task.type === 'test') {
  task // 测试用例
}
```

## project

这引用了测试所属的 [`TestProject`](/api/advanced/test-project)。

## module

这是对定义测试的 [`TestModule`](/api/advanced/test-module) 的直接引用。

## name

这是传递给 `test` 函数的测试名称。

```ts
import { test } from 'vitest'

// [!code word:'the validation works correctly']
test('the validation works correctly', () => {
  // ...
})
```

## fullName

测试名称，包括所有父级套件，用 `>` 符号分隔。此测试的全名为 "the validation logic > the validation works correctly"：

```ts
import { describe, test } from 'vitest'

// [!code word:'the validation works correctly']
// [!code word:'the validation logic']
describe('the validation logic', () => {
  test('the validation works correctly', () => {
    // ...
  })
})
```

## id

这是测试的唯一标识符。此 ID 是确定的，并且在多次运行中对于同一个测试将是相同的。该 ID 基于 [project](/api/advanced/test-project) 名称、模块 ID 和测试顺序。

ID 看起来像这样：

```
1223128da3_0_0
^^^^^^^^^^ 文件哈希
           ^ 套件索引
             ^ 测试索引
```

::: tip
你可以使用 `vitest/node` 中的 `generateFileHash` 函数生成文件哈希，该函数自 Vitest 3 起可用：

```ts
import { generateFileHash } from 'vitest/node'

const hash = generateFileHash(
  '/file/path.js', // 相对路径
  undefined, // 项目名称，或如果未设置则为 undefined
)
```

:::

::: danger
不要尝试解析 ID。它开头可能有一个减号：`-1223128da3_0_0_0`。
:::

## location

测试在模块中定义的位置。仅当配置中启用了 [`includeTaskLocation`](/config/includetasklocation) 时才会收集位置信息。注意，如果使用了 `--reporter=html`、`--ui` 或 `--browser` 标志，此选项会自动启用。

此测试的位置将等于 `{ line: 3, column: 1 }`：

```ts:line-numbers {3}
import { test } from 'vitest'

test('the validation works correctly', () => {
  // ...
})
```

## parent

父级 [suite](/api/advanced/test-suite)。如果测试直接在 [module](/api/advanced/test-module) 内调用，父级将是模块本身。

## options

```ts
interface TaskOptions {
  readonly each: boolean | undefined
  readonly fails: boolean | undefined
  readonly concurrent: boolean | undefined
  readonly shuffle: boolean | undefined
  readonly retry: number | undefined
  readonly repeats: number | undefined
  readonly tags: string[] | undefined
  readonly timeout: number | undefined
  readonly mode: 'run' | 'only' | 'skip' | 'todo'
}
```

测试收集时的选项。

## tags <Version>4.1.0</Version> {#tags}

隐式或显式分配给测试的 [标签](/guide/test-tags)。

## ok

```ts
function ok(): boolean
```

检查测试是否未导致套件失败。如果测试尚未完成或被跳过，它将返回 `true`。

## meta

```ts
function meta(): TaskMeta
```

测试执行期间附加到测试的自定义 [元数据](/api/advanced/metadata)。可以通过在测试运行期间将属性赋值给 `ctx.task.meta` 对象来附加元数据：

```ts {3,6}
import { test } from 'vitest'

test('the validation works correctly', ({ task }) => {
  // ...

  task.meta.decorated = false
})
```

如果测试尚未运行完毕，元数据将是一个空对象，除非它有静态元数据：

```ts
test('the validation works correctly', { meta: { decorated: true } })
```

自 Vitest 4.1 起，Vitest 继承定义在 [suite](/api/advanced/test-suite) 上的 [`meta`](/api/advanced/test-suite#meta) 属性。

## result

```ts
function result(): TestResult
```

测试结果。如果测试尚未完成或刚被收集，它将等于 `TestResultPending`：

```ts
export interface TestResultPending {
  /**
   * 测试已收集，但尚未运行完毕。
   */
  readonly state: 'pending'
  /**
   * 挂起的测试没有错误。
   */
  readonly errors: undefined
}
```

如果测试被跳过，返回值将是 `TestResultSkipped`：

```ts
interface TestResultSkipped {
  /**
   * 测试被 `skip` 或 `todo` 标志跳过。
   * 你可以在 `options.mode` 选项中看到使用了哪一个。
   */
  readonly state: 'skipped'
  /**
   * 跳过的测试没有错误。
   */
  readonly errors: undefined
  /**
   * 传递给 `ctx.skip(note)` 的自定义备注。
   */
  readonly note: string | undefined
}
```

::: tip
如果测试因为另一个测试有 `only` 标志而被跳过，`options.mode` 将等于 `skip`。
:::

如果测试失败，返回值将是 `TestResultFailed`：

```ts
interface TestResultFailed {
  /**
   * 测试执行失败。
   */
  readonly state: 'failed'
  /**
   * 测试执行期间抛出的错误。
   */
  readonly errors: ReadonlyArray<TestError>
}
```

如果测试通过，返回值将是 `TestResultPassed`：

```ts
interface TestResultPassed {
  /**
   * 测试成功通过。
   */
  readonly state: 'passed'
  /**
   * 测试执行期间抛出的错误。
   */
  readonly errors: ReadonlyArray<TestError> | undefined
}
```

::: warning
注意，处于 `passed` 状态的测试仍然可能附有错误——如果 `retry` 至少被触发过一次，就会发生这种情况。使用 [`attempts()`](#attempts) 可以查看每个错误来自哪次运行。
:::

失败种子[重放](#attempts)时产生的错误只记录在对应的重放尝试中，不计入 `errors`，因此每次失败运行的错误在 `errors` 中只出现一次。

## diagnostic

```ts
function diagnostic(): TestDiagnostic | undefined
```

关于测试的有用信息，如持续时间、内存使用情况等：

```ts
interface TestDiagnostic {
  /**
   * 如果测试持续时间超过 `slowTestThreshold`。
   */
  readonly slow: boolean
  /**
   * 测试使用的内存量（字节）。
   * 仅当测试使用 `logHeapUsage` 标志执行时，此值才可用。
   */
  readonly heap: number | undefined
  /**
   * 执行测试所需的时间（毫秒）。
   */
  readonly duration: number
  /**
   * 测试开始的时间（毫秒）。
   */
  readonly startTime: number
  /**
   * 测试重试的次数。
   */
  readonly retryCount: number
  /**
   * 根据 `repeats` 选项配置，测试重复的次数。
   * 如果测试在重复期间失败且未配置 `retry`，此值可能较低。
   */
  readonly repeatCount: number
  /**
   * 如果测试在第二次重试时通过。
   */
  readonly flaky: boolean
}
```

::: info
如果测试尚未计划运行，`diagnostic()` 将返回 `undefined`。
:::

## attempts <Version>5.1.0</Version> {#attempts}

```ts
function attempts(): ReadonlyArray<TestAttempt>
```

按执行顺序列出测试每次运行的结果。配置 [`retry`](/config/retry) 或 [`repeats`](/api/test#repeats) 后，测试会运行多次，每次运行生成一个条目。`result()` 只报告最终结果，并合并除失败种子重放之外的所有运行错误。每次尝试则单独保留自己的状态、错误和耗时。

```ts
interface TestAttempt {
  /**
   * The state of this attempt. `fails` tests are already inverted,
   * so an expected failure is reported as `passed`.
   */
  readonly state: 'passed' | 'failed' | 'skipped'
  /**
   * Errors thrown during this attempt only.
   */
  readonly errors: ReadonlyArray<TestError> | undefined
  /**
   * How long in milliseconds the attempt took to run.
   */
  readonly duration: number
  /**
   * Time in milliseconds when the attempt started.
   */
  readonly startTime: number
  /**
   * The zero-based retry index within the current repeat.
   */
  readonly retryIndex: number
  /**
   * The zero-based repeat index.
   */
  readonly repeatIndex: number
  /**
   * Whether the attempt is the second run of a failed seed. It is not a
   * retry, although it has a `retryIndex` of 1. Its errors are only in this
   * attempt, not in `result().errors`.
   */
  readonly replay: boolean
  /**
   * The seed of `context.random` as 16 hexadecimal digits, if the attempt
   * used it or the functions of `vi.useFakeRandom()`.
   */
  readonly seed: string | undefined
  /**
   * The zero-based index of the entry in the `examples` option, if the
   * attempt ran an example. The examples run before the other repeats, and an
   * example has no seed.
   */
  readonly example: number | undefined
  /**
   * The result of shrinking: the simplest random input that fails in the same way.
   * The errors of every run of the seed are the errors of that input.
   */
  readonly shrink: TestAttemptShrink | undefined
}
```

例如，设置 `retry: 2` 且在第三次运行时通过的测试会返回：

```ts
[
  { state: 'failed', retryIndex: 0, repeatIndex: 0, errors: [/* ... */] },
  { state: 'failed', retryIndex: 1, repeatIndex: 0, errors: [/* ... */] },
  { state: 'passed', retryIndex: 2, repeatIndex: 0, errors: undefined },
]
```

使用 [`repeats`](/api/test#repeats) 时，每次重复运行都有自己的种子。如果没有配置 `retry`，某次重复运行失败且使用了种子，Vitest 会再运行一次，检查它是否会因相同的错误而失败。此次重放带有 `replay: true` 和 `retryIndex: 1`，但不会计入 `diagnostic().retryCount`。重放产生的错误只记录在对应的尝试中，不计入 [`result().errors`](#result)。

```ts
[
  { state: 'passed', retryIndex: 0, repeatIndex: 0, seed: 'aae92fc53aaa1d2e' },
  { state: 'failed', retryIndex: 0, repeatIndex: 1, seed: '3fa2c9e1b07d5a44' },
  { state: 'failed', retryIndex: 1, repeatIndex: 1, replay: true, seed: '3fa2c9e1b07d5a44' },
  { state: 'passed', retryIndex: 0, repeatIndex: 2, seed: '5fd3dabb6d1efc9f' },
]
```

[缩减](/guide/seeded-tests/shrinking)后，失败种子的最后一次运行带有 `shrink`，该种子的各次运行记录的都是缩减后输入所产生的错误。

```ts
[
  {
    state: 'failed',
    retryIndex: 0,
    repeatIndex: 0,
    seed: '4b22ec81796e2c5c',
    errors: [/* expected [] to deeply equal [ 501 ] */],
  },
  // the second run of the failed seed
  {
    state: 'failed',
    retryIndex: 1,
    repeatIndex: 0,
    replay: true,
    seed: '4b22ec81796e2c5c',
    errors: [/* expected [] to deeply equal [ 501 ] */],
    shrink: {
      tape: 'AQEAAwKr1arVAtHf-sAH',
      shrunk: true,
      timedOut: false,
      originalError: 'AssertionError: expected [ 142, 500, 432 ] to deeply equal [ 142, 891, 914, 546, 714, 500, 432 ]',
      values: 3,
      initialValues: 15,
      runs: 163,
      duration: 412,
      calls: [{ text: 'jobs → [ 501 ]' }],
      callCount: 1,
      reproduced: true,
      example: '{ jobs: [501] }',
    },
  },
]
```

```ts
interface TestAttemptShrink {
  /**
   * `'timeout'` if shrinking did not run, because the test timed out:
   * each shrinking run can take the full timeout.
   */
  skipped?: 'timeout'
  /**
   * The random values of the shrunk input. Replay it with
   * `--replay-seed <seed>:<tape>`, or keep it as `'<seed>:<tape>'` in
   * `seeds`. Only an attempt that shrunk has it.
   */
  tape?: string
  /** Whether shrinking found a simpler input that fails in the same way. */
  shrunk: boolean
  /** Shrinking stopped at the time limit, so a simpler input can exist. */
  timedOut: boolean
  /** The run was cancelled during shrinking, so a simpler input can exist. */
  cancelled?: boolean
  /** The first line of the first error of the failed attempt. */
  originalError?: string
  /** The count of random values of the shrunk input. */
  values: number
  /** The count of random values of the failed attempt. */
  initialValues: number
  /** The count of shrinking runs. */
  runs: number
  /** How long shrinking took, in milliseconds. */
  duration: number
  /**
   * At most 10 random values of the shrunk input in the order of the calls:
   * the value of each outer `span` and `many`, each other call, the call of
   * each fake random function, and each fake timer that the seed changed.
   * Above 10, the values that are not the simplest ones come first.
   */
  calls: {
    /** The call with its arguments and its result. */
    text: string
    /** The place of a call without a label in the code. */
    location?: { file: string; line: number; column: number }
    /** The count of equal calls that follow each other at the same place. */
    count?: number
  }[]
  /** The count of lines of the random values of the shrunk input. */
  callCount: number
  /** Whether the last run of the shrunk input failed in the same way. */
  reproduced: boolean
  /**
   * The values of the outer `span` and `many` calls of the shrunk input as
   * the text of an entry of the `examples` option, if the test read every
   * random value in them and each value has a literal. A long entry has more
   * lines.
   */
  example?: string
}
```

::: info
如果测试尚未运行，`attempts()` 会返回空数组。
:::

## annotations

```ts
function annotations(): ReadonlyArray<TestAnnotation>
```

测试执行期间通过 [`task.annotate`](/guide/test-context#annotate) API 添加的 [测试注解](/guide/test-annotations)。

每条注解都带有添加它的那次[尝试](#attempts)的 `retryIndex` 和 `repeatIndex`。失败测试的输出只显示产生当前所示错误的那些尝试的注解。

## artifacts <Version type="experimental">4.0.11</Version> <Experimental /> {#artifacts}

```ts
function artifacts(): ReadonlyArray<TestArtifact>
```

测试执行期间通过 `recordArtifact` API 记录的 [测试产物](/api/advanced/artifacts)。

## toTestSpecification <Version>4.1.0</Version> {#totestspecification}

```ts
function toTestSpecification(): TestSpecification
```

返回一个新的 [测试规范](/api/advanced/test-specification)，可用于筛选或运行此特定测试用例。

## logs <Version>5.0.0</Version> {#logs}

```ts
function logs(): ReadonlyArray<UserConsoleLog>
```

测试执行期间记录的控制台日志。

```ts
interface UserConsoleLog {
  /**
   * The printed text.
   */
  content: string
  /**
   * The stack trace of the console call. Set only when `printConsoleTrace` is enabled.
   */
  origin?: string
  /**
   * Whether the log comes from browser mode.
   */
  browser?: boolean
  type: 'stdout' | 'stderr'
  /**
   * The id of the task that printed the log.
   */
  taskId?: string
  /**
   * Time in milliseconds when the log was printed.
   */
  time: number
  size: number
  /**
   * The zero-based retry index of the attempt that printed the log.
   */
  retryIndex?: number
  /**
   * The zero-based repeat index of the attempt that printed the log.
   */
  repeatIndex?: number
}
```
