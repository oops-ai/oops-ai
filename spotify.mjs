import {writeFileSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const escape=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c])
function line(s){const a=Array.from(s);return escape(a.length>56?a.slice(0,55).join('')+'…':s)}
export function card(track,mode="NOW PLAYING"){
 const title=track?line(track.name):'No recent track available'
 const artist=track?line(track.artists.map(a=>a.name).join(', ')):''
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 136" width="960" height="136" font-family="monospace">
<rect width="960" height="136" rx="20" fill="#130d24"/>
<g transform="translate(72 68)"><circle r="48" fill="#30204b" stroke="#845fbb"/><circle r="38" fill="none" stroke="#5a4380"/><circle r="30" fill="none" stroke="#5a4380"/><circle r="17" fill="#80eed9"/><circle r="5" fill="#130d24"/>${track?'<g><circle cy="-38" r="4" fill="#eee0ff"/><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="5s" repeatCount="indefinite"/></g>':''}</g>
<text x="148" y="36" font-size="15" letter-spacing="3" fill="#c59aff">SPOTIFY / ${track?mode:"LISTENING"}</text>
<text x="148" y="78" font-size="22" fill="#fff">${title}</text>
<text x="148" y="110" font-size="18" fill="#b6a6d1">${artist}</text></svg>\n`
}
export async function current(){
 const {SPOTIFY_CLIENT_ID:id,SPOTIFY_CLIENT_SECRET:secret,SPOTIFY_REFRESH_TOKEN:token}=process.env
 if(!id||!secret||!token)throw Error('Missing Spotify secrets')
 const auth=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{Authorization:'Basic '+Buffer.from(id+':'+secret).toString('base64')},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:token}),signal:AbortSignal.timeout(15000)})
 if(!auth.ok)throw Error('Spotify authorization failed: '+auth.status)
 const {access_token,scope=''}=await auth.json()
 const r=await fetch('https://api.spotify.com/v1/me/player/currently-playing',{headers:{Authorization:'Bearer '+access_token},signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error('Spotify playback failed: '+r.status)
 const data=r.status===204?null:await r.json()
 if(data?.is_playing&&data.currently_playing_type==='track'&&data.item&&!data.item.is_local)return card(data.item)
 if(scope.split(' ').includes('user-read-recently-played')){
 const history=await fetch('https://api.spotify.com/v1/me/player/recently-played?limit=1',{headers:{Authorization:'Bearer '+access_token},signal:AbortSignal.timeout(15000)})
 if(!history.ok)throw Error('Spotify history failed: '+history.status)
 const last=(await history.json()).items?.[0]?.track
 if(last&&!last.is_local)return card(last,'LAST PLAYED')
 }
 const previous=readFileSync('assets/spotify.svg','utf8')
 return previous.includes('SPOTIFY / NOW PLAYING')?previous.replace('SPOTIFY / NOW PLAYING','SPOTIFY / LAST SEEN'):previous
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 writeFileSync('assets/spotify.svg',await current())
}
