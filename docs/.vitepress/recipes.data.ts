import { createContentLoader } from 'vitepress'

interface Recipe {
  title: string
  description: string
  url: string
}

declare const data: Recipe[]
export { data }

export default createContentLoader('guide/recipes/*.md', {
  transform(raw): Recipe[] {
    return raw
      .filter(({ url }) => !url.endsWith('/'))
      .map(({ url, frontmatter }) => ({
        title: String(frontmatter.title).replace(/ \| (?:Recipes|配方|食谱|诀窍|方案)$/, ''),
        description: frontmatter.description,
        url: url.replace(/\.html$/, ''),
      }))
      .sort((a, b) => a.title.localeCompare(b.title))
  },
})
