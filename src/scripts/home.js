import "../styles/swipe.css";
import "../styles/banner-layers.css";
import { shortCount, ranked, totalCount } from "../lib/counts.js";

// เปลี่ยนชื่อหัวข้อเหนือแถวการ์ดตรงนี้ได้ โดยไม่กระทบลำดับเรื่อง
const cardHeading = 'เรื่องแนะนำ';

const paths = {
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  heart: '<path fill="currentColor" stroke="none" d="M12 21 3.6 13C-2 6 6 .2 12 6 18 .2 26 6 20.4 13Z"/>',
  left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',
  search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  star:'<path fill="currentColor" stroke="none" d="M10 2q1 9 9 10-8 1-9 10-1-9-9-10 8-1 9-10M19 0q.4 4 4 5-3.6.5-4 5-.4-4.5-4-5 3.6-1 4-5"/>',
  up:'<path d="m5 12 7-7 7 7M12 5v14"/>'
};
const icon = key => '<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+paths[key]+'</svg>';
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const rotate = (idx, count) => ((idx % count) + count) % count;

export function mountHome(root, config) {
  const books = config.books.map(b => ({ ...b, weekly:null, total:null, hearts:null }));
  const bySlug = new Map(books.map(b => [b.slug,b]));
  const url = b => (config.preview ? 'https://waifu-fs.com' : '') + '/title/' + encodeURIComponent(b.slug) + '/';
  const link = b => 'href="'+url(b)+'" aria-label="'+esc(b.title)+'"'+(config.preview?' target="_blank" rel="noopener noreferrer"':'');
  const auto = matchMedia('(prefers-reduced-motion: reduce)');
  const manual = [...new Set(config.cards)].map(id=>bySlug.get(id)).filter(Boolean);
  const tabs = { latest:'มาใหม่', weekly:'ประจำสัปดาห์', total:'สูงสุด', hearts:'ผู้อ่านแนะนำ' };
  root.innerHTML = `
    <header id="top"><div class="wf-shell wf-head">
      <a class="wf-brand" href="#top">Waifu-<em>FS</em></a>
      <a class="wf-nav" href="#library">คลังนิยาย</a>
      <label class="wf-search">${icon('search')}<input type="search" placeholder="ค้นหาชื่อเรื่องหรือแท็ก" aria-label="ค้นหาชื่อเรื่องหรือแท็ก"></label>
    </div></header>
    <main>
      <section class="spot" aria-label="การ์ดนิยาย" hidden>
        <div class="wf-shell spot-head"><h2>${icon('star')}<span>${esc(cardHeading)}</span></h2></div>
        <div class="track"></div>
      </section>
      <section class="promo wf-shell" aria-label="แบนเนอร์นิยาย" hidden>
        <div class="slides"></div>
      </section>
      <section id="library" class="wf-shell">
        <div class="collection"><h2>นิยายแปล</h2>
          <div class="tabs" role="group" aria-label="เรียงตาม">${Object.entries(tabs).map(([k,name])=>'<button data-key="'+k+'">'+(k==='hearts'?icon('heart'):'')+name+'</button>').join('')}</div>
        </div>
        <p class="note" role="status"></p>
        <div class="grid"></div>
      </section>
    </main>
    <footer class="wf-shell"><span>© Waifu-FS</span><a href="#top">กลับด้านบน ${icon('up')}</a></footer>`;
  const $ = s => root.querySelector(s);

  // ใช้ Pointer Events ร่วมกันสำหรับเมาส์ นิ้ว และปากกา
  function carousel(section, seconds, show) {
    const rail=section.querySelector('.track');
    const area=rail || section.querySelector('.slides');
    let timer, count=0, index=0, paused=auto.matches, hover=false;
    let drag=null, blockUntil=0, transition=null;
    function schedule(){
      clearTimeout(timer);
      if(paused || hover || document.hidden || drag || count<2 || section.querySelector(':focus-visible')) return;
      timer=setTimeout(()=>go(index+1),Math.max(3,seconds||6)*1000);
    }
    function go(i,manualDrag=false){
      if(!count) return;
      if(!rail && !manualDrag)area.classList.toggle("wf-settled",false);
      index=rotate(i,count);
      show(index);
      schedule();
    }
    function finishMotion(){
      if(transition) transition();
    }
    function restore(g){
      if(rail){
        rail.style.transform='';
      }else{
        g.active.style.transform='';
        if(g.next){
          g.next.style.transform='';
          g.next.classList.toggle('wf-neighbor',false);
          g.next.hidden=true;
          g.next.removeAttribute('aria-hidden');
        }
        area.classList.toggle('wf-moving',false);
      }
    }
    function move(g,dx){
      if(count<2) return;
      const dir=dx<0?1:-1;
      g.dx=Math.max(-g.width,Math.min(g.width,dx));
      if(rail){
        // ถ้าเหลือแค่สองเรื่อง ให้เรื่องถัดไปอยู่ฝั่งที่กำลังลากมา
        if(count===2 && dir!==g.dir){
          const other=rail.children[1-index];
          other.style.transition='none';
          other.style.setProperty('--step',dir);
          void other.offsetWidth;
          other.style.transition='';
        }
        g.dir=dir;
        rail.style.transform='translateX('+g.dx+'px)';
        return;
      }
      if(dir!==g.dir){
        if(g.next)restore(g);
        g.dir=dir;
        g.next=area.children[rotate(index+dir,count)];
        area.classList.toggle('wf-moving',true);
        g.next.classList.toggle('wf-neighbor',true);
        g.next.setAttribute('aria-hidden','true');
        g.next.hidden=false;
      }
      g.active.style.transform='translateX('+g.dx+'px)';
      g.next.style.transform='translateX('+(g.dx+dir*g.width)+'px)';
    }
    function settle(g,advance){
      if(!g.moved || count<2){schedule();return;}
      const delta=advance?g.dir:0;
      const duration=auto.matches?0:advance?255:180;
      if(rail){
        restore(g);
        if(advance)go(index+delta);
        else schedule();
        if(duration && rail.animate){
          const a=rail.animate([{transform:'translateX('+g.dx+'px)'},{transform:'translateX(0)'}],
            {duration:advance?560:180,easing:'cubic-bezier(.23,.76,.3,1)'});
          const stop=()=>{a.cancel();transition=null;};
          transition=stop;
          a.onfinish=()=>{if(transition===stop)transition=null;};
        }
        return;
      }
      const animations=[];
      const complete=()=>{
        if(transition!==complete)return;
        transition=null;
        animations.forEach(a=>a.cancel());
        area.classList.toggle("wf-settled",true);
        restore(g);
        if(advance)go(index+delta,true);
        else schedule();
      };
      transition=complete;
      if(!duration || !g.active.animate || !g.next){complete();return;}
      const animate=(el,x)=>el.animate(
        [{transform:el.style.transform},{transform:'translateX('+x+'px)'}],
        {duration,easing:'cubic-bezier(.22,.72,.28,1)',fill:'forwards'});
      animations.push(animate(g.active,-delta*g.width),animate(g.next,(g.dir-delta)*g.width));
      animations[0].onfinish=complete;
      animations[0].oncancel=complete;
    }
    function end(e,cancelled=false){
      if(!drag || (e && drag.id!==e.pointerId))return;
      const g=drag;
      if(!cancelled && e)update(e);
      drag=null;
      area.classList.toggle('wf-dragging',false);
      if(g.target.hasPointerCapture?.(g.id))g.target.releasePointerCapture(g.id);
      if(g.moved || g.vertical)blockUntil=Date.now()+500;
      const distance=Math.abs(g.dx);
      const flick=e && e.timeStamp-g.start<280 && distance>=22;
      const far=distance>=Math.min(75,Math.max(30,g.width*.16));
      settle(g,!cancelled && g.moved && (far || flick));
    }
    function update(e){
      const g=drag;
      if(!g || g.id!==e.pointerId || g.vertical)return;
      const dx=e.clientX-g.x,dy=e.clientY-g.y;
      if(!g.moved){
        if(Math.max(Math.abs(dx),Math.abs(dy))<8)return;
        if(Math.abs(dx)<=Math.abs(dy)*1.15){g.vertical=true;return;}
        g.moved=true;
        if(count>1)area.classList.toggle('wf-dragging',true);
      }
      if(e.type==='pointermove' && e.cancelable)e.preventDefault();
      move(g,dx);
    }
    area.addEventListener('dragstart',e=>e.preventDefault());
    area.addEventListener('pointerdown',e=>{
      if(e.isPrimary===false){end(null,true);return;}
      if(e.button!==0 || drag || !count || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)return;
      finishMotion();
      blockUntil=0;
      const active=area.children[index];
      const width=rail?active.getBoundingClientRect().width:area.getBoundingClientRect().width;
      const target=e.target.closest('a') || area;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:e.timeStamp,dx:0,dir:0,
        moved:false,vertical:false,active,width:Math.max(1,width),target,next:null};
      // เก็บเหตุการณ์ไว้กับลิงก์เดิม ทำให้การแตะปกติยังเข้าเรื่องได้
      try { target.setPointerCapture(e.pointerId); } catch {}
      schedule();
    });
    area.addEventListener('pointermove',update);
    area.addEventListener('pointerup',e=>end(e));
    area.addEventListener('pointercancel',e=>end(e,true));
    area.addEventListener('lostpointercapture',e=>end(e,true));
    area.addEventListener('click',e=>{
      if(e.detail!==0 && Date.now()<blockUntil){
        e.preventDefault();e.stopPropagation();
      }
    },true);
    section.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;schedule();}});
    section.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hover=false;schedule();}});
    section.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))clearTimeout(timer);});
    section.addEventListener('focusout',()=>queueMicrotask(schedule));
    section.addEventListener('keydown',e=>{
      if(drag)return;
      if(e.key===' '){e.preventDefault();paused=!paused;schedule();}
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();finishMotion();go(index+(e.key==='ArrowLeft'?-1:1));
      }
    });
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){end(null,true);finishMotion();hover=false;}
      schedule();
    });
    window.addEventListener('blur',()=>{end(null,true);finishMotion();hover=false;schedule();});
    window.addEventListener('resize',()=>{end(null,true);finishMotion();});
    auto.addEventListener('change',()=>{paused=auto.matches;schedule();});
    return {go,reset(n){
      end(null,true);finishMotion();clearTimeout(timer);count=n;section.hidden=!count;
      if(count)go(0);
    }};
  }

  const track=$('.track');
  // ใช้ 10 อันดับเดียวกันทั้งแถวบนและแท็บประจำสัปดาห์ รวมเรื่องที่ยังไม่มีคลิก
  const weeklyMode = config.cardMode === 'weekly';
  const hiddenCards = new Set(config.hiddenWeeklyCards);
  let weeklyTop = books.slice(0, 10);
  let featured=[], signature='';
  const cards=carousel($('.spot'), config.cardSeconds, index=>{
    const n=featured.length;
    Array.from(track.children).forEach((a,i)=>{
      let distance=rotate(i-index+Math.floor(n/2),n)-Math.floor(n/2);
      if(n===2) distance=i-index;
      const prev=Number(a.style.getPropertyValue('--step'));
      const wrap=Math.abs(prev-distance)>1;
      if(wrap) a.style.transition='none';
      a.style.setProperty('--step',distance);
      a.dataset.side=String(Math.abs(distance));
      a.classList.toggle('center',!distance);
      a.tabIndex=distance===0 ? 0 : -1;
      a.setAttribute('aria-hidden',String(distance!==0));
      if(wrap) { void a.offsetWidth; a.style.transition=''; }
    });
  });
  function renderCards(hasRanking){
    const list = weeklyMode
      ? (hasRanking ? weeklyTop : manual).filter(b => !hiddenCards.has(b.slug))
      : manual;
    const token = JSON.stringify(list.map(b => b.slug));
    if(token===signature)return;
    signature=token;
    featured=list;
    track.innerHTML=list.map(b=>`<a ${link(b)} class="feature"><img src="${esc(b.cover)}" alt="${esc(b.title)}" draggable="false"></a>`).join('');
    cards.reset(list.length);
  }
  // จองพื้นที่ระหว่างโหลดยอด ป้องกันการโชว์เรื่องที่เลือกเองก่อนอันดับหนึ่ง
  let fallbackTimer;
  if (weeklyMode && books.length) {
    $('.spot').hidden = false;
    fallbackTimer = setTimeout(() => renderCards(false), 2500);
  } else {
    renderCards(false);
  }

  const slides=$('.slides');
  const promo=carousel($('.promo'),config.bannerSeconds,index=>{
    Array.from(slides.children).forEach((a,i)=>{
      a.hidden=i!==index;
    });
  });
  const art = f => '/banners/'+encodeURIComponent(f);
  function fallback(b, pct){
    return `<div class="poster"><img src="${esc(b.cover)}" alt="" style="object-position:50% ${Number(pct)||23}%"></div>`;
  }
  // รูปและลิงก์อยู่ใน public/banners/banners.txt
  async function loadPromos() {
    if (Array.isArray(config.promos)) {
      // รองรับหน้าเดิมระหว่างอัปเดตไฟล์
      return config.promos.filter(p => bySlug.has(p.slug));
    }
    const response = await fetch(config.promos, { cache: "no-cache" });
    if (!response.ok) throw new Error("โหลดรายการแบนเนอร์ไม่ได้ (" + response.status + ")");
    const rows = (await response.text()).split(/\r?\n/);
    const items = [];
    const validFile = name => /^[^/\\|]+\.(?:webp|png|jpe?g|avif|gif)$/i.test(name);
    rows.forEach((raw,i) => {
      const line = raw.trim();
      if (!line || line.startsWith("#")) return;
      try {
        const fields = line.split("|").map(v => v.trim());
        const [desktop, link, mobile] = fields;
        if (!validFile(desktop) || (mobile && !validFile(mobile)) || fields.length > 3)
          throw new Error("ตรวจชื่อไฟล์รูป");
        const address = /^(www\.)?waifu-fs\.com\//i.test(link) ? "https://" + link : link;
        const target = new URL(address, window.location.origin);
        const local = target.origin === window.location.origin;
        const official = ["waifu-fs.com","www.waifu-fs.com"].includes(target.hostname);
        const match = target.pathname.match(/^\/title\/([^/]+)\/?$/);
        if (!['http:', 'https:'].includes(target.protocol) || (!local && !official) || !match)
          throw new Error("ต้องใช้ลิงก์หน้าเรื่องของ Waifu-FS");
        const slug = decodeURIComponent(match[1]);
        if (!bySlug.has(slug)) throw new Error("ไม่พบเรื่องใน works.ts");
        items.push({ slug, desktop, mobile });
      } catch (error) {
        console.warn("banners.txt บรรทัด " + (i+1), error);
      }
    });
    return items;
  }

  // รายการจาก astro.config.mjs เตรียมไว้ตอนเริ่ม dev หรือ build
  const discovered = typeof __WAIFU_BANNERS__ === "undefined" ? [] : __WAIFU_BANNERS__;
  const layered = discovered.filter(p => {
    if (bySlug.has(p.slug)) return true;
    console.warn("[banners] ไม่พบเรื่องใน works.ts", p.slug);
    return false;
  });
  const newSlugs = new Set(layered.map(p=>p.slug));
  function displayPromos(legacy) {
    // แผ่นใหม่ขึ้นก่อน แผ่นเก่าของเรื่องเดียวกันจะถูกซ่อน
    const promos = [...layered, ...legacy.filter(p=>!newSlugs.has(p.slug))];
    slides.classList.toggle('has-folders',layered.length>0);
    slides.classList.toggle('has-model',layered.some(p=>p.model));
    for (const {slug,desktop,mobile,focus,folder,model,modelMobile} of promos) {
      const b=bySlug.get(slug);
      const a=document.createElement('a');
      a.href=url(b);
      a.setAttribute('aria-label',b.title);
      if (config.preview) {a.target='_blank';a.rel='noopener noreferrer';}
      if (folder) a.classList.toggle('folder-promo',true);
      // ชื่อไฟล์จากโฟลเดอร์เข้ารหัสทีละส่วนมาแล้ว
      const src = name => folder ? '/banners/'+name : art(name);
      function addImage(main,small,cutout) {
        const picture=document.createElement('picture');
        if (cutout) picture.classList.toggle('cutout',true);
        const img=document.createElement('img');
        img.alt=cutout ? '' : b.title;
        img.draggable=false;
        const hasSmall=small && main && small!==main;
        if (hasSmall) {
          const source=document.createElement('source');
          source.media='(max-width: 760px)';
          source.srcset=src(small);
          picture.append(source);
        }
        img.onerror=()=>{
          const source=picture.querySelector('source');
          if (source && img.currentSrc?.endsWith(src(small))) {
            source.remove();
            img.src=src(main);
            return;
          }
          img.onerror=null;
          if (cutout) picture.remove();
          else a.innerHTML=fallback(b,focus);
        };
        picture.append(img);
        a.append(picture);
        img.src=src(main || small);
      }
      if (desktop || mobile) {
        addImage(desktop,mobile,false);
        if (model) addImage(model,modelMobile,true);
      } else a.innerHTML=fallback(b,focus);
      slides.append(a);
    }
    promo.reset(promos.length);
  }
  loadPromos().then(displayPromos,error=>{
    console.warn("โหลดรายการแบนเนอร์เดิมไม่ได้",error);
    displayPromos([]);
  });

  let key='latest', search='', votes='loading', reads='loading';
  const grid=$('.grid'), info=$('.note');
  const tiles = new Map();
  for(const b of books){
    const wrap=document.createElement('div');
    wrap.innerHTML=`<a class="tile" ${link(b)}><img loading="lazy" src="${esc(b.cover)}" alt="${esc(b.title)}">
      <span class="number"></span><span class="state ${b.status==='จบแล้ว'?'done':''}">${esc(b.status)}</span>
      <span class="metrics"><span>${icon('eye')}<b></b></span><span>${icon('heart')}<b></b></span></span></a>`;
    const tile=wrap.firstElementChild;
    tiles.set(b.slug,tile);
  }
  function renderBooks(){
    const isWeek=key==='weekly';
    const state=key==='latest'?'ok':key==='hearts'?votes:reads;
    // รูปตาแสดงยอดรวมทุกแท็บ สัปดาห์ที่ยอดเท่ากัน (รวมถึง 0) ใช้ยอดรวมตัดสิน
    const all = isWeek ? weeklyTop : ranked(books,key);
    const list=all.filter(b=>[b.title,...b.tags].join(' ').toLowerCase().includes(search));
    root.querySelectorAll('[data-key]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.key===key)));
    let message='';
    if(state==='loading' && !list.length) message='กำลังโหลดอันดับ…';
    else if(state==='error') message=isWeek?'โหลดยอดสัปดาห์นี้ไม่สำเร็จ ลองรีเฟรชหน้าเว็บ':'โหลดอันดับไม่สำเร็จ ลองรีเฟรชหน้าเว็บ';
    else if(!list.length) message=search?'ไม่พบเรื่องที่ค้นหาในหมวดนี้':isWeek?'ยังไม่มียอดกดไปอ่านในสัปดาห์นี้':key==='hearts'?'ยังไม่มีผู้อ่านแนะนำเรื่อง':'ยังไม่มียอดกดไปอ่าน';
    info.textContent=message;
    info.hidden=!message;
    const visible=new Set();
    list.forEach((b,i)=>{
      const tile=tiles.get(b.slug), position=tile.querySelector('.number');
      const n=b.total;
      const [eyes,hearts]=tile.querySelectorAll('b');
      eyes.textContent=shortCount(n);hearts.textContent=shortCount(b.hearts);
      const stats='ยอดสะสม '+(n??'–')+' · หัวใจ '+(b.hearts??'–');
      tile.title=b.title+' · '+stats;
      const rank=key==='latest' || (isWeek && !(b.total>0)) ? '' : String(all.indexOf(b)+1);
      position.hidden=!rank;position.textContent=rank;
      tile.setAttribute('aria-label',(rank?'อันดับ '+rank+' ':'')+tile.title);
      visible.add(tile);
      if(grid.children[i]!==tile)grid.insertBefore(tile,grid.children[i]||null);
    });
    Array.from(grid.children).forEach(tile=>{if(!visible.has(tile))tile.remove();});
  }
  root.querySelectorAll('[data-key]').forEach(btn=>{
    btn.onclick=()=>{
      key=btn.dataset.key;
      if (key==='weekly' && weeklyMode) cards.go(0);
      renderBooks();
    };
  });
  $('.wf-search input').oninput=e=>{search=e.target.value.trim().toLowerCase();if(search)key='latest';renderBooks();};
  $('.wf-search input').onkeydown=e=>{if(e.key==='Enter')$('#library').scrollIntoView();};
  renderBooks();
  return {
    setReads(rows){
      if(!rows && reads==='ok')return;
      reads=rows?'ok':'error';
      const data=new Map((rows||[]).map(r=>[r.slug,r]));
      for(const b of books){
        const r=data.get(b.slug);
        b.weekly=rows?Number(r?.week_clicks??0):null;
        b.total=rows?totalCount(b.base,r?.all_clicks):null;
      }
      clearTimeout(fallbackTimer);
      if (rows) {
        weeklyTop = [...books].sort((a,b) => (b.weekly-a.weekly) || (b.total-a.total)).slice(0,10);
      }
      renderCards(!!rows);
      renderBooks();
    },
    setHearts(rows){
      if(!rows && votes==='ok')return;
      votes=rows?'ok':'error';
      const data=new Map((rows||[]).map(r=>[r.slug,Number(r.recommendations)]));
      for(const b of books)b.hearts=rows?(data.get(b.slug)??0):null;
      renderBooks();
    }
  };
}
