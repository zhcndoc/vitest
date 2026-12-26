---
title: Random API
outline: deep
---

# Random <Version>5.2.0</Version> {#random}

随机源根据种子返回随机值。两个使用相同种子的随机源会以相同顺序返回相同的值，因此使用相同的 [`seed`](/config/seed) 选项再次运行时，可以复现上次运行产生的值。

```ts
import { expect, test } from 'vitest'

test('JSON keeps every todo', ({ random }) => {
  const todos = random.many('todos', () => ({
    id: random.uuid(),
    done: random.bool(),
    priority: random.int(1, 5),
  }))

  expect(JSON.parse(JSON.stringify(todos))).toEqual(todos)
})
```

有 3 种获取随机源的方式。

| 使用场景 | API |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 测试、测试的 `beforeEach`、`afterEach` 和 `aroundEach` 钩子，以及测试作用域的夹具 | [`context.random`](/guide/test-context#random) |
| 套件钩子、文件或工作线程作用域的夹具、设置文件 | [`vi.createRandom`](/api/vi#vi-createrandom) |
| [全局设置文件](/config/globalsetup) | [`project.createRandom`](/api/advanced/test-project#createrandom) |

随机源的类型为 `RandomSource`。

```ts
import type { RandomSource } from 'vitest'
```

每次调用都会读取随机源中的下一批数字。新增一次调用后，后续调用返回的值就会改变。如果希望修改测试的一部分时，其他部分的值保持不变，请使用 [`fork`](#fork)。

::: info
随机源使用 [`xoshiro128**`](https://prng.di.unimi.it/) 生成器生成一系列 32 位数字。它的 128 位状态来自 splitmix64 对 64 位种子产生的 2 个输出。派生随机源的种子由父随机源的种子和标签决定，因此不会消耗父随机源中的数字。

每个方法都会从序列中读取接下来的数字，并用它们生成结果。`uint32()` 直接返回其中一个数字。
:::

有关重复运行、重放失败种子及缩减输入的说明，请参阅[种子测试](/guide/seeded-tests/)。

## seed

```ts
const seed: string
```

随机源的种子，以 16 位小写十六进制数表示。[`seed`](/config/seed) 选项的说明列出了 Vitest 用来推导该种子的输入。

你可以将其作为字符串种子传给其他库。

```ts
import seedrandom from 'seedrandom'
import { test as baseTest } from 'vitest'

export const test = baseTest.extend('rng', ({ random }) => {
  return seedrandom(random.fork('seedrandom').seed)
})
```

如果只给库传入种子，[缩减](/guide/seeded-tests/shrinking)就无法简化该库生成的值。请参阅 [`uint32`](#uint32)。

## uint32

```ts
function uint32(): number
```

返回 `[0, 2^32)` 范围内的整数。如果某个库无法直接从随机源读取数字，可以用它为该库提供数字种子。

::: warning
收到种子的库会使用自己的生成器生成值。使用相同的种子运行可以复现这些值，但[缩减](/guide/seeded-tests/shrinking)无法简化它们。缩减只能更改种子，换一个种子生成的值虽然不同，却未必更简单。

如果库接受一个返回随机数的函数，请传入 [`float`](#float) 来代替种子。

```ts
// shrinking can only change the seed
new Faker({ locale: [en, base], seed: random.uint32() })

// shrinking can simplify each value
new Faker({ locale: [en, base], randomizer: { next: () => random.float(), seed: () => {} } })
```

使用 faker 的夹具示例请参阅[可复现的模拟数据](/guide/recipes/reproducible-fake-data)。
:::

请为每个测试创建独立的库实例，例如在夹具中创建。不要为共享实例设置种子。同时运行的测试（参阅 [`test.concurrent`](/api/test#test-concurrent)）会使用同一个实例，因此生成的值会取决于调用顺序。

## int

```ts
function int(min: number, max: number, options?: RandomNumberOptions): number

interface RandomNumberOptions {
  edgeCases?: boolean // default: false
}
```

返回 `[min, max]` 范围内的整数。结果可以是 `min` 或 `max`，每个整数出现的概率都相同。

```ts
const port = random.int(1024, 65535)
```

::: warning
使用 `edgeCases: true` 时，每 16 次调用中有 1 次会返回范围内的边界值，即 `min`、`max`、0、1 或 -1。代码经常在这些值上出错，但如果取值范围很大，均匀抽样几乎不会选中它们。可以用这个选项为被测代码生成输入。

```ts
// 0, 1 or 1000 is the size in about 1 of 16 repeats
const size = random.int(0, 1000, { edgeCases: true })
```

不要用它来模拟概率或生成 ID。例如，`random.int(1, 100, { edgeCases: true }) <= 5` 约有 8% 的调用会得到真值，而非 5%。模拟概率请使用 [`bool`](#bool)。为其他库生成种子请使用 [`uint32`](#uint32)。
:::

[缩减](/guide/seeded-tests/shrinking)时，整数会逐步接近 0。

## bigint

```ts
function bigint(min: bigint, max: bigint, options?: RandomNumberOptions): bigint
```

与 [`int`](#int) 一样，返回 `[min, max]` 范围内的 BigInt，支持任意大小的范围。结果可以是 `min` 或 `max`，每个整数出现的概率都相同。如果范围内的取值超过 2<sup>32</sup> 个，就会按需读取多个 32 位数字。

```ts
const amount = random.bigint(-(2n ** 128n), 2n ** 128n)
```

在安全整数范围内，它会返回与 `int` 相同的整数。使用 `edgeCases` 时，它也会像 `int` 一样，每 16 次调用中有 1 次返回边界值 `min`、`max`、0、1 或 -1。[缩减](/guide/seeded-tests/shrinking)时，BigInt 与 `int` 一样逐步接近 0。

## float

```ts
function float(min?: number, max?: number, options?: RandomNumberOptions): number
```

返回 `[min, max)` 范围内的浮点数，不会返回 `NaN`、`Infinity` 或 `-Infinity`。如果 `min` 等于 `max`，则返回 `min`。默认情况下，`float()` 与 `Math.random()` 一样，使用 53 个随机位生成 `[0, 1)` 范围内的浮点数。

```ts
const price = random.float(0.5, 100)
```

如果某个库接受函数来代替 `Math.random()`，例如 faker 的 `randomizer`，可以传入 `float`。这样，该库就会从随机源中读取数字，[缩减](/guide/seeded-tests/shrinking)也就能够简化生成的值。请参阅[可复现的模拟数据](/guide/recipes/reproducible-fake-data)。

::: warning
使用 `edgeCases: true` 时，`float` 按数量级分布取值，因此极大、极小和次正规浮点数都很常见。例如，落在 `[0.5, 1)` 范围内与落在 `[2 ** -1000, 2 ** -999)` 范围内的概率相同。这有助于发现数字格式化、解析或序列化代码中的错误，因为此类代码往往只对这些浮点数出错，而均匀抽样几乎不会选中它们。

和 [`int`](#int) 一样，如果范围内包含下列边界值，`float` 在每 16 次调用中会有 1 次恰好返回其中一个。

- `min` 和小于 `max` 的最大浮点数
- 0，以及当 `min` 小于 0 或为 -0 时的 -0
- `Number.MIN_VALUE`、`Number.EPSILON`、`Number.MAX_SAFE_INTEGER` 及其相反数

以下调用可以返回除 `Number.MAX_VALUE` 之外的任意有限浮点数。

```ts
const value = random.float(-Number.MAX_VALUE, Number.MAX_VALUE, { edgeCases: true })
```

`float` 永远不会返回 `Number.MAX_VALUE`，即使作为边界值也不例外，因为结果不包含 `max`，且其上限不能大于 `Number.MAX_VALUE`。如需使用 `Number.MAX_VALUE` 进行测试，请自行添加。

```ts
const value = random.bool(1 / 16)
  ? Number.MAX_VALUE
  : random.float(-Number.MAX_VALUE, Number.MAX_VALUE, { edgeCases: true })
```

不要将 `edgeCases` 用于模拟概率，也不要将这样的 `float` 传给库来代替 `Math.random()`，因为约有 98% 的调用会使 `random.float(0, 1, { edgeCases: true }) < 0.3` 为真。
:::

[缩减](/guide/seeded-tests/shrinking)会让浮点数逐步接近 0。如果取值范围不包含 0，则会趋向范围内最接近 0 的浮点数。

## bool

```ts
function bool(probability?: number): boolean
```

按给定概率返回 `true`。概率范围为 `0` 到 `1`，默认为 `0.5`。`bool(0)` 总是返回 `false`，`bool(1)` 总是返回 `true`。

```ts
const offline = random.bool(0.1) // true in 10% of the cases
```

## pick

```ts
function pick<T>(items: readonly T[]): T
```

返回数组中的一个元素，每个元素被选中的概率相同。如果数组为空，则抛出错误。

```ts
const locale = random.pick(['en-US', 'de-DE', 'ja-JP'])
```

## weighted

```ts
function weighted<T>(entries: readonly (readonly [value: T, weight: number])[]): T
```

从一组 `[value, weight]` 条目中返回一个值。每个值被选中的概率等于其权重除以权重总和。权重为 `0` 的值永远不会被返回，但至少有一个权重必须大于 `0`。

```ts
// 'read' in 80% of the cases, 'write' in 15% and 'delete' in 5%
const operation = random.weighted([
  ['read', 80],
  ['write', 15],
  ['delete', 5],
])
```

## shuffle

```ts
function shuffle<T>(items: readonly T[]): T[]
```

返回打乱顺序的数组副本。每种排列出现的概率相同。原数组保持不变。

```ts
const events = random.shuffle(['connect', 'message', 'close'])
```

## sample

```ts
function sample<T>(items: readonly T[], count: number): T[]
```

从数组中随机选择 `count` 个元素，同一位置的元素不会被重复选取。结果按随机顺序排列。如果某个值出现在数组的两个位置，结果可能包含两个这样的值。如果 `count` 大于数组长度，`sample` 会抛出错误。原数组保持不变。

```ts
const winners = random.sample(users, 3)
```

如果要随机选取数量不定的元素并保留原有顺序，请使用 [`subset`](#subset)。

## subset

```ts
function subset<T>(items: readonly T[]): T[]
```

返回数组的一个随机子集，保留元素原有顺序。从空集到整个数组，各种大小的子集出现的概率相同。原数组保持不变。

```ts
const offline = random.subset(['node-1', 'node-2', 'node-3', 'node-4'])
```

[缩减](/guide/seeded-tests/shrinking)可以移除结果中的任意元素。最简单的结果是空数组。

如果要选取指定数量的元素并随机排列，请使用 [`sample`](#sample)。

## bytes

```ts
function bytes(length: number): Uint8Array
```

返回一个新的 `Uint8Array`，其中包含 `length` 个随机字节。

```ts
const key = random.bytes(32)
```

## uuid

```ts
function uuid(): string
```

按 `crypto.randomUUID()` 的格式返回小写的[版本 4 UUID](https://www.rfc-editor.org/rfc/rfc9562#section-5.4)。

```ts
const user = { id: random.uuid(), name: 'Alice' }
```

## string

```ts
function string(
  length: number | RandomLengthOptions,
  alphabet?: string | readonly string[],
): string

interface RandomLengthOptions {
  min?: number // default: 0
  max?: number // default: Infinity
}
```

从字符表中选取字符并返回字符串。字符表中的每个字符被选中的概率相同。默认字符表包含从空格到 `~` 的 95 个可打印 ASCII 字符。

```ts
const password = random.string(12)
const code = random.string(6, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789')
```

如果 `length` 是数字，字符串恰好包含指定数量的字符。如果它是对象，长度会在 `min` 到 `max` 之间随机选择。通常，短字符串比长字符串更常见。

[缩减](/guide/seeded-tests/shrinking)会将字符替换为字符表中位置更靠前的字符。只有长度随机的字符串才能删减字符，最少保留 `min` 个字符。

```ts
// shrinking can remove any character
const text = random.string({ max: 20 })

// shrinking keeps the 20 characters
const text = random.string(20)
```

字符串形式的字符表会像 `[...alphabet]` 一样按码点拆分。由多个码点组成的字符会被拆成字符表中的多个字符，因此结果中可能单独出现它的一部分，例如没有对应表情的肤色修饰符、半面旗帜，或没有对应字母的重音符号。使用数组作为字符表时，每个元素都视为一个字符。

```ts
const reaction = random.string(3, ['👍🏽', '🇺🇸', '👨‍👩‍👧'])
// '\r\n' is one line break, so the text never has a lone '\r'
const text = random.string({ max: 50 }, ['a', ' ', '\n', '\r\n'])
```

字符数按字符表中的字符计算，与 `.length` 统计的 UTF-16 码元数不同。例如，`random.string(3, ['👍🏽'])` 的 `.length` 为 12。

## fork

```ts
function fork(label: string): RandomSource
```

返回一个新的随机源。它生成的值只取决于父随机源的种子和标签，与父随机源此前返回的值无关。为测试的每个部分分别派生一个随机源，就能避免某一部分新增的调用改变其他部分的值。

```ts
import { expect, test } from 'vitest'

test('JSON keeps users and orders', ({ random }) => {
  const users = random.fork('users')
  const orders = random.fork('orders')
  const data = {
    users: users.many('users', () => ({ id: users.uuid(), age: users.int(18, 99) })),
    // a new call in `orders` does not change the values of `users`
    orders: orders.many('orders', () => ({ items: orders.int(1, 5) })),
  }
  expect(JSON.parse(JSON.stringify(data))).toEqual(data)
})
```

每个标签只能用于派生一个随机源。再次使用同一标签会返回与首次派生时相同的值，因此 Vitest 会抛出错误。

```ts
import type { RandomSource } from 'vitest'
import { test } from 'vitest'

function createUser(random: RandomSource) {
  const values = random.fork('user')
  return { id: values.uuid(), age: values.int(18, 99) }
}

test('creates two users', ({ random }) => {
  const alice = createUser(random)
  // Error: random.fork("user") was already called on the random source with the seed ...
  const bob = createUser(random)
})
```

若要生成多个同一类的值，请在标签中加入名称或索引。

```ts
function createUser(random: RandomSource, name: string) {
  const values = random.fork(`user:${name}`)
  return { id: values.uuid(), age: values.int(18, 99) }
}
```

派生随机源的库应在标签中包含自己的包名。Vitest 使用以 `vitest:` 开头的标签。

## many

```ts
function many<T>(
  label: string,
  fn: (index: number) => T,
  options?: RandomManyOptions<T>,
): T[]

interface RandomManyOptions<T> {
  min?: number // default: 0
  max?: number // default: Infinity
  unique?: boolean | ((item: T) => unknown) // default: false
}
```

返回一个随机长度的数组，数组元素为 `fn` 的返回值。该函数接收元素的索引。标签是此数组在[缩减](/guide/seeded-tests/shrinking)输出和 [`examples`](/api/test#examples) 中的名称。

::: code-group

```ts [src/queue.test.ts]
import { expect, test } from 'vitest'
import { enqueue } from './queue.js'

test('the queue keeps every job', ({ random }) => {
  const jobs = random.many('jobs', () => random.int(1, 1000), { max: 20 })
  expect(enqueue(jobs)).toEqual(jobs)
})
```

```js [src/queue.js]
export function enqueue(jobs) {
  return jobs.filter(size => size <= 500)
}
```

:::

数组包含 `min` 到 `max` 个元素。通常短数组比长数组更常见。最简单的数组包含 `min` 个元素。

如果先选定长度再生成元素，[缩减](/guide/seeded-tests/shrinking)就只能从数组末尾删除元素。使用 `many` 后，缩减可以删除任意元素。

```ts
// shrinking can remove any job
const jobs = random.many('jobs', () => random.int(1, 1000))

// shrinking can remove only the last jobs
const length = random.int(0, 10)
const jobs = Array.from({ length }, () => random.int(1, 1000))
```

使用 `unique: true` 时，每个元素在数组中只出现一次。如果 `fn` 返回了数组中已有的元素，`many` 会跳过该元素，用相同的索引再次调用 `fn`。

```ts
const ports = random.many('ports', () => random.int(1024, 65535), { min: 3, unique: true })
```

元素的比较规则与 `Map` 的键相同，因此属性相同的 2 个对象也是不同的元素。对于对象，请传入一个函数，让它返回用于判断唯一性的值。

```ts
const users = random.many(
  'users',
  () => ({ id: random.uuid(), name: random.pick(['Alice', 'Bob', 'Carol']) }),
  { unique: user => user.name },
)
```

当 `fn` 返回的重复元素超过 3 个，且超过数组元素数的 2 倍时，`many` 会停止生成并返回数组。如果此时数组的元素数少于 `min`，则会抛出错误。

在使用 [`examples`](/api/test#examples) 的测试中，`many` 会返回示例中与其标签对应的值。

## span

```ts
function span<T>(label: string, fn: () => T): T
```

调用 `fn` 并返回其结果。`fn` 读取的数字共同组成输入的一部分，因此[缩减](/guide/seeded-tests/shrinking)可以整体删除或简化这部分，同时保留后续各值的含义。

```ts
import type { RandomSource } from 'vitest'

function createUser(random: RandomSource) {
  return random.span('user', () => ({
    name: random.pick(['Alice', 'Bob', 'Carol']),
    age: random.int(18, 99),
  }))
}
```

如果不用 span，缩减就可能只删除姓名而保留年龄。这样，原来用于生成年龄的数字就会被用来选择姓名，后续用户也会得到不同的值。

只有通过多次调用生成一个值时，才需要使用 span。单次调用（例如 `random.int()`）本身就构成输入的一个部分。

标签还用于在缩减输出和 [`examples`](/api/test#examples) 中标识该值。测试使用示例时，`span` 会返回示例中与其标签对应的值，跳过对 `fn` 的调用。

::: warning
`span`、`many`、`draw` 和 `fork` 的标签不能以 `$` 开头，因为在示例中，`$label` 是多次使用同一标签时所用的键。遇到此类标签，这些方法会抛出 `TypeError`。
:::

一个 span 可以包含与自身标签相同的 span。此时，缩减还可以用其中同名的部分替换外层部分，例如用树节点的一个子节点替换该节点。

```ts
import type { RandomSource } from 'vitest'

interface TreeNode {
  value: number
  children: TreeNode[]
}

function createTree(random: RandomSource, depth = 0): TreeNode {
  return random.span('node', () => ({
    value: random.int(0, 100),
    children: depth < 3 ? random.many('children', () => createTree(random, depth + 1), { max: 3 }) : [],
  }))
}
```

如果测试在一棵很深的树上失败，缩减可以用引发失败的子节点替换根节点，一步移除其余分支。

设置 `depth < 3` 这一截断条件是限制树深度的最简单方法。如果还希望生成一些更深的树，可以改为逐层降低生成节点的概率。请参阅[递归值](/guide/recipes/random-generators#recursive-values)。

缩减输出会显示 `fn` 的返回值，省略其内部调用。如果值很长，就只显示前几个属性。

```
     Values  user → { name: 'Carol', age: 51 }
```

::: warning
`fn` 必须是同步函数。在 `await` 期间，其他代码可能从同一个随机源读取数字，这些数字也会被算作该 span 的一部分。如果 `fn` 返回 Promise，`span` 会抛出 `TypeError`。
:::

## draw

```ts
function draw<T>(label: string, source: RandomDrawable<T>[keyof RandomDrawable<T>]): T
function draw<T>(label: string, source: T): T
```

返回其他库的生成器产生的值，例如 [fast-check](https://fast-check.dev/) 的 arbitrary。该库或你的设置文件需通过 [`vi.addRandomAdapter`](/api/vi#vi-addrandomadapter) 注册适配器。适配器从随机源读取数字，因此生成的值由测试种子决定。

```ts
import fc from 'fast-check'
import { expect, test } from 'vitest'

test('reversing twice gives the same array', { repeats: 99 }, ({ random }) => {
  const numbers = random.draw('numbers', fc.array(fc.integer()))
  expect(numbers.toReversed().toReversed()).toEqual(numbers)
})
```

如果适配器提供了 `shrink`，Vitest 就能在[缩减](/guide/seeded-tests/shrinking)期间复用 `draw` 返回的值，尝试更简单的输入。

请将生成的值视为只读数据。在这个例子中，`toReversed()` 返回新数组，而 `reverse()` 会修改 `numbers`。如果被测代码会修改数组，请传入副本，例如 `[...numbers]`。

该标签用于在缩减输出和 [`examples`](/api/test#examples) 中标识这个值。测试使用示例时，`draw` 会返回示例中与其标签对应的值，跳过对适配器的调用。

有关 fast-check 适配器的说明，请参阅[使用 fast-check 进行基于属性的测试](/guide/recipes/property-based-seed)。

如果没有适配器接受 `source`，`draw` 就会原样返回 `source`。此时，该值相当于一个可以被示例替换的默认值。

```ts
// 5, or the value of `retries` in an example
const retries = random.draw('retries', 5)
```
