---
outline: deep
---

# 测试

- **别名:** `it`

```ts
function test(
  name: string | Function,
  body?: () => unknown,
  timeout?: number
): void
function test(
  name: string | Function,
  options: TestOptions,
  body?: () => unknown,
): void
```

`test` 或 `it` 定义了一组相关的期望。它接收测试名称和一个包含要测试的期望的函数。

可选地，你可以提供一个超时时间（毫秒）来指定等待多久后终止，或者提供一组 [其他选项](#test-options)。默认超时时间为 5 秒，可以通过 [`testTimeout`](/config/testtimeout) 全局配置。

```ts
import { expect, test } from 'vitest'

test('should work as expected', () => {
  expect(Math.sqrt(4)).toBe(2)
})
```

::: warning
如果第一个参数是一个函数，其 `name` 属性将被用作测试名称。该函数本身不会被调用。

如果未提供测试主体，则测试被标记为 `todo`。
:::

当测试函数返回一个 promise 时，运行器将等待其 resolved 以收集异步期望。如果 promise 被 rejected，测试将失败。

::: tip
在 Jest 中，`TestFunction` 也可以是 `(done: DoneCallback) => void` 类型。使用这种形式时，直到调用 `done` 测试才会结束。你可以使用 `async` 函数实现相同效果，详见[迁移指南中的 Done Callback 部分](/guide/migration/jest#done-callback)。
:::

## 测试选项

你可以通过在函数上链式调用属性来定义布尔选项：

```ts
import { test } from 'vitest'

test.skip('skipped test', () => {
  // 一些目前会失败的逻辑
})

test.concurrent.skip('skipped concurrent test', () => {
  // 一些目前会失败的逻辑
})
```

但你也可以提供一个对象作为第二个参数：

```ts
import { test } from 'vitest'

test('skipped test', { skip: true }, () => {
  // 一些目前会失败的逻辑
})

test('skipped concurrent test', { skip: true, concurrent: true }, () => {
  // 一些目前会失败的逻辑
})
```

它们的工作方式完全相同。使用哪一种纯粹是风格选择。

设为 `undefined` 的选项会被忽略。它们不会覆盖通过选项链、父级套件或[标签](/guide/test-tags)继承的值。

### timeout

- **类型:** `number`
- **默认值:** `5_000`（由 [`testTimeout`](/config/testtimeout) 配置）

测试超时时间（毫秒）。

::: warning
注意，如果你将超时时间作为最后一个参数提供，则不能再使用选项对象：

```ts
import { test } from 'vitest'

// ✅ 这样可以
test.skip('heavy test', () => {
  // ...
}, 10_000)

// ❌ 这样不行
test('heavy test', { skip: true }, () => {
  // ...
}, 10_000)
```

但是，你可以在对象内部提供超时时间：

```ts
import { test } from 'vitest'

// ✅ 这样可以
test('heavy test', { skip: true, timeout: 10_000 }, () => {
  // ...
})
```

:::

### retry

- **默认值:** `0`（由 [`retry`](/config/retry) 配置）
- **类型:**

```ts
type Retry = number | {
  /**
   * 如果测试失败，重试的次数。
   * @default 0
   */
  count?: number
  /**
   * 重试尝试之间的延迟（毫秒）。
   * @default 0
   */
  delay?: number
  /**
   * 根据错误确定是否应重试测试的条件。
   * - 如果是 RegExp，则针对错误消息进行测试
   * - 如果是函数，使用 TestError 对象调用；返回 true 以重试
   *
   * 注意：函数只能在测试文件中使用，不能在 vitest.config.ts 中使用，
   * 因为配置在传递给工作线程时会被序列化。
   *
   * @default undefined（对所有错误重试）
   */
  condition?: RegExp | ((error: TestError) => boolean)
}
```

测试的重试配置。如果是数字，指定重试次数。如果是对象，允许细粒度的重试控制。

注意，对象配置仅在 Vitest 4.1 及以上版本可用。

### repeats

- **类型:** `number`
- **默认值:** `0`

测试将再次运行的次数。如果设置为 `0`（默认值），测试将只运行一次。

这对于调试不稳定的测试很有用。

每次重复运行都会得到一个独立的种子，供 [`context.random`](/api/random) 和 [`vi.useFakeRandom`](/api/vi#vi-usefakerandom) 使用，因此使用它们的测试每次都会以不同的值运行。如果依赖随机性的某次重复运行失败，Vitest 会输出种子以及使用该种子运行测试的命令。请参阅[种子测试](/guide/seeded-tests/)。

如果某次重复运行调用了 `skip()`，Vitest 只会跳过这一次，后续重复运行照常进行。只有全部重复运行都被跳过时，整个测试才会被跳过。

```ts
import { expect, test } from 'vitest'

test('toSorted puts numbers in order', { repeats: 99 }, ({ random }) => {
  const numbers = random.many('numbers', () => random.int(-1000, 1000))
  const sorted = numbers.toSorted((a, b) => a - b)
  for (let i = 1; i < sorted.length; i++) {
    expect(sorted[i - 1]).toBeLessThanOrEqual(sorted[i])
  }
})
```

### seeds <Version>5.2.0</Version> {#seeds}

- **类型:** `string[]`
- **默认值:** `[]`

在[重复运行](#repeats)之前运行的种子。每个种子由 Vitest 输出的 16 位十六进制数字组成，每个种子都会增加一次运行。同一个种子在列表中只能出现一次。形式为 `<seed>:<tape>` 的条目会运行[缩减](/guide/seeded-tests/shrinking)为该种子找到的简化输入。请参阅[保留失败的种子](/guide/seeded-tests/kept-seeds#seeds)。

```ts
import { test } from 'vitest'

test('one leader per term', { repeats: 199, seeds: ['3fa2c9e1b07d5a44'] }, async ({ random }) => {
  // ...
})
```

测试一共运行 201 次，先用种子 `3fa2c9e1b07d5a44` 运行一次，再按 `repeats` 的设置运行 200 次。设置了 `seeds` 但没有设置 `repeats` 的测试会先运行指定的种子，再用随机种子运行一次。[标签](/guide/test-tags)或配置中的 `repeats` 同样适用于设置了 `seeds` 的测试，但不能通过标签设置 `seeds`。

### examples <Version>5.2.0</Version> {#examples}

- **类型：** `Record<string, unknown>[]`
- **默认值:** `[]`

为测试指定的输入。每个示例按标签设置 [`random.span`](/api/random#span)、[`random.many`](/api/random#many) 和 [`random.draw`](/api/random#draw) 的返回值，不会执行它们接收的函数。每个示例都会在 [`seeds`](#seeds) 和[重复运行](#repeats)之前增加一次运行。

::: code-group

```ts [src/chat.test.ts]
import type { RandomSource } from 'vitest'
import { expect, test } from 'vitest'
import { Chat } from './chat.js'

function createUser(random: RandomSource) {
  return random.span('user', () => ({
    name: random.pick(['Alice', 'Bob', 'Carol']),
    online: random.bool(),
  }))
}

test('a message reaches an offline user', {
  repeats: 99,
  examples: [
    {
      $user: [
        { name: 'Alice', online: true },
        { name: 'Bob', online: false },
      ],
      network: { delay: 51 },
    },
  ],
}, async ({ random }) => {
  const sender = createUser(random)
  const receiver = createUser(random)
  const network = random.fork('network')
  const chat = new Chat({ delay: network.span('delay', () => network.int(0, 100)) })
  await chat.send(sender, receiver, 'hello')
  expect(await chat.inbox(receiver)).toEqual(['hello'])
})
```

```js [src/chat.js]
export class Chat {
  #inboxes = new Map()

  constructor({ delay }) {
    this.delay = delay
  }

  // keeps the message also if the receiver is offline
  async send(sender, receiver, text) {
    await new Promise(resolve => setTimeout(resolve, this.delay))
    const inbox = this.#inboxes.get(receiver.name) ?? []
    this.#inboxes.set(receiver.name, [...inbox, text])
  }

  async inbox(receiver) {
    return this.#inboxes.get(receiver.name) ?? []
  }
}
```

:::

键的使用规则

- 位于其他 `span` 或 `many` 内部的调用无法从示例中获取值。
- 派生随机源的值放在以该随机源的标签为键的对象中，如上面的 `network`。
- 多次使用同一标签时，请用 `$label` 作为键，每次调用对应一个值，如上面的 `$user`。
- 如果某个键没有被任何调用使用，测试就会失败。例如，重命名标签后就可能出现这种情况。

其他随机值均来自固定不变的种子，因此每次运行同一示例时，测试的输入都相同。

示例可以包含任意值，包括类实例或函数。Vitest 不会复制这些值，因此示例每次[重试](#retry)都会得到相同的对象。请勿在测试中修改这些对象。请参阅[保留示例](/guide/seeded-tests/kept-seeds#examples)。

::: warning
如果测试依赖这些函数的副作用，使用示例时的运行结果会与使用种子时不同，因为示例不会执行回调。
:::

### shrink <Version>5.2.0</Version> {#shrink}

- **类型：** `boolean | number`
- **默认值：** [`shrink`](/config/shrink) 配置项的值，默认为 `false`

如果测试使用某个种子运行时失败，Vitest 可以缩减输入。它会用更简单的随机值重新运行测试，并显示能以相同方式触发失败的更简单的输入。默认不启用缩减。设置 `true` 可为该测试启用缩减。请参阅[缩减](/guide/seeded-tests/shrinking)。

```ts
import { test } from 'vitest'

test('one leader per term', { repeats: 200, shrink: true }, async ({ random }) => {
  // ...
})
```

设为 `true` 时沿用配置中的时间限制，未配置时为 10 秒。设为数字时，表示该测试的缩减时间上限，单位为毫秒。[`--shrink <time>`](/config/shrink) 和 `--no-shrink` 标志的优先级高于 `true` 和数字。

```ts
test('saves the order', { shrink: false }, async ({ random }) => {
  // ...
})
```

### fakeTimers <Version>5.2.0</Version> {#faketimers}

- **类型：** `boolean | FakeTimersConfig`

使用[模拟计时器](/guide/mocking/timers)运行测试。Vitest 会在测试的 `aroundEach`、`beforeEach` 和 `afterEach` 钩子以及夹具运行之前调用 [`vi.useFakeTimers()`](/api/vi#vi-usefaketimers)，在它们运行完毕后调用 [`vi.useRealTimers()`](/api/vi#vi-userealtimers)。每次重试和[重复运行](#repeats)都会获得一个新时钟，测试的计时器不会保留到下一个测试。

```ts
import { expect, test, vi } from 'vitest'
import { debounce } from './debounce.js'

test('a debounced search runs once', { fakeTimers: true }, () => {
  const search = vi.fn()
  const debounced = debounce(search, 300)
  debounced()
  debounced()
  vi.advanceTimersByTime(300)
  expect(search).toHaveBeenCalledTimes(1)
})
```

传入对象可设置该测试的 [`fakeTimers`](/config/faketimers) 选项。这些选项会与配置中的选项合并。

```ts
test('shows the date of the order', {
  fakeTimers: { toFake: ['Date'], now: new Date('2024-02-29') },
}, () => {
  // ...
})
```

在测试选项中，`now` 还可以是一个范围。这时，时钟的起始时间由测试的[种子](/config/seed)决定。每次重复运行都会测试不同的日期，失败后的[重放命令](/guide/seeded-tests/failed-seeds#replay-a-seed)则从相同的日期开始。范围包含 `min` 和 `max`。

```ts
test('a subscription renews in the next month', {
  repeats: 100,
  fakeTimers: {
    now: { min: new Date('2024-01-01'), max: new Date('2027-12-31') },
  },
}, () => {
  // ...
})
```

每月的第一天和最后一天、午夜以及一天中的最后一毫秒比其他时间更容易被选中，因为它们是[边界情况](/api/random#int)。所有机器上生成的时间点都相同，但本地日期还取决于[时区](/guide/common-errors#time-zone-does-not-change-in-worker-threads)。

使用 `tickMode: 'nextTimerAsync'` 时，如果测试正在等待 Promise，时钟就会自动前进到下一个计时器触发的时间，如同调用 [`vi.setTimerTickMode('nextTimerAsync')`](/api/vi#vi-settimertickmode) 一样。默认值为 `'manual'`。

```ts
test('a timeout of 1 second moves the clock by 1 second', {
  fakeTimers: { tickMode: 'nextTimerAsync' },
}, async () => {
  const start = Date.now()
  await new Promise(resolve => setTimeout(resolve, 1000))
  expect(Date.now() - start).toBe(1000)
})
```

- `beforeAll` 和 `afterAll` 钩子使用真实计时器运行。测试用到的文件和工作线程作用域的夹具也会使用真实计时器启动。
- 如果测试启动时计时器已经被模拟，或文件或工作线程作用域的夹具在模拟时钟启动之前抛出错误，测试就会失败。此时，测试本身、钩子、重试和重复运行都不会执行。
- [并发](#concurrent)测试不能使用此选项，因为并发测试会共享计时器。

`false` 可关闭从套件或[标签](/guide/test-tags)继承的该选项。

### fakeRandom <Version>5.2.0</Version> {#fakerandom}

- **类型:** `boolean`

设为 `true` 时，测试会使用 [`vi.useFakeRandom()`](/api/vi#vi-usefakerandom) 提供的模拟函数，因此 `Math.random` 和 `crypto` 的随机函数会返回由测试[种子](/config/seed)生成的值。测试的 `aroundEach`、`beforeEach` 和 `afterEach` 钩子以及夹具也会使用这些模拟函数。等它们运行完毕后，Vitest 会恢复测试开始时使用的函数。

::: code-group

```ts [src/cards.test.ts]
import { expect, test } from 'vitest'
import { shuffleDeck } from './cards.js'

test('a shuffled deck has every card', { repeats: 20, fakeRandom: true }, () => {
  expect(new Set(shuffleDeck()).size).toBe(52)
})
```

```js [src/cards.js]
export function shuffleDeck() {
  const deck = Array.from({ length: 52 }, (_, card) => card)
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}
```

:::

设为 `false` 时，测试会使用真实函数。在启用了 [`fakeRandom.enableGlobally`](/config/fakerandom#fakerandom-enableglobally) 的项目中，可以用它单独指定某个测试使用真实函数。

在 Node.js 24 及更高版本中，[并发](#concurrent)测试的此选项不会改变同时运行的其他测试使用的函数。在 Node.js 22 和浏览器模式下，并发测试不能设为 `true`。请参阅[并发测试](/guide/test-context#concurrent-tests)。

如果库在加载时保存了对某个随机函数的引用，它仍会调用原来的函数。若要在加载模块之前替换这些函数，请设置 `fakeRandom.enableGlobally`。

### tags <Version>4.1.0</Version> {#tags}

- **类型:** `string[]`
- **默认值:** `[]`

自定义用户 [标签](/guide/test-tags)。如果标签未在 [配置](/config/tags) 中指定，测试将在开始前失败，除非手动禁用 [`strictTags`](/config/stricttags)。

```ts
import { it } from 'vitest'

it('user returns data from db', { tags: ['db', 'flaky'] }, () => {
  // ...
})
```

### meta <Version>4.1.0</Version> {#meta}

- **类型:** `TaskMeta`

附加可在报告器中使用的自定义 [元数据](/api/advanced/metadata)。

::: warning
Vitest 会合并从套件或标签继承的顶层属性。但是，它不会对嵌套对象执行深度合并。

```ts
import { describe, test } from 'vitest'

describe(
  'nested meta',
  {
    meta: {
      nested: { object: true, array: false },
    },
  },
  () => {
    test(
      'overrides part of meta',
      {
        meta: {
          nested: { object: false }
        },
      },
      ({ task }) => {
        // task.meta === { nested: { object: false } }
        // 注意数组丢失了，因为 "nested" 对象被覆盖了
      }
    )
  }
)
```

如果可能，建议使用非嵌套的 meta。
:::

### concurrent

- **类型:** `boolean`
- **默认值:** `false`（由 [`sequence.concurrent`](/config/sequence#sequence-concurrent) 配置）
- **别名:** [`test.concurrent`](#test-concurrent)

此测试是否与套件中的其他并发测试并发运行。

将 `concurrent` 设置为 `false` 可退出从 [`describe.concurrent`](/api/describe#describe-concurrent) 或 [`sequence.concurrent`](/config/sequence#sequence-concurrent) 继承的并发执行：

```ts
test('runs sequentially', { concurrent: false }, async () => {
  // ...
})
```

### skip

- **类型:** `boolean`
- **默认值:** `false`
- **别名:** [`test.skip`](#test-skip)

是否应跳过测试。

### only

- **类型:** `boolean`
- **默认值:** `false`
- **别名:** [`test.only`](#test-only)

此测试是否应该是套件中唯一运行的测试。

### todo

- **类型:** `boolean`
- **默认值:** `false`
- **别名:** [`test.todo`](#test-todo)

是否应跳过测试并标记为待办事项。

### fails

- **类型:** `boolean`
- **默认值:** `false`
- **别名:** [`test.fails`](#test-fails)

测试是否预期会失败。如果失败了，测试将通过，否则将失败。

## test.extend

- **别名:** `it.extend`

使用 `test.extend` 通过自定义夹具扩展测试上下文。这将返回一个新的 `test`，并且它也是可扩展的，因此你可以根据需要扩展它以组合更多夹具或覆盖现有夹具。请参阅 [扩展测试上下文](/guide/test-context#extend-test-context) 以获取更多信息。

```ts
import { test as baseTest, expect } from 'vitest'

export const test = baseTest
  // 简单值 - 类型推断为 { port: number; host: string }
  .extend('config', { port: 3000, host: 'localhost' })
  // 函数夹具 - 类型从返回值推断
  .extend('server', async ({ config }) => {
    // TypeScript 知道 config 是 { port: number; host: string }
    return `http://${config.host}:${config.port}`
  })

test('server uses correct port', ({ config, server }) => {
  // TypeScript 知道类型：
  // - config 是 { port: number; host: string }
  // - server 是 string
  expect(server).toBe('http://localhost:3000')
  expect(config.port).toBe(3000)
})
```

## test.override <Version>4.1.0</Version> {#test-override}

使用 `test.override` 可以为当前套件及其嵌套套件中的所有测试覆盖 fixture 值。此方法必须在 `describe` 块的顶层调用。更多信息请参阅[覆盖 Fixture 值](/guide/test-context#overriding-fixture-values)。

```ts
import { test as baseTest, describe, expect } from 'vitest'

const test = baseTest
  .extend('dependency', 'default')
  .extend('dependant', ({ dependency }) => dependency)

describe('use scoped values', () => {
  test.override({ dependency: 'new' })

  test('uses scoped value', ({ dependant }) => {
    // `dependant` 使用新的覆盖值，该值作用于
    // 此套件中的所有测试
    expect(dependant).toEqual({ dependency: 'new' })
  })
})
```

## test.scoped <Version>3.1.0</Version> <Deprecated /> {#test-scoped}

- **别名:** `it.scoped`

::: danger 已弃用
`test.scoped` 已弃用，推荐使用 [`test.override`](#test-override)，并将在未来的主版本中移除。
:::

[`test.override`](#test-override) 的别名

## test.skip

- **别名:** `it.skip`

如果你想跳过运行某些测试，但由于任何原因不想删除代码，你可以使用 `test.skip` 来避免运行它们。

```ts
import { assert, test } from 'vitest'

test.skip('skipped test', () => {
  // 测试已跳过，无错误
  assert.equal(Math.sqrt(4), 3)
})
```

你还可以通过在其 [上下文](/guide/test-context) 上动态调用 `skip` 来跳过测试：

```ts
import { assert, test } from 'vitest'

test('skipped test', (context) => {
  context.skip()
  // 测试已跳过，无错误
  assert.equal(Math.sqrt(4), 3)
})
```

如果条件未知，你可以将其作为第一个参数提供给 `skip` 方法：

```ts
import { assert, test } from 'vitest'

test('skipped test', (context) => {
  context.skip(Math.random() < 0.5, 'optional message')
  // 测试已跳过，无错误
  assert.equal(Math.sqrt(4), 3)
})
```

## test.skipIf

- **别名:** `it.skipIf`

在某些情况下，你可能会在不同的环境中多次运行测试，其中一些测试可能是特定于环境的。你可以使用 `test.skipIf` 来在条件为真时跳过测试，而不是用 `if` 包裹测试代码。

```ts
import { assert, test } from 'vitest'

const isDev = process.env.NODE_ENV === 'development'

test.skipIf(isDev)('prod only test', () => {
  // 此测试仅在生产环境中运行
})
```

与 `test.skip` 不同，`test.skipIf` 始终会设置 [`skip`](#skip) 选项：条件为真时设为 `true`，否则设为 `false`。条件为假时会覆盖从[标签](/guide/test-tags)继承的 `skip`，效果与 `test(name, { skip: false })` 相同。

## test.runIf

- **别名:** `it.runIf`

[test.skipIf](#test-skipif) 的反面。它始终会设置 [`skip`](#skip) 选项：条件为真时设为 `false`，否则设为 `true`。

```ts
import { assert, test } from 'vitest'

const isDev = process.env.NODE_ENV === 'development'

test.runIf(isDev)('dev only test', () => {
  // 此测试仅在开发环境中运行
})
```

## test.only

- **别名：** `it.only`

使用 `test.only` 仅运行给定套件中的某些测试。这在调试时很有用。

```ts
import { assert, test } from 'vitest'

test.only('test', () => {
  // 只有这个测试（以及其他标记为 only 的测试）会被运行
  assert.equal(Math.sqrt(4), 2)
})
```

有时在特定文件中运行 `only` 测试非常有用，忽略整个测试套件中的所有其他测试，以免污染输出。

为此，使用包含相关测试的特定文件运行 `vitest`：

```shell
vitest interesting.test.ts
```

::: warning
Vitest 会检测测试是否在 CI 中运行，如果任何测试带有 `only` 标志，它将抛出错误。你可以通过 [`allowOnly`](/config/allowonly) 选项配置此行为。
:::

## test.concurrent

- **别名：** `it.concurrent`

`test.concurrent` 标记连续测试并行运行。它接收测试名称、一个包含要收集的测试的异步函数，以及一个可选的超时时间（毫秒）。

```ts
import { describe, test } from 'vitest'

// 标记为 concurrent 的两个测试将并行运行
describe('suite', () => {
  test('serial test', async () => { /* ... */ })
  test.concurrent('concurrent test 1', async () => { /* ... */ })
  test.concurrent('concurrent test 2', async () => { /* ... */ })
})
```

`test.skip`、`test.only` 和 `test.todo` 可与并发测试一起工作。以下所有组合均有效：

```ts
test.concurrent(/* ... */)
test.skip.concurrent(/* ... */) // 或 test.concurrent.skip(/* ... */)
test.only.concurrent(/* ... */) // 或 test.concurrent.only(/* ... */)
test.todo.concurrent(/* ... */) // 或 test.concurrent.todo(/* ... */)
```

[测试上下文指南](/guide/test-context#concurrent-tests)介绍了并发测试在何种情况下需要使用测试上下文中的 `expect` 和钩子。

```ts
test.concurrent('test 1', async ({ expect }) => {
  expect(foo).toMatchSnapshot()
})
test.concurrent('test 2', async ({ expect }) => {
  expect(foo).toMatchSnapshot()
})
```

请注意，如果测试是同步的，Vitest 仍将按顺序运行它们。

## test.todo

- **别名：** `it.todo`

使用 `test.todo` 占位稍后实现的测试。报告中将显示该测试的条目，以便你知道还有多少测试需要实现。

```ts
// 报告中将显示此测试的条目
test.todo('unimplemented test', () => {
  // 失败的实现...
})
```

::: tip
如果测试没有主体，Vitest 会自动将测试标记为 `todo`。
:::

## test.fails

- **别名：** `it.fails`

使用 `test.fails` 指示断言将明确失败。

```ts
import { expect, test } from 'vitest'

test.fails('repro #1234', () => {
  expect(add(1, 2)).toBe(4)
})
```

此标志有助于跟踪库行为随时间的差异。例如，由于时间限制，你可以定义一个失败的测试而暂不修复问题。自 Vitest 4.1 起，标记为 `fails` 的测试会在测试摘要中跟踪。

## test.each

- **别名：** `it.each`

::: tip
虽然提供了 `test.each` 以兼容 Jest，
但 Vitest 还拥有 [`test.for`](#test-for)，它具有集成 [`测试上下文`](/guide/test-context) 的额外功能。
:::

当你需要使用不同变量运行相同测试时，请使用 `test.each`。
你可以按照测试函数参数的顺序，在测试名称中使用 [printf 格式化](https://nodejs.org/api/util.html#util_util_format_format_args) 注入参数。

- `%s`: 字符串
- `%d`: 数字
- `%i`: 整数
- `%f`: 浮点值
- `%j`: json
- `%o`: 对象
- `%#`: 测试用例的基于 0 的索引
- `%$`: 测试用例的基于 1 的索引
- `%%`: 单个百分号 ('%')

```ts
import { expect, test } from 'vitest'

test.each([
  [1, 1, 2],
  [1, 2, 3],
  [2, 1, 3],
])('add(%i, %i) -> %i', (a, b, expected) => {
  expect(a + b).toBe(expected)
})

// 这将返回
// ✓ add(1, 1) -> 2
// ✓ add(1, 2) -> 3
// ✓ add(2, 1) -> 3
```

你也可以使用 `$` 前缀访问对象属性和数组元素：

```ts
test.each([
  { a: 1, b: 1, expected: 2 },
  { a: 1, b: 2, expected: 3 },
  { a: 2, b: 1, expected: 3 },
])('add($a, $b) -> $expected', ({ a, b, expected }) => {
  expect(a + b).toBe(expected)
})

// 这将返回
// ✓ add(1, 1) -> 2
// ✓ add(1, 2) -> 3
// ✓ add(2, 1) -> 3

test.each([
  [1, 1, 2],
  [1, 2, 3],
  [2, 1, 3],
])('add($0, $1) -> $2', (a, b, expected) => {
  expect(a + b).toBe(expected)
})

// 这将返回
// ✓ add(1, 1) -> 2
// ✓ add(1, 2) -> 3
// ✓ add(2, 1) -> 3
```

如果你使用对象作为参数，还可以使用 `.` 访问对象属性：

```ts
test.each`
a               | b      | expected
${{ val: 1 }}   | ${'b'} | ${'1b'}
${{ val: 2 }}   | ${'b'} | ${'2b'}
${{ val: 3 }}   | ${'b'} | ${'3b'}
`('add($a.val, $b) -> $expected', ({ a, b, expected }) => {
  expect(a.val + b).toBe(expected)
})

// this will return
// ✓ add(1, b) -> 1b
// ✓ add(2, b) -> 2b
// ✓ add(3, b) -> 3b
```

- 第一行应为列名，用 `|` 分隔；
- 后续一行或多行数据使用 `${value}` 语法作为模板字面量表达式提供。

```ts
import { expect, test } from 'vitest'

test.each`
  a               | b      | expected
  ${1}            | ${1}   | ${2}
  ${'a'}          | ${'b'} | ${'ab'}
  ${[]}           | ${'b'} | ${'b'}
  ${{}}           | ${'b'} | ${'[object Object]b'}
  ${{ asd: 1 }}   | ${'b'} | ${'[object Object]b'}
`('returns $expected when $a is added $b', ({ a, b, expected }) => {
  expect(a + b).toBe(expected)
})
```

::: tip
Vitest 使用其显示格式化器来格式化插值标题值。如果该值被截断得过短，你可以在配置文件中增加 [taskTitleValueFormatTruncate](/config/tasktitlevalueformattruncate)。
:::

## test.for

- **别名：** `it.for`

替代 `test.each` 以提供 [`测试上下文`](/guide/test-context)。

与 `test.each` 的区别在于参数中数组的提供方式。
`test.for` 的非数组参数（包括模板字符串用法）与 `test.each` 完全相同。

```ts
// `each` 展开数组
test.each([
  [1, 1, 2],
  [1, 2, 3],
  [2, 1, 3],
])('add(%i, %i) -> %i', (a, b, expected) => { // [!code --]
  expect(a + b).toBe(expected)
})

// `for` 不展开数组（注意参数周围的方括号）
test.for([
  [1, 1, 2],
  [1, 2, 3],
  [2, 1, 3],
])('add(%i, %i) -> %i', ([a, b, expected]) => { // [!code ++]
  expect(a + b).toBe(expected)
})
```

第二个参数是 [`测试上下文`](/guide/test-context)，可用于并发快照，例如：

```ts
test.concurrent.for([
  [1, 1],
  [1, 2],
  [2, 1],
])('add(%i, %i)', ([a, b], { expect }) => {
  expect(a + b).toMatchSnapshot()
})
```

## test.describe <Version>4.1.0</Version> {#test-describe}

作用域 `describe`。参见 [describe](/api/describe) 获取更多信息。

## test.suite <Version>4.1.0</Version> {#test-suite}

`suite` 的别名。参见 [describe](/api/describe) 获取更多信息。

## test.beforeEach

作用域 `beforeEach` 钩子，继承自 [`test.extend`](#test-extend) 的类型。参见 [beforeEach](/api/hooks#beforeeach) 获取更多信息。

## test.afterEach

作用域 `afterEach` 钩子，继承自 [`test.extend`](#test-extend) 的类型。参见 [afterEach](/api/hooks#aftereach) 获取更多信息。

## test.beforeAll

作用域 `beforeAll` 钩子，继承自 [`test.extend`](#test-extend) 的类型。参见 [beforeAll](/api/hooks#beforeall) 获取更多信息。

## test.afterAll

作用域 `afterAll` 钩子，继承自 [`test.extend`](#test-extend) 的类型。参见 [afterAll](/api/hooks#afterall) 获取更多信息。

## test.aroundEach <Version>4.1.0</Version> {#test-aroundeach}

作用域 `aroundEach` 钩子，继承自 [`test.extend`](#test-extend) 的类型。参见 [aroundEach](/api/hooks#aroundeach) 获取更多信息。

## test.aroundAll <Version>4.1.0</Version> {#test-aroundall}

作用域 `aroundAll` 钩子，继承自 [`test.extend`](#test-extend) 的类型。参见 [aroundAll](/api/hooks#aroundall) 获取更多信息。

## bench <Experimental /> {#bench}

::: warning Vitest 5 中已更新
基准测试 API 已被重写。`bench` 不再是从 `vitest` 顶层导入的内容，`bench.skip` / `bench.only` / `bench.todo` 辅助方法已被移除。`bench` 现在是一个从 `test()` 内部访问的 [测试上下文字段](/guide/test-context#bench)。

有关新 API，请参见 [基准测试指南](/guide/benchmarking)。
:::
