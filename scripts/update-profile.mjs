import fs from 'node:fs/promises';

function build(records,owner,today){
const projects=records.filter(x=>x.repo.name.toLowerCase()!==owner.toLowerCase()&&!x.repo.fork);
const all=records.filter(x=>!x.repo.fork);
const commits=new Map();let prs=0,issues=0,stars=0;
for(const {repo:r,commits:cs,issues:is} of all){stars+=r.stargazers_count||0;for(const c of cs)if(c.author?.login?.toLowerCase()===owner.toLowerCase())commits.set(c.sha,c.commit.author.date.slice(0,10));for(const i of is){if(i.user?.login?.toLowerCase()===owner.toLowerCase()){if(i.pull_request)prs++;else issues++;}}}
const days=[...new Set(commits.values())].sort();const dayMs=86400000;let longest=0,run=0,prev=null;
for(const d of days){const t=Date.parse(d);run=prev!==null&&t-prev===dayMs?run+1:1;longest=Math.max(longest,run);prev=t}
let current=0;let t=Date.parse(today);const daySet=new Set(days);const fmt=n=>new Date(n).toISOString().slice(0,10);if(!daySet.has(fmt(t)))t-=dayMs;while(daySet.has(fmt(t))){current++;t-=dayMs}
const langs={};for(const {repo:r} of projects){if(r.language)langs[r.language]=(langs[r.language]||0)+1;}
const ranked=Object.entries(langs).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&apos;");
const md=s=>String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replace(/[\r\n]+/g," ").replace(/[\\|[\]`*_]/g,c=>"\\"+c).trim().slice(0,280);
const known={
"neural-state-space-lab":["Neural State Space Lab","Python research software for neural trajectories, state-space modelling, simulated perturbation and recovery, with statistical controls."],
"neuro-multimodal-alignment":["Neuro Multimodal Alignment","RSA, CCA, Procrustes and time-resolved analysis for comparing paired neural representations with cross-validation and null controls."],
"neurosight-ai":["NEUROSIGHT AI","Experimental local webcam iris-tracking interface with baseline calibration, visualisation and quality assessment. Not a validated medical device."]
};
const order=Object.keys(known);projects.sort((a,b)=>{const ai=order.indexOf(a.repo.name),bi=order.indexOf(b.repo.name);return (ai<0?999:ai)-(bi<0?999:bi)||a.repo.name.localeCompare(b.repo.name)});
const table=["<!-- PROJECTS:START -->","| Project | Methods & research value |","| :--- | :--- |",...projects.map(({repo:r})=>{const k=known[r.name];return `| [**${md(k?k[0]:r.name)}**](https://github.com/${owner}/${encodeURIComponent(r.name)}) | ${md(k?k[1]:(r.description||"Public repository"))} |`}),"<!-- PROJECTS:END -->"].join("\n");
const files={};
for(const mode of ["dark","light"]){
const dark=mode==="dark",bg=dark?"#0d1117":"#ffffff",border=dark?"#30363d":"#d0d7de",fg=dark?"#e6edf3":"#1f2328",sub=dark?"#9eb4cc":"#57606a",blue=dark?"#58a6ff":"#0969da",orange=dark?"#ffa657":"#bc4c00",palette=["#3776ab","#3178c6","#0d9488","#a855f7","#eab308","#ef4444","#64748b"];
const svg=(w,h,content,title)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}"><rect x=".5" y=".5" width="${w-1}" height="${h-1}" rx="9" fill="${bg}" stroke="${border}"/><g font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Arial,sans-serif">${content}</g></svg>\n`;
const tx=(x,y,s,opt={})=>`<text x="${x}" y="${y}" fill="${opt.fill||fg}" font-size="${opt.size||15}" font-weight="${opt.weight||400}" text-anchor="${opt.anchor||"start"}">${esc(s)}</text>`;
const statRows=[["Stars received",stars],["Authored commits",commits.size],["Pull requests opened",prs],["Issues opened",issues],["Project repositories",projects.length]];
files[`assets/activity/stats-${mode}.svg`]=svg(380,235,tx(22,33,"GitHub Stats",{size:21,weight:600,fill:blue})+statRows.map(([k,v],i)=>`<circle cx="25" cy="${59+i*30}" r="3" fill="${blue}"/>`+tx(39,64+i*30,k,{fill:sub})+tx(350,64+i*30,String(v),{anchor:"end",weight:600})).join("")+tx(22,220,"Public owned repositories · default branches",{size:11,fill:sub}),"GitHub Stats");
const top=ranked.slice(0,5);if(ranked.length>5)top.push(["Other",ranked.slice(5).reduce((s,x)=>s+x[1],0)]);
const total=ranked.reduce((s,x)=>s+x[1],0);const circ=2*Math.PI*61;let offset=0;
let chart=`<circle cx="291" cy="124" r="61" fill="none" stroke="${border}" stroke-width="22"/>`;
top.forEach(([n,v],i)=>{const len=total?circ*v/total:0;chart+=`<circle cx="291" cy="124" r="61" fill="none" stroke="${palette[i]}" stroke-width="22" stroke-dasharray="${len} ${circ-len}" stroke-dashoffset="${-offset}" transform="rotate(-90 291 124)"/>`;offset+=len;});
const legends=top.map(([n,v],i)=>`<rect x="22" y="${52+i*24}" width="10" height="10" rx="2" fill="${palette[i]}"/>`+tx(38,62+i*24,`${n} (${v})`,{fill:sub,size:14})).join("");
files[`assets/activity/languages-${mode}.svg`]=svg(380,235,tx(22,33,"Top Languages by Repo",{size:21,weight:600,fill:blue})+chart+(legends||tx(22,70,"No languages reported",{fill:sub}))+tx(291,130,String(total),{size:23,anchor:"middle",weight:600})+tx(22,220,"Primary languages of public project repositories",{size:11,fill:sub}),"Top Languages by Repo");
files[`assets/activity/streak-${mode}.svg`]=svg(770,205,`<path d="M257 30V163M513 30V163" stroke="${border}"/>`+tx(128,88,String(commits.size),{size:37,weight:600,anchor:"middle"})+tx(128,124,"Total authored commits",{size:17,anchor:"middle"})+tx(128,148,days.length?`Since ${days[0]}`:"No commits",{size:12,fill:sub,anchor:"middle"})+`<circle cx="385" cy="76" r="45" fill="none" stroke="${orange}" stroke-width="5"/>`+tx(385,88,String(current),{size:36,weight:600,anchor:"middle"})+tx(385,143,"Current commit streak",{size:17,weight:600,fill:orange,anchor:"middle"})+tx(642,88,String(longest),{size:37,weight:600,anchor:"middle"})+tx(642,124,"Longest commit streak",{size:17,anchor:"middle"})+tx(642,148,"Consecutive days",{size:12,fill:sub,anchor:"middle"})+tx(385,187,"Public authored commits · UTC · excludes automated bot commits",{size:12,fill:sub,anchor:"middle"}),"Commit activity and streak");
}
return {files,table,summary:{commits:commits.size,projects:projects.length,stars,prs,issues,current,longest,days:days.length,langs}};
}

const owner=process.env.GITHUB_REPOSITORY_OWNER;
if(!owner)throw Error("GITHUB_REPOSITORY_OWNER is required");
const token=process.env.GH_TOKEN;
async function get(path){
  const headers={Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","User-Agent":"profile-activity"};
  let res=await fetch("https://api.github.com"+path,{headers:token?{...headers,Authorization:"Bearer "+token}:headers,signal:AbortSignal.timeout(30000)});
  if(token&&(res.status===403||res.status===404))res=await fetch("https://api.github.com"+path,{headers,signal:AbortSignal.timeout(30000)});
  if(res.status===409&&path.includes("/commits?")){const j=await res.json();if(/empty/i.test(j.message||""))return [];throw Error("GitHub API conflict: "+path);}
  if(!res.ok)throw Error("GitHub API "+res.status+": "+path);
  return res.json();
}
async function paged(path){
  const all=[];
  for(let p=1;p<=100;p++){
    const a=await get(path+(path.includes("?")?"&":"?")+"per_page=100&page="+p);
    if(!Array.isArray(a))throw Error("Invalid response: "+path);
    all.push(...a);if(a.length<100)return all;
  }
  throw Error("Pagination limit exceeded: "+path);
}
const repos=(await paged("/users/"+encodeURIComponent(owner)+"/repos?type=owner&sort=full_name")).filter(r=>!r.private&&!r.fork&&r.owner.login.toLowerCase()===owner.toLowerCase());
const records=[];
for(const r of repos){
  const p="/repos/"+r.full_name;
  records.push({repo:r,commits:await paged(p+"/commits?sha="+encodeURIComponent(r.default_branch)+"&author="+encodeURIComponent(owner)),issues:await paged(p+"/issues?state=all&creator="+encodeURIComponent(owner))});
}
const data=build(records,owner,new Date().toISOString().slice(0,10));
const marker=/<!-- PROJECTS:START -->[\s\S]*?<!-- PROJECTS:END -->/;
const readme=await fs.readFile("README.md","utf8");
if(!marker.test(readme))throw Error("Project markers missing; refusing to overwrite README");
await fs.mkdir("assets/activity",{recursive:true});
for(const [path,content] of Object.entries(data.files))await fs.writeFile(path,content);
await fs.writeFile("README.md",readme.replace(marker,()=>data.table));
console.log(JSON.stringify(data.summary));
