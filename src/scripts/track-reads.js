import { supabase } from "../lib/supabase";
import { totalCount, shortCount } from "../lib/counts.js";

const counter = document.querySelector("[data-read-slug]");
if (counter) {
  const { readSlug: slug, base } = counter.dataset;
  let version = 0;
  async function updateCount() {
    const current = ++version;
    try {
      const {data, error} = await supabase.rpc("waifu_read_totals");
      if (error || current !== version) return;
      const row = data?.find(r => r.slug === slug);
      const n = totalCount(base, row?.all_clicks);
      counter.querySelector("strong").textContent = shortCount(n);
      counter.title = "ยอดสะสม " + n.toLocaleString("th-TH") + " ครั้ง · กดไปอ่านหลังเปิดระบบ " + Number(row?.all_clicks ?? 0).toLocaleString("th-TH") + " ครั้ง";
    } catch {
      // ให้ลิงก์ใช้งานได้ตามเดิม แม้โหลดสถิติไม่ได้
    }
  }
  updateCount();
  window.addEventListener("pageshow",e=>{ if(e.persisted) updateCount(); });
  document.addEventListener("visibilitychange",()=>{ if(!document.hidden) updateCount(); });

  function track(event) {
    if (!event.isTrusted || event.defaultPrevented) return;
    if (event.type === "auxclick" && event.button !== 1) return;
    const platform = event.currentTarget.dataset.readPlatform;
    // ไม่รอการบันทึกก่อนเปิดแท็บอ่าน
    fetch("/api/reads",{
      method:"POST", keepalive:true,
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({slug,platform})
    }).then(response=>{
      if(response.ok) return updateCount();
      console.warn("บันทึกยอดกดไปอ่านไม่ได้",response.status);
    }).catch(()=>console.warn("ขาดการเชื่อมต่อขณะบันทึกยอดกดไปอ่าน"));
  }
  document.querySelectorAll("a[data-read-platform]").forEach(a=>{
    a.addEventListener("click",track);
    a.addEventListener("auxclick",track);
  });
}
