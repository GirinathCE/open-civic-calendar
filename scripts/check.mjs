import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=p=>readFileSync('dist/site/'+p,'utf8')
const data=p=>JSON.parse(read('api/v1/'+p+'.json'))
const {regions}=data('regions')
assert.equal(regions.filter(r=>r.kind==='state').length,28)
assert.equal(regions.filter(r=>r.kind==='union-territory').length,8)
for(const {id} of regions){
 const all=[]
 for(const y of [2026,2027]){
  const rows=data(y+'/regions/'+id)
  const expected=data(y+'/holidays').holidays.filter(h=>h.regions==='national'||h.regions.includes(id))
  assert.deepEqual(rows.holidays,expected)
  assert.equal(rows.count,expected.length)
  assert.equal(expected.filter(h=>h.regions==='national').length,3)
  if(id==='in-tn'&&y===2027){
   assert.equal(rows.count,24)
   assert.equal(expected.filter(h=>h.date==='2027-08-15').length,2)
  }
  if(id==='in-ga'||id==='in-dl'||(id==='in-kl'&&y===2026)){
   assert.equal(rows.count,id==='in-kl'?22:18)
   assert.equal(new Set(expected.map(h=>h.observanceId)).size,rows.count)
   if(id==='in-dl'&&y===2027)assert.equal(expected.filter(h=>h.date==='2027-08-15').length,2)
   if(y===2026)assert.equal(expected.find(h=>h.observanceId.includes('bakrid'))?.date,
     {'in-ga':'2026-05-28','in-dl':'2026-05-27','in-kl':'2026-05-27'}[id])
  }
  all.push(...expected)
 }
 for(const c of ['','public-holiday','bank-holiday','restricted','regional','school','cultural']){
  const feed=read('feeds/'+id+(c?'-'+c:'')+'.ics')
  assert.equal(feed.match(/STATUS:TENTATIVE/g)?.length??0,all.filter(h=>(!c||h.category===c)&&h.status!=='confirmed').length)
  assert(feed.endsWith('END:VCALENDAR\r\n'))
  assert(feed.split('\r\n').every(l=>Buffer.byteLength(l)<=75))
  assert.equal(feed.match(/BEGIN:VEVENT/g)?.length??0,all.filter(h=>!c||h.category===c).length)
 }
}
console.log('Verified 74 regional JSON files and 259 feeds')
