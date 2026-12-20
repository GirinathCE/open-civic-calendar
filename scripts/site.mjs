import fs from 'node:fs'
const dir='dist/site/'
const read=p=>fs.readFileSync(dir+p,'utf8')
const {regions}=JSON.parse(read('api/v1/regions.json'))
const data={regions,feeds:{}}
for(const y of [2026,2027])data[y]=JSON.parse(read('api/v1/'+y+'/holidays.json')).holidays
for(const {id} of regions)data.feeds[id]=read('feeds/'+id+'.ics')
const template=fs.readFileSync('web/index.html','utf8')
fs.writeFileSync(dir+'index.html',template.replace('/*DATA*/null',()=>JSON.stringify(data).replaceAll('<','\\u003c')))
