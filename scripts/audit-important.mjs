import { readFileSync } from 'node:fs'
import { importantGroups } from '../web/src/lib/importance.ts'
const {questions,companies}=JSON.parse(readFileSync('web/public/data/atlas.json'))
const known=new Set(companies.map(c=>c.slug))
for(const q of questions.filter(q=>q.kind==='question')){
  if(!known.has(q.company)||!q.sources.length||q.reports!==q.sources.length) throw Error(q.id+' attribution mismatch')
}
const problems=new Set(importantGroups(questions).flatMap(g=>[g,...g.variants]).map(g=>g.rep.problem).filter(Boolean))
console.log([...problems].join('\n'))
