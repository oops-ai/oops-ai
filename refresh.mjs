import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
const read=f=>readFileSync(f,'utf8')
const get=url=>execFileSync('curl',['-fsS','--retry','3','--max-time','45',url],{encoding:'utf8',maxBuffer:1e7})
const api=p=>JSON.parse(execFileSync('gh',['api',p],{encoding:'utf8',maxBuffer:1e7}))
const user=api('users/oops-ai'),repos=[]
for(let page=1;;page++){
 const list=api('users/oops-ai/repos?type=owner&sort=created&direction=desc&per_page=100&page='+page)
 repos.push(...list.filter(r=>!r.private))
 if(list.length<100)break
}
const query=encodeURIComponent('is:pr author:oops-ai is:merged -user:oops-ai is:public')
const prs=api('search/issues?q='+query+'&sort=updated&order=desc&per_page=5')
if(prs.incomplete_results)throw Error('Incomplete PR count')
const latest=repos.filter(r=>r.name!=='oops-ai'&&!r.private).slice(0,5)
const notes={'Thaw':'macOS menu bar manager','gitmind':'Semantic search for commit history','generative-ai':'Generative AI lessons','sqlpilot':'Query PostgreSQL in plain English','skills-integrate-mcp-with-copilot':'Connect an MCP server to GitHub Copilot'}
const rows=latest.map(r=>[r.name,r.html_url,notes[r.name]||r.language||'—'])
const merged=prs.items.map(p=>[p.html_url.split('/').slice(3,5).join('/')+' #'+p.number,p.html_url])
const views='https://komarev.com/ghpvc/?username=oops-ai'
const previous=read('assets/profile.svg')
let count=previous.match(/PROFILE VIEWS<\/text>.*?bold">([0-9,]+)/)?.[1]||'—'
try {
 const match=get(views).match(/<text [^>]*>([0-9,]+)<\/text>/)
 if(match)count=Number(match[1].replaceAll(',',''))
} catch {console.warn('Keeping previous profile view count')}
const values=[repos.length,prs.total_count,count,user.followers]
const names=['PUBLIC REPOS','OPEN SOURCE CONTRIBUTIONS','PROFILE VIEWS','FOLLOWERS']
let i=0
const svg=previous.replace(/(letter-spacing="3" font-size="14">)[^<]+(<\/text><circle[^>]+\/><text[^>]+>)[^<]+/g,(_,a,b)=>a+names[i]+b+values[i++].toLocaleString('en-US'))
if(i!==4)throw Error('Invalid stats')
const links=merged.map(([n,u])=>'['+n+']('+u+')').join(' · ')
const label=prs.total_count+' merged pull requests in public repositories outside @oops-ai'
const md=`![Sriya Chowdary · Software Engineer × AI Engineer · ${label}](assets/profile.svg)

<img src="${views}&amp;style=pixel" alt="" width="1" height="1">

## Latest projects

Project | Focus
--- | ---
${rows.map(([n,u,d])=>'['+n+']('+u+') | '+d).join('\n')}


## Ask Sriya AI

[Download the interactive profile](index.html) to ask Sriya about her work or draft a project idea. Open the downloaded HTML file in a browser.

![Spotify listening snapshot](assets/spotify.svg)

## Open source

**[${label}](https://github.com/pulls?q=${query})**

${links}

`
writeFileSync('assets/profile.svg',svg)
writeFileSync('README.md',md)
{
 const link=([n,u])=>'<a href="'+u+'">'+n+' ↗</a>'
 const template=read('layout.html').replace('src=""','src="data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')+'"')
 writeFileSync('index.html',template+`<style>article{display:grid;grid-template-columns:40% 60%;border-bottom:1px solid #30283d;padding:16px 0;align-items:center;overflow-wrap:anywhere}span{color:#c3b8d2}b{font:14px monospace;text-align:right;color:#bf96ff}@media(max-width:640px){article{display:block}span,b{display:block;text-align:left}}</style><section><small>01 / LATEST PROJECTS</small>${rows.map(r=>'<article>'+link(r)+'<span>'+r[2]+'</span></article>').join('')}</section><section><small>03 / OPEN SOURCE</small><h2>${label}</h2>${merged.map(link).join(' · ')}</section>`)
}
// Keep the last successful calendar if GitHub changes its calendar markup.
let summary="GitHub contributions"
try {
 const activity=get('https://github.com/users/oops-ai/contributions')
 const days=[...activity.matchAll(/component-(\d+)-(\d+)" data-level="([0-4])"/g)]
 if(days.length<360)throw Error('Calendar unavailable')
 const total=activity.match(/([0-9,]+)\s+contributions?\s+in the last year/)
 if(total)summary=total[1]+' contributions in the last year'
 const grid=days.map(([,y,x,v])=>'<rect rx="3" x="'+x*20+'" y="'+y*20+'" width="16" height="16" fill="'+['#241d35','#523478','#8651ba','#b47ff4','#ebceff'][v]+'"/>').join('')
 writeFileSync('assets/calendar.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1060 140">'+grid+'</svg>')
} catch(e){console.warn(e.message)}
const toolsAlt='A growing selection of tools — Python · JavaScript · TypeScript · React · Next.js · FastAPI · Ollama · Qwen · MCP · Pydantic · PostgreSQL · Git · GitHub Actions · pytest · SQLite · HTML5'
writeFileSync('README.md',md+'\n## Tools of My Trade\n\n!['+toolsAlt+'](assets/tools.svg)\n\n## Contribution activity\n\n**'+summary+'**\n\n![GitHub contribution calendar](assets/calendar.svg)\n\n')
writeFileSync('index.html',read('index.html')+'<section id="stack"><small>04 / Tools of My Trade</small><img style="margin-top:18px" alt="'+toolsAlt+'" src="data:image/svg+xml;base64,'+Buffer.from(read("assets/tools.svg")).toString("base64")+'"></section><section><small>05 / CONTRIBUTION ACTIVITY</small><h2>'+summary+'</h2><img alt="Contribution calendar" src="data:image/svg+xml;base64,'+Buffer.from(read('assets/calendar.svg')).toString('base64')+'"></section>')

const page=read('index.html').replace('<section><small>01','<section id="projects"><small>01').replace('<section><small>03 / OPEN','<section id="oss"><small>03 / OPEN')
const features=read('features.html').replace('SPOTIFY_SNAPSHOT','data:image/svg+xml;base64,'+Buffer.from(read('assets/spotify.svg')).toString('base64')).replace('PUBLIC_COUNT',String(prs.total_count))
const cut=features.indexOf('<section id="ask"')
const end=features.indexOf('<section id="pitch"')
const full=page.replace('<section id="oss">',features.slice(cut,end)+features.slice(0,cut)+'<section id="oss">')+features.slice(end)
writeFileSync('index.html',full)
if(process.argv.includes('--preview'))writeFileSync('../Preview.html',full)
