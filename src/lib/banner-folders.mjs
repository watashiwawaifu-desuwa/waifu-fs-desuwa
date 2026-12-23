// อ่านชื่อไฟล์เฉพาะตอนเริ่ม dev หรือ build ไม่อ่านดิสก์บน Cloudflare
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const images = /\.(png|webp|avif|jpe?g|gif)$/i;
const byName = (a, b) => a.localeCompare(b, 'en', {numeric:true});
const clean = name => !/^[._]/.test(name);
const folders = dir => readdirSync(dir,{withFileTypes:true})
  .filter(entry => entry.isDirectory() && clean(entry.name)).map(e => e.name).sort(byName);
const files = dir => readdirSync(dir,{withFileTypes:true})
  .filter(entry => entry.isFile() && clean(entry.name)).map(e => e.name).sort(byName);

function getPair(root, folder, sub) {
  if (!sub) return {};
  const options = files(join(root, folder, sub)).filter(name => images.test(name));
  const mobile = options.find(n => /^mobile\./i.test(n));
  const primary = options.filter(n => n !== mobile);
  const main = primary.find(n => /^main\./i.test(n)) ?? primary[0];
  if (primary.length > 1) console.warn('[banners]',folder,sub,'พบหลายรูป เลือก',main);
  const path = name => name ? [folder, sub, name].map(encodeURIComponent).join('/') : undefined;
  return { main:path(main ?? mobile), mobile: main ? path(mobile) : undefined };
}

function getSlug(dir, folder) {
  const link = files(dir).find(name => name.toLowerCase()==='link.txt');
  if (!link) {
    return folder.replace(/^\d+[\s._-]+/,'').trim().toLowerCase().replace(/[\s_]+/g,'-');
  }
  let line = readFileSync(join(dir,link),'utf8').trim().split(/\r?\n/)[0].trim();
  if (/^(www\.)?waifu-fs\.com\//i.test(line)) line='https://'+line;
  if (/^[a-z0-9-]+$/i.test(line)) return line;
  const target = new URL(line,'https://waifu-fs.com/');
  if (!['http:','https:'].includes(target.protocol) ||
      !['waifu-fs.com','www.waifu-fs.com','localhost','127.0.0.1'].includes(target.hostname)) return '';
  return decodeURIComponent(target.pathname.match(/^\/title\/([^/]+)\/?$/)?.[1] ?? '');
}

export function readBannerFolders(root=join(process.cwd(),'public','banners')) {
  if (!existsSync(root)) return [];
  const result = [];
  for (const folder of folders(root)) {
    try {
      const dir=join(root,folder);
      const children=folders(dir);
      const bg = getPair(root,folder,children.find(n=>/^(พื้นหลัง|background|bg)$/i.test(n)));
      if (!bg.main) continue; // จัดเตรียมโฟลเดอร์ไว้ล่วงหน้าได้
      const fg = getPair(root,folder,children.find(n=>/^(ตัวโมเดล|ตัวละคร|model|character)$/i.test(n)));
      const slug = getSlug(dir,folder);
      if (!slug || /[/?#\\]/.test(slug)) throw new Error('ตรวจชื่อโฟลเดอร์หรือ link.txt');
      result.push({slug,desktop:bg.main,mobile:bg.mobile,model:fg.main,modelMobile:fg.mobile,folder:true});
    } catch (error) {
      console.warn('[banners] ข้าม',folder,String(error));
    }
  }
  return result;
}