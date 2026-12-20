import { readBankData } from './banks.js'
import fs from 'node:fs'
import {parse} from 'yaml'
import {RegionSchema,ObservanceSchema} from '../packages/core/src/index.js'
import names from './regions.json' with {type:'json'}
function read<T extends {id:string}>(folder:string,schema:{parse:(v:unknown)=>T}){
 const ids=new Set<string>()
 return fs.readdirSync(folder).filter(f=>/\.ya?ml$/.test(f)).sort().map(file=>{
  const path=folder+'/'+file
  try{
   const raw=fs.readFileSync(path,'utf8')
   if(raw.charCodeAt(0)===65279)throw Error('BOM')
   const row=schema.parse(parse(raw,{maxAliasCount:0}))
   if(ids.has(row.id)||file!==row.id+'.yaml')throw Error('Duplicate or incorrect filename')
   ids.add(row.id)
   return row
  }catch(e){throw Error(path+': '+e)}
 })
}
const regions=read('data/regions',RegionSchema)
const records=read('data/observances',ObservanceSchema)
if(regions.length!==37||!records.length)throw Error('Missing data')
for(const r of regions){
 const code=r.id.slice(3).toUpperCase() as keyof typeof names
 const ut='AN CH DH DL JK LA LD PY'.split(' ').includes(code)
 if(r.id==='in'?r.parent||r.kind!=='country'||r.iso_3166_2:
   r.parent!=='in'||r.id!=='in-'+code.toLowerCase()||r.names.en!==names[code]||
   r.iso_3166_2!=='IN-'+code||r.kind!==(ut?'union-territory':'state'))throw Error(r.id)
}
for(const h of records){
 if(h.scope!=='national'&&h.scope.some(id=>!regions.some(r=>r.parent==='in'&&r.id===id)))throw Error(h.id)
 if(h.rule.type==='explicit'&&Object.keys(h.rule.dates).some(y=>!['2026','2027'].includes(y)))throw Error(h.id)
}
console.log('Validated',regions.length,'regions and',records.length,'observances')

const bankData = readBankData(regions.map(r=>r.id))
console.log('Validated',bankData.offices.length,'bank offices and',bankData.schedules.reduce((n,s)=>n+s.holidays.length,0)+bankData.weekends.length,'bank records')
