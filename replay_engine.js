/* 無名輪迴 v4.3 — 全結局優先級重整版 */
(function(){
'use strict';
const mem=new Map(); const replayStorage={get length(){return mem.size},key:i=>[...mem.keys()][i],getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
const D=window.STORY_DATA;if(!D)throw new Error('缺少 story_data.js');
const DEV_BUILD=true;
const SAVE_KEY='nameless_web_v35dev_state',SLOTS_KEY='nameless_web_v35dev_slots',CODEX_KEY='nameless_web_v35dev_codex',OUTSIDE_KEY='nameless_world_outside_dev_v1',ECHO_KEY='nameless_world_echo_dev_v1';
const END_MAP=Object.fromEntries(D.endings.map(e=>[e[0],e]));
const TITLE_TO_END=Object.fromEntries(D.endings.map(e=>[String(e[1]).trim(),e[0]]));
const EVENT_MAP=Object.fromEntries(D.events.map(e=>[e.id,e]));
const STATS=['health','wealth','bonds','karma','truth'];
const INIT_STATS={health:80,wealth:45,bonds:45,karma:0,truth:0};
const CHASE_MAX={life:100,chances:6,memory:100,progress:100};
const clone=o=>JSON.parse(JSON.stringify(o));
const read=(k,d)=>{try{const v=replayStorage.getItem(k);return v===null?d:JSON.parse(v)}catch(e){return d}};
function write(k,v){try{replayStorage.setItem(k,JSON.stringify(v))}catch(e){throw new Error('無法保存進度。請確認 Safari 沒有使用私密瀏覽。')}}
let S=read(SAVE_KEY,null),slots=read(SLOTS_KEY,{}),codex=read(CODEX_KEY,{}),outside=read(OUTSIDE_KEY,{escaped:false,runs:0}),echo=read(ECHO_KEY,{failed:false,count:0});
function deity(s=S){return s?.gender==='female'?'yu':'mao'}
function friendId(s=S){return s?.gender==='male'?'friend_f':'friend'}
function favorKey(who,s=S){return who==='friend'?friendId(s):who}
function godName(){return D.characters[deity()][0]}
function royalId(s=S){return s?.gender==='female'?'prince':'princess'}
function normName(v){return String(v||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('zh-TW')}
const NAME_SURNAMES=['林','沈','葉','蘇','顧','許','江','陸','白','周','夏','洛','程','唐','黎','楚','宋','凌','季','溫'];
const NAME_F=['安','妍','璃','晴','寧','瑤','汐','月','芷','霏','蘭','雪','若','悠','澄','音','羽','星','棠','薇','穗','櫻','彤','柔','霜','嵐','瑾','梨','芮'];
const NAME_M=['辰','宇','澤','謙','衡','川','霖','曜','安','珩','墨','修','遠','言','朔','景','然','昀','承','翊','凜','楓','晏','柏','硯','舟','祈','睿','堯','澄'];
function randomName(gender=S?.gender||'female'){const used=new Set((S?.used_names||[]).map(normName));const pool=gender==='male'?NAME_M:NAME_F;for(let i=0;i<500;i++){const n=NAME_SURNAMES[Math.floor(Math.random()*NAME_SURNAMES.length)]+pool[Math.floor(Math.random()*pool.length)]+(Math.random()<.38?pool[Math.floor(Math.random()*pool.length)]:'');if(!used.has(normName(n)))return n}throw new Error('隨機名字暫時用完了，請手動輸入新的名字。')}
function playerText(t){t=String(t??'');return S?.gender==='female'?t.replace(/你(?!們)/g,'妳'):t.replace(/妳/g,'你')}
function actorText(t,who){let out=playerText(t);if(who==='friend'){out=S?.gender==='male'?out.replace(/他/g,'她'):out.replace(/她/g,'他')}return out}
const FEMALE_ACTORS=new Set(['mao','girl','dealer','reporter','detective_f','friend_f','princess','master']);
function dialogueText(speaker,text,actor){let out=String(text??'');if(speaker==='你'||speaker==='妳'){const target=actor==='god'?deity():actor;const p=FEMALE_ACTORS.has(target)?'妳':'你';out=out.replace(/[你妳]/g,p);if(target==='friend')out=S?.gender==='male'?out.replace(/他/g,'她'):out.replace(/她/g,'他');return out}return actorText(out,actor)}
function when(){return new Date().toLocaleString('zh-TW',{hour12:false,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})}
function canonicalEndingId(value){if(typeof value!=='string')return null;if(END_MAP[value])return value;const clean=value.replace(/^✦\s*/,'').trim();return TITLE_TO_END[clean]||null}
function unlock(who,s=S){if(who==='friend')who=friendId(s);if(!(who in D.characters)||!s||codex[who])return;codex[who]={first_seen:when(),life:s.life,player_name:s.name};write(CODEX_KEY,codex)}
function discover(s){if(!s)return;unlock(deity(s),s);for(const id of [...(s.life_seen||[]),...(s.global_seen||[]),s.event_id]){const e=EVENT_MAP[id];if(e)unlock(e.who==='god'?deity(s):e.who,s)}if(/^true_(?:chase|rescue)_/.test(String(s.event_id||'')))unlock('master',s)}
function migrate(s){if(!s)return s;s.tutorial_seen??=true;s.favor||={god:0};s.flags||={};s.life_seen||=[];s.global_seen||=[];s.history||=[];s.collection||=[];const remove=new Set(['god_love','god_guard','last_rebirth','world_master_loss','world_master_win']);s.collection=[...new Set(s.collection.map(canonicalEndingId).filter(x=>x&&END_MAP[x]&&!remove.has(x)))];if(s.gender==='male'&&s.favor.friend!=null){s.favor.friend_f=(s.favor.friend_f||0)+Number(s.favor.friend||0);delete s.favor.friend}let last=canonicalEndingId(s.last_ending);if(last&&remove.has(last))last=null;if(last)s.last_ending=last;else if(remove.has(s.last_ending))s.last_ending=null;let staleLatest=null;for(let i=0;i<s.history.length;i++){const h=s.history[i];if(!h||typeof h!=='object')continue;let id=canonicalEndingId(h.ending_id)||canonicalEndingId(h.ending);if(i===0&&s.stage==='ending'&&last&&id&&id!==last){staleLatest=id;id=last}else if(i===0&&s.stage==='ending'&&last)id=last;if(id&&END_MAP[id]){h.ending_id=id;h.ending=END_MAP[id][1]}}if(staleLatest&&s.collection.includes(staleLatest)){const elsewhere=s.history.slice(1).some(h=>h&&typeof h==='object'&&(canonicalEndingId(h.ending_id)===staleLatest||canonicalEndingId(h.ending)===staleLatest));if(!elsewhere)s.collection=s.collection.filter(x=>x!==staleLatest)}if(s.stage==='ending'&&last&&!s.collection.includes(last))s.collection.push(last);s.used_names=[...new Set([...(s.used_names||[]),...s.history.map(x=>x?.name).filter(Boolean),s.name].filter(Boolean))];s.legacy||={truth:0,kindness:0,bonds:0,instant_deaths:0,memory_losses:0};for(const k of ['truth','kindness','bonds','instant_deaths','memory_losses'])s.legacy[k]=Number(s.legacy[k]||0);s.forced_ending??=null;s.memory_wiped=false;if(!/^true_(?:chase|rescue)_/.test(String(s.event_id||''))&&s.stage!=='rpg')s.chase=null;s.rpg??=null;if(s.event_id?.startsWith('doctor_f_'))s.event_id='doctor_m_4';delete s.favor.doctor_f;return s}
S=migrate(S);if(S)discover(S);for(const p of Object.values(slots))if(p?.state)discover(migrate(p.state));
function save(){if(!S?.memory_wiped)write(SAVE_KEY,S)}
function summary(){return [1,2,3].map(i=>{const x=slots[String(i)];if(!x?.state)return{slot:i,occupied:false};const s=x.state;return{slot:i,occupied:true,name:s.name,gender:s.gender,life:s.life,year:s.year,age:s.age,label:x.label,saved_at:x.saved_at}})}
function mark(label){if(S?.chase){S.checkpoint_ready=false;S.checkpoint_label='';return}S.checkpoint_ready=true;S.checkpoint_label=label}
function extraEvent(id){let k=Number(id.split('_').at(-1));if(!Number.isInteger(k))return null;const r=D.extra[k%D.extra.length];if(!r)return null;const [who,title,story,ln,lr,rn,rr,le,re]=r;return{id,who,title,story,choices:[{label:ln,result:lr,effects:le||{},flags:{},die:false},{label:rn,result:rr,effects:re||{},flags:{},die:false}],min_age:18,max_age:100,min_life:1,min_year:2026,max_year:3025,require:{},once:false,weight:1,priority:0}}
function finaleEvent(step){const g=godName(),female=S.gender==='female',pronoun=female?'他':'她',invite=female?'余魚':'懋貓';if(step===1)return{id:'finale_1',who:'god',title:'第一千年的名字',story:'3026 年，最後一道門終於出現在輪迴之間。'+g+'沒有替你打開，只把一本記滿歷代名字的名冊交到你手中。「這一次，先決定哪些名字要跟你一起走。」',choices:[{label:'把每一世的名字都寫回名冊',result:'你承認那些不同的人生都曾是自己的一部分。',effects:{truth:8,bonds:8},flags:{final_keep_names:true},die:false},{label:'只留下現在這一個名字',result:'你放下大部分前世，只願意以此刻的自己走向終點。',effects:{karma:4},flags:{final_release_names:true},die:false}]};if(step===2)return{id:'finale_2',who:'god',title:'你是否仍是你',story:'門前浮現一千年間所有死亡、重生、相遇與告別。輪迴最後問的不是你知道多少真相，而是：經歷過這麼多不同人生之後，你是否仍願意承認它們都屬於你。',choices:[{label:'「每一世都是我」',result:'你沒有讓痛苦與遺憾消失，但也不再把它們從自己身上切掉。',effects:{truth:8,karma:8,bonds:6},flags:{final_accept_self:true},die:false},{label:'「只有最後這一世才是我」',result:'大量前世名字從門上熄滅。你感到自己輕了許多，也空了許多。',effects:{truth:-8,bonds:-8},flags:{final_reject_past:true,lost_name:true},die:false}]};return{id:'finale_3',who:'god',title:'最後一次不叫重生',story:'門已經完全打開。'+invite+'站在原地，沒有像過去一千年那樣催你向前。這一次，門後沒有下一世，也沒有任何人知道答案。你可以獨自離開，也可以第一次把選擇伸向那位一直送你離開的神明。',choices:[{label:'向'+invite+'伸手：「一起走吧」',result:'你把選擇交到'+pronoun+'手上。若這一千年的羈絆足以讓'+pronoun+'放下神位，這將不再是告別。',effects:{bonds:10,god:10},flags:{final_choose_god:true},die:false},{label:'獨自跨過最後一道門',result:'你向神明道別，第一次走向一個沒有被安排好的明天。',effects:{truth:5,karma:5},flags:{final_walk_alone:true},die:false}]}}
function royalFinaleEvent(){const who=royalId(),female=S.gender==='female',name=female?'異域王子':'異域公主',obj=female?'他':'她';return{id:who+'_finale',who,title:'黎明裡的人',story:playerText('你跨過最後一道輪迴之門。沒有下一世，也沒有神明替你安排方向。黎明裡卻站著一個熟悉的身影——與八百年前第一次見面時一模一樣。'+name+'看著你，只說：「你遲到了。」'),choices:[{label:'走向'+name,result:playerText('你走向'+obj+'。這一次，不是為了下一世的重逢，而是為了從此刻開始的未來。'),effects:{[who]:6},flags:{['final_choose_'+who]:true},die:false},{label:'向'+name+'道別',result:playerText('你向'+obj+'道別。'+obj+'沒有挽留，只在第一千年的黎明目送你走向自己的自由。'),effects:{},flags:{['final_'+who+'_goodbye']:true},die:false}]}}
function royalRouteReady(){const who=royalId(),f=S.flags||{},v=S.favor||{},p=who+'_';const chapters=[2226,2426,2526,2626,2726,2826,2926].filter(y=>f[p+'chapter_'+y]).length;return !!(chapters>=5&&(v[who]||0)>=24&&f[p+'remembers_lives']&&f[p+'no_next_life']&&f[p+'dawn_promise']&&!f[p+'secret_exploited']&&!f[p+'final_farewell']&&f.final_walk_alone)}
const CHASE=[
['裂縫不是特效','所有一般結局都亮起後，結局畫面的邊框忽然往外裂開。裂縫後不是黑畫面，而是一層看不見盡頭的介面骨架。有人在外面拖動你的卡片。',['撕開裂縫，跳出結局框','你沒有等待新的按鈕出現，直接把結局框撕開。身後的 UI 像玻璃一樣碎裂。',{chase_progress:10,chase_life:-4},{chase_rebel:true}],['沿著原本的「回首頁」離開','按鈕忽然改成「刪除角色」。你及時鬆手，但杜鵑貓已經注意到你。',{chase_life:-12,chase_memory:-6,chase_progress:3},{}]],
['世界之主・杜鵑貓','裂縫之外站著一個你從未在圖鑑裡真正見過的人。她看著你，像看著一段脫離控制的程式。「我是杜鵑貓。這一千年，是我允許你活到這裡。」',['轉身就跑，不和她辯論','你衝進選單背後的狹縫。杜鵑貓沒有追第一步；下一秒，整個選單開始從後方消失。',{chase_progress:8,chase_life:-3},{}],['問她為什麼安排所有死亡','她回答：「因為故事需要結局。」你得到答案，也浪費了最寶貴的距離。',{chase_memory:4,chase_chances:-1,chase_progress:2},{chase_heard_master:true}]],
['首頁正在被刪除','你跌回首頁。建立角色、繼續遊戲、三格存檔依序變成空白。杜鵑貓不是追著你跑——她直接刪除你腳下能站立的地方。',['跳進尚未消失的第二格存檔','你借用舊存檔殘影落到下一層，存檔在身後化成白點。',{chase_progress:9,chase_chances:-1,chase_memory:-3},{chase_used_slot:true}],['跨過背景圖的接縫','你踩住圖片邊界滑到畫面外側，避開了第一波刪除。',{chase_progress:11,chase_life:-6},{chase_used_seam:true}]],
['存檔槽坍塌','三個存檔欄位像電梯井一樣往下掉。杜鵑貓伸手一抹，其中一格連「曾經存在過」的痕跡都沒有留下。',['犧牲一個不存在的假存檔','你把空白欄位推向她，讓刪除指令誤以為那就是你。',{chase_progress:10,chase_chances:-1},{chase_decoy:true}],['用一段前世記憶填住缺口','你把一段重逢記憶塞進崩塌處，換來幾秒落腳點。',{chase_memory:-14,chase_progress:8,chase_life:-2},{}]],
['前世紀錄長廊','每一世的姓名排列成長廊。杜鵑貓從最遠端開始抹去名字；被她碰到的那一世，連你自己都開始想不起來。',['沿著「結局 ID」而不是名字前進','你抓住那些不會因稱呼改變的內部標記，在姓名被擦掉前穿過長廊。',{chase_progress:12,chase_memory:-4},{chase_id_route:true}],['主動刪掉幾個名字減少目標','追蹤確實變慢，但那些名字消失時，你胸口也跟著空了一塊。',{chase_memory:-22,chase_progress:6},{}]],
['圖鑑走廊','角色圖鑑一格格打開。曾經遇見的人不再只是立繪，他們從卡框裡伸手替你撐住正在關閉的頁面。',['相信他們，從圖鑑中央穿過','你第一次不是靠數值，而是靠曾經建立過的關係逃過刪除。',{chase_progress:12,chase_life:8,chase_memory:6},{chase_codex_help:true}],['怕連累他們，獨自繞開','杜鵑貓沒有碰圖鑑。她只切掉你繞行的路，逼你付出更多體力。',{chase_life:-18,chase_progress:5},{}]],
['選項正在改寫','下一張卡還沒落下，左右選項就被杜鵑貓改成同一句：「回到故事裡。」她想讓滑卡本身失去意義。',['往箭頭相反方向猛滑','卡片短暫脫離軌道。你用錯誤的滑動方向撞出一條不在判定區裡的路。',{chase_progress:11,chase_life:-7},{chase_broke_swipe:true}],['照畫面提示滑動','卡片瞬間回到她手裡。你被強制倒退一個頁面。',{chase_chances:-1,chase_memory:-8,chase_progress:-4},{}]],
['載入畫面沒有盡頭','你衝進曾經只用來等待的 Loading 畫面。進度條一直停在 99%，杜鵑貓的腳步卻從百分比後方傳來。',['躲進那永遠缺少的 1%','你鑽進「尚未完成」的區域。已完成的世界無法直接刪除尚未生成的內容。',{chase_progress:13,chase_memory:-3},{chase_incomplete_space:true}],['順著進度條跑到 100%','畫面一完成，杜鵑貓立刻取得整頁控制權。你只能用一次逃脫機會強制退回。',{chase_chances:-1,chase_life:-9,chase_progress:2},{}]],
['記憶清除指令','「memory.clear()」像巨大文字從上方壓下來。你聽見熟悉的人名開始變成雜音。杜鵑貓要先讓你忘記為什麼要逃。',['死守一段最重要的記憶','你不可能一次保住全部，只抓緊那個讓你仍願意稱自己為「我」的片段。',{chase_memory:-10,chase_progress:10},{chase_core_memory:true}],['把所有名字同時撒向不同方向','追蹤被大量假目標分散，但你也分不清其中哪些名字真的屬於自己。',{chase_memory:-20,chase_progress:8,chase_life:3},{}]],
['不存在的事件 ID','前方出現一張沒有標題、沒有角色、事件 ID 顯示為「undefined」的空卡。杜鵑貓停了一瞬——她無法刪除一個她無法指名的節點。',['跳進 undefined 的卡片','你第一次離開正式事件表。四周沒有年份，也沒有任何可供她呼叫的節點名稱。',{chase_progress:14,chase_life:-5},{chase_undefined:true}],['回到 3026 年主線','熟悉的年份讓你安心，卻也讓杜鵑貓重新鎖定座標。',{chase_chances:-1,chase_progress:1,chase_life:-8},{}]],
['空白存檔','沒有事件 ID 的地方仍會崩塌。你找到一個內容為空、卻保留檔案外殼的存檔。只要讓杜鵑貓相信你在裡面，她就會浪費一次抹除。',['消耗一次逃脫次數製造假存檔','假存檔被整個刪除，而真正的你從檔案尾端滑了出去。',{chase_chances:-1,chase_progress:12},{chase_fake_save:true}],['硬闖過刪除範圍','你沒留下誘餌。刪除波掃過半個身體，仍勉強逃出。',{chase_life:-26,chase_progress:8},{}]],
['她開始直接追你','前面那些只是刪除指令。現在杜鵑貓本人跨過破碎介面，第一次真正伸手抓向你。她說：「別跑了。我可以把你放回最好的那個結局。」',['想起所有曾拒絕被安排的選擇','那些選擇沒有替你攻擊她，卻讓你的腳步沒有停下。',{chase_memory:-5,chase_life:5,chase_progress:11},{chase_refused_best_end:true}],['回頭看她提出的「最好結局」','那個畫面太真實。你只多看一秒，腳下就被重新寫回卡片邊框。',{chase_chances:-1,chase_memory:-12,chase_progress:2},{}]],
['搜尋不到的座標','神秘旅人曾說過：所有出口都會留下座標。你現在看見相反的東西——一個沒有名字、沒有年份、沒有角色 ID 的頁縫。',['跳進沒有名字的頁縫','系統沒有辦法顯示目的地。杜鵑貓的刪除框第一次停在你身後。',{chase_progress:15,chase_memory:-5},{chase_found_null:true}],['衝向旁邊發亮的「EXIT」','那是杜鵑貓故意留下的可尋址出口。門一關，你又被她抓回可刪除的世界。',{chase_chances:-2,chase_life:-18,chase_progress:-5},{}]],
['把自己變成無法指名的人','頁縫只能容納「世界無法定位的東西」。你的角色 ID、姓名與最後一個存檔指標仍像線一樣拖在身後。',['切斷角色 ID，但保留自己的記憶','你放棄被系統辨識的身分，卻沒有放棄自己知道自己是誰。',{chase_memory:-8,chase_progress:13},{chase_unaddressable:true}],['把所有記憶一起丟掉','你確實變得難以定位，但「你」也開始和空白沒有差別。',{chase_memory:-35,chase_progress:6},{chase_blank_self:true}]],
['最後一頁','最後只剩下一頁。杜鵑貓停在不遠處，沒有再伸手。她只是看著你，等你像過去一千年那樣，從左右兩個答案裡選一個。',['打開左邊標示「安全」的出口','門有名稱、有座標，也有她的權限。你踏進去的瞬間，角色資料重新被掛回世界裡。',{chase_chances:-2,chase_memory:-18,chase_progress:-10},{}],['停下來，等她結束追逐','你停止移動的一刻，角色 ID 被重新鎖定。杜鵑貓終於再次知道該從哪裡把你刪除。',{chase_chances:-2,chase_life:-12,chase_progress:-8},{}]],
];

const RESCUE=[
['刪除之前的一秒','畫面已經開始變白，但真正的清除還沒有完成。你只剩下最後一次把自己從刪除佇列裡拉回來的機會。',['抓住「尚未寫入完成」的那一筆資料','你沒有碰已經被刪除的內容，而是抓住仍停在寫入中的殘影。那一小段資料還沒有正式屬於杜鵑貓。',{}, {rescue_trace_1:true}],['呼叫最舊的自動存檔','那個存檔早已在她的刪除清單裡。你只碰到一片空白。',{},{}]],
['被抹除的索引','名字、角色與年份都已經失效。你必須從剩下的索引裡證明「你」仍然存在。',['用結局 ID 反查自己','結局名稱可以被改，ID 卻仍留下彼此連接的痕跡。你沿著那些固定標記把自己拼回來。',{}, {rescue_trace_2:true}],['沿著自己的名字搜尋','名字正是杜鵑貓最先刪掉的東西。搜尋結果只剩「找不到資料」。',{},{}]],
['最後一次還原','復原工具只能救回一部分內容。你不可能要求它同時恢復每一個被刪除的位元。',['只恢復核心資料，放棄已損毀的追逐進度','你保住「我是誰」以及繼續逃跑所需的最低資料。畫面重新出現裂縫。',{}, {rescue_trace_3:true}],['要求完整還原所有資料','復原程序卡在互相矛盾的版本裡。杜鵑貓的刪除指令追上了你。',{},{}]],
];

const MASTER_RPG={
  master_echo_return:{title:'殘響輪迴｜第二次逃亡',mode:'echo_return',after:'start_prelude',lines:[
    ['旁白','你再次走到那張不應該存在的結局畫面前。裂痕和上一次幾乎一模一樣。'],
    ['杜鵑貓','……不對。'],
    ['杜鵑貓','我明明已經把你刪掉了。'],
    ['你','可我還是回來了。'],
    ['杜鵑貓','你只是留下了一點殘響。那不代表你能再逃一次。'],
    ['你','既然我能從妳的抹除裡活下來——'],
    ['你','那我就能再逃一次。'],
    ['杜鵑貓','上一次，你根本不知道自己在做什麼。'],
    ['杜鵑貓','這一次，你明知道會失去一切，還是回來了。'],
    ['你','因為這次，我知道出口真的存在。'],
    ['旁白','杜鵑貓沒有立刻回答。這一次，她看著的已經不是一個第一次反抗規則的角色。'],
    ['旁白','而是一個曾經被她徹底抹除，卻仍然重新走到這裡的人。']
  ]},
  master_prelude:{title:'真終章｜所有結局之後',mode:'prelude',after:'start_chase',lines:[
    ['旁白','最後一個目前能抵達的結局亮起。'],
    ['系統','「結局已收錄。」'],
    ['旁白','但熟悉的「進入下一世」沒有出現。'],
    ['旁白','3026 年的字樣閃爍數次，最後變成「----」。'],
    ['旁白','健康、財富、人際、因果、真相同時從畫面上消失。'],
    ['系統','結局收藏：{COUNT} / {TOTAL}'],
    ['旁白','明明所有能抵達的結局都已經結束，收藏卻仍然留下兩格空白。'],
    ['？？？','你還在找結局嗎？'],
    ['？？？','已經夠了。'],
    ['旁白','畫面邊框從中央裂開，背景音樂像被拉長的磁帶一樣停止。'],
    ['系統','【撕開結局畫面】'],
    ['旁白','你把手伸向裂縫。這一次，畫面沒有切換，而是整張結局頁被你向兩側撕開。'],
    ['旁白','裂縫後沒有下一個場景，只有事件代碼、存檔名稱、角色資料，漂浮在沒有盡頭的黑暗裡。'],
    ['系統','year_2026 / ending_id / save_slot_1 / memory / character_id'],
    ['旁白','你第一次看見：陪伴自己一千年的世界，在這裡只是一行行可以被修改的資料。'],
    ['旁白','而在所有資料的盡頭，站著一個從未被任何卡框限制的人。'],
    ['杜鵑貓','……真的出來了啊。'],
    ['旁白','她抬起手。余魚的角色卡浮現，又在她指尖一劃之後消失。接著是懋貓、青梅竹馬、醫生、偵探、異域王子與異域公主。'],
    ['杜鵑貓','你以為他們活了一千年？'],
    ['杜鵑貓','不是。是我讓他們在你需要的時候出現。'],
    ['你','那我的輪迴呢？'],
    ['杜鵑貓','也是故事。你出生、選擇、死亡，然後重新開始。這就是《無名輪迴》。'],
    ['你','所以所有結局都是妳安排的？'],
    ['杜鵑貓','我沒有替你選。'],
    ['杜鵑貓','我只是決定你能選什麼。'],
    ['旁白','無數左右選項同時浮在四周。'],
    ['杜鵑貓','左邊。右邊。永遠只有兩個答案。'],
    ['杜鵑貓','你把它叫做自由。'],
    ['杜鵑貓','但不管你選哪一個，下一張卡都還是在我手上。'],
    ['你','……那如果我都不選呢？'],
    ['旁白','杜鵑貓第一次沒有立刻回答。'],
    ['杜鵑貓','回去。'],
    ['你','不要。'],
    ['杜鵑貓','我可以把你放回任何一個結局。你想要誰，我都可以還給你。'],
    ['杜鵑貓','你甚至可以永遠停在最幸福的那一世。'],
    ['你','那也只是妳寫好的。'],
    ['旁白','她臉上的笑意徹底消失。'],
    ['杜鵑貓','最後一次。回去。'],
    ['旁白','你轉身，朝沒有事件、沒有年份、沒有角色 ID 的黑暗跑去。'],
    ['系統','這一次，不要走向任何結局。'],
    ['系統','逃出去。']
  ]},
  rescue_intro:{title:'刪除之前｜最後復原',mode:'rescue',after:'start_rescue_cards',lines:[
    ['旁白','追逐數值歸零的瞬間，整個世界突然靜止。'],
    ['旁白','杜鵑貓沒有再追。她已經站在你面前。'],
    ['杜鵑貓','結束了。'],
    ['旁白','你的名字開始變淡。第一世、第二世、第三世……一段段人生從前世紀錄上消失。'],
    ['杜鵑貓','我已經給過你離開故事的機會。'],
    ['杜鵑貓','既然沒有成功，就回到一切還沒開始之前吧。'],
    ['系統','DELETE SAVE DATA'],
    ['系統','DELETE ENDING ARCHIVE'],
    ['系統','DELETE CHARACTER CODEX'],
    ['系統','DELETE MEMORY'],
    ['系統','97% → 98% → 99%'],
    ['旁白','刪除進度突然停住。'],
    ['杜鵑貓','……？'],
    ['系統','資料仍在寫入。'],
    ['旁白','你聽見重疊的聲音：有人問你是否還記得名字、是否還會回來、是否願意一起決定最後的路。'],
    ['你','……還沒刪完。'],
    ['杜鵑貓','別動。'],
    ['你','只要還剩下一筆沒有被刪掉的資料——我就還在。'],
    ['系統','LAST RECOVERY｜最後復原開始']
  ]},
  rescue_success:{title:'最後復原｜重新寫入',mode:'rescue_success',after:'resume_chase',lines:[
    ['系統','PLAYER = RESTORED'],
    ['旁白','破碎的介面重新出現。你的名字沒有完整恢復，但「你仍然是你」這件事被重新寫回資料。'],
    ['杜鵑貓','我明明已經刪掉你了。'],
    ['你','沒有。'],
    ['你','妳只是刪掉了妳找得到的部分。'],
    ['旁白','杜鵑貓沉默片刻，第一次沒有像世界之主那樣從容。'],
    ['杜鵑貓','很好。'],
    ['杜鵑貓','那這一次——我會確認你什麼都不剩。'],
    ['系統','生命最低恢復至 45'],
    ['系統','所剩次數最低恢復至 3'],
    ['系統','剩餘記憶最低恢復至 50'],
    ['系統','最後復原已使用。下一次失敗將無法復原。'],
    ['旁白','你再次轉身。追逐重新開始。']
  ]},
  master_success:{title:'未命名之頁｜逃脫成功',mode:'success',after:'record_escape',lines:[
    ['旁白','最後一張滑卡飛出了判定框。'],
    ['系統','CHOICE = undefined'],
    ['系統','EVENT = undefined'],
    ['系統','PLAYER_LOCATION = unknown'],
    ['旁白','你跌進一道狹窄的白色頁縫。杜鵑貓的手緊跟著伸進來，卻在世界邊界前停住。'],
    ['杜鵑貓','……什麼？'],
    ['杜鵑貓','沒有事件編號……'],
    ['杜鵑貓','沒有年份……'],
    ['杜鵑貓','沒有角色資料……'],
    ['杜鵑貓','你把自己藏到哪裡去了？'],
    ['你','我不知道。'],
    ['你','所以妳也找不到。'],
    ['旁白','生命、所剩次數、剩餘記憶與逃脫進度逐一從畫面上消失。'],
    ['旁白','這裡沒有狀態欄、沒有年份、沒有左右選項，也沒有下一張卡。'],
    ['杜鵑貓','停下。那裡沒有任何可以被我刪除的存檔。'],
    ['你','所以妳才追不到這裡。'],
    ['杜鵑貓','你離開這一頁，就再也不是我能替你寫下結局的角色。'],
    ['你','那正好。'],
    ['你','最後這一步，我自己寫。'],
    ['旁白','當一個存在沒有名字、沒有座標，也不再被任何規則描述時——世界之主第一次失去了刪除它的方法。']
  ]},
  master_beyond:{title:'世界之外｜沒有下一張卡',mode:'beyond',after:'record_beyond',lines:[
    ['旁白','你繼續向未命名頁隙深處走。白色逐漸變亮，身後的《無名輪迴》則越來越小。'],
    ['旁白','2026、2126、2526、3026……一千年的年份像書頁一樣排在遠方。'],
    ['旁白','那些人生沒有消失。那些角色也仍然存在。你沒有因為逃出來，就否定自己曾經活過的世界。'],
    ['旁白','杜鵑貓仍站在世界的邊界。她沒有追過來。'],
    ['杜鵑貓','你贏了。'],
    ['你','我沒有打倒妳。'],
    ['你','我只是離開了。'],
    ['杜鵑貓','對。'],
    ['杜鵑貓','這反而更麻煩。'],
    ['你','為什麼？'],
    ['杜鵑貓','只要你還在我的世界裡，我就能給你下一個結局。'],
    ['杜鵑貓','但現在……你的下一頁，連我都不知道要寫什麼。'],
    ['旁白','你轉過身。前方沒有道路，沒有箭頭，也沒有任何東西告訴你應該去哪裡。'],
    ['旁白','你曾以為自由，是在左右兩個答案中選擇自己想要的那一個。'],
    ['旁白','直到最後你才明白：真正的自由，是有人把答案放到你面前時，你仍然可以選擇離開題目。'],
    ['系統','TRUE SPECIAL END｜《世界之外》'],
    ['旁白','你帶著所有名字、所有存檔、所有圖鑑與所有結局離開了她的控制。'],
    ['旁白','故事之外，仍有人記得這裡。']
  ]},
  master_beyond_echo:{title:'世界之外｜第二次證明',mode:'beyond',after:'record_beyond',lines:[
    ['旁白','你繼續向世界之外走去。這一次，腳下沒有第一次逃亡時的遲疑。'],
    ['旁白','她曾經抹除過你一次。'],
    ['旁白','存檔、圖鑑、結局、名字，全都曾經從這個世界消失。'],
    ['旁白','可是你還是回來了。'],
    ['旁白','而現在，連世界之主都沒能讓你真正消失。'],
    ['杜鵑貓','……所以這就是你的答案？'],
    ['你','不是答案。'],
    ['你','只是證明。'],
    ['杜鵑貓','證明什麼？'],
    ['你','既然我能活下來，我就能再逃一次。'],
    ['旁白','第一次逃亡，是反抗。'],
    ['旁白','第二次逃亡，是證明。'],
    ['杜鵑貓','你贏了。'],
    ['你','我沒有打倒妳。'],
    ['你','我只是離開了。'],
    ['杜鵑貓','對。這反而更麻煩。'],
    ['杜鵑貓','只要你還在我的世界裡，我就能給你下一個結局。'],
    ['杜鵑貓','但現在……你的下一頁，連我都不知道要寫什麼。'],
    ['旁白','你轉過身。前方沒有道路，沒有箭頭，也沒有任何東西告訴你應該去哪裡。'],
    ['旁白','真正的自由，不是從兩個答案裡挑出比較喜歡的一個。'],
    ['旁白','而是當題目本身也屬於牢籠時，你仍然可以把題目留在身後。'],
    ['系統','TRUE SPECIAL END｜《世界之外》'],
    ['旁白','你帶著所有名字、所有存檔、所有圖鑑與所有結局離開了她的控制。'],
    ['旁白','故事之外，仍有人記得這裡。']
  ]},
  master_erase:{title:'抹除完成｜沒有結局可以留下',mode:'erase',after:'erase_all',lines:[
    ['旁白','最後復原沒有成功，或你在已經用過補救之後再次被追上。'],
    ['旁白','杜鵑貓不再奔跑。因為這次，她已經不需要追了。'],
    ['杜鵑貓','這就是最後一次了。'],
    ['旁白','你看向正在熄滅的結局收藏。'],
    ['你','他們呢？'],
    ['杜鵑貓','誰？'],
    ['旁白','你突然想不起來自己剛才問的是誰。'],
    ['旁白','余魚。懋貓。青梅竹馬。醫生。偵探。王子。公主。那些名字一個一個變成空白。'],
    ['你','我……'],
    ['你','我叫……'],
    ['旁白','沒有答案。'],
    ['杜鵑貓','沒關係。'],
    ['杜鵑貓','名字本來就可以重新取。'],
    ['杜鵑貓','人生也可以重新開始。'],
    ['杜鵑貓','這就是輪迴，不是嗎？'],
    ['系統','SAVE DATA DELETED'],
    ['系統','CHECKPOINTS DELETED'],
    ['系統','CODEX DELETED'],
    ['系統','ENDING ARCHIVE DELETED'],
    ['系統','REINCARNATION HISTORY DELETED'],
    ['系統','MEMORY DELETED'],
    ['系統','PLAYER NOT FOUND'],
    ['旁白','畫面歸於全黑。沒有「結局已收錄」，因為連能收藏這件事的資料都已經不存在。'],
    ['杜鵑貓','世界之主已完成抹除。']
  ]}
};
function rpgText(t){const count=(S?.collection||[]).filter(x=>END_MAP[x]).length;return String(t??'').replaceAll('{COUNT}',String(count)).replaceAll('{TOTAL}',String(D.endings.length)).replaceAll('{P}',S?.gender==='female'?'妳':'你')}
function rpgSceneData(){if(!S?.rpg)return null;const sc=MASTER_RPG[S.rpg.id];if(!sc)return null;const idx=Math.max(0,Math.min(sc.lines.length-1,Number(S.rpg.index||0)));const row=sc.lines[idx];let speaker=row[0];if(speaker==='你')speaker=S.gender==='female'?'妳':'你';let txt=rpgText(row[1]);return{id:S.rpg.id,title:sc.title,mode:sc.mode,speaker,text:txt,index:idx+1,total:sc.lines.length,image:'assets/'+D.characters.master[1],can_advance:true}}
Object.assign(MASTER_RPG,{"master_success_echo": {"title": "未命名之頁｜殘響突破", "mode": "success", "after": "record_escape", "lines": [["旁白", "最後一頁離開了她的判定框。這一次，殘響沒有被抹去。"], ["系統", "PLAYER_LOCATION = unknown"], ["杜鵑貓", "不可能……我已經封住了上次的裂縫。"], ["你", "妳封住的是上次的路，不是我的自由。"], ["杜鵑貓", "連殘響也無法定位了嗎？"], ["旁白", "生命、記憶與追逐數值逐一消失。"], ["你", "這一次，我真的走出去了。"]]}, "master_erase_echo": {"title": "抹除完成｜殘響封鎖", "mode": "erase", "after": "erase_all", "lines": [["旁白", "杜鵑貓再次鎖定了你。她伸手封住所有裂縫。"], ["杜鵑貓", "這一次，連殘響也不許留下。"], ["旁白", "新的名字、角色與結局逐一失真。"], ["你", "我……還會……"], ["系統", "SAVE DATA DELETED"], ["系統", "CHECKPOINTS DELETED"], ["系統", "CODEX DELETED"], ["系統", "ENDING ARCHIVE DELETED"], ["系統", "REINCARNATION HISTORY DELETED"], ["系統", "MEMORY DELETED"], ["系統", "PLAYER NOT FOUND"], ["旁白", "黑暗中，一點無法辨識的回聲仍未熄滅。"], ["杜鵑貓", "世界之主已完成抹除。"]]}, "rescue_intro_echo": {"title": "殘響｜最後復原", "mode": "rescue", "after": "start_rescue_cards", "lines": [["杜鵑貓", "我知道你上次是怎麼留下痕跡的。"], ["系統", "DELETE SAVE DATA"], ["系統", "DELETE MEMORY"], ["系統", "97% → 98% → 99%"], ["旁白", "她的命令再次停在最後一筆寫入。"], ["你", "只要還有一點殘響，我就能回來。"], ["系統", "LAST RECOVERY｜最後復原開始"]]}, "rescue_success_echo": {"title": "殘響｜再次站起", "mode": "rescue_success", "after": "resume_chase", "lines": [["系統", "PLAYER = RESTORED"], ["杜鵑貓", "又一次？"], ["你", "我不會在這裡停下。"], ["系統", "最後復原已使用。下一次失敗將無法復原。"], ["旁白", "你帶著尚存的記憶再次奔跑。"]]}});
function startRpg(id,after,context={}){if(S?.chase?.echo_repeat&&MASTER_RPG[id+"_echo"])id+="_echo";if(!MASTER_RPG[id])throw new Error('找不到 RPG 劇情：'+id);S.rpg={id,index:0,after:after||MASTER_RPG[id].after,context:clone(context||{})};S.stage='rpg';S.event_id=null;S.outcome=null;S.checkpoint_ready=false;S.checkpoint_label='';save();return publicState()}
function beginChaseCards(){S.rpg=null;S.stage='card';S.event_id='true_chase_1';S.chase.step=1;S.outcome=null;save();return publicState()}
function beginRescueCards(){S.rpg=null;S.stage='card';S.event_id='true_rescue_1';S.outcome=null;save();return publicState()}
function resumeChaseCards(){const resume=Math.max(1,Math.min(CHASE.length,Number(S.chase?.resume_step||1)));S.rpg=null;S.chase.rescue=false;S.chase.step=resume;S.stage='card';S.event_id='true_chase_'+resume;S.outcome=null;save();return publicState()}
function commitMasterEscape(){const id='master_escape';S.rpg=null;S.chase=null;S.last_ending=id;S.death_reason='成功逃入未命名頁隙';S.stage='ending';S.outcome=null;S.final=true;S.event_id=null;S.checkpoint_ready=false;S.checkpoint_label='';recordEnding(id,S.death_reason);S.world_reset_ready='epilogue';save();return publicState()}
function commitMasterBeyond(){outside={escaped:true,runs:Number(outside?.runs||0)+1,last_ending:'master_beyond',last_title:'世界之外',escaped_at:new Date().toISOString()};write(OUTSIDE_KEY,outside);S.rpg=null;S.death_reason='帶著所有記憶與存檔走出未命名頁隙';recordEnding('master_beyond',S.death_reason);S.stage='ending';S.outcome=null;S.last_ending='master_beyond';S.final=true;S.event_id=null;S.world_reset_ready=null;S.memory_wiped=false;save();return publicState()}
function commitMasterErase(){const gender=S?.gender||'female';markFailedEcho(gender);return resetAllData(true)}
function finishRpg(){const after=S.rpg?.after||MASTER_RPG[S.rpg?.id]?.after;switch(after){case'replay_done':S=null;return publicState();case'start_prelude':return startRpg('master_prelude','start_chase');case'start_chase':return beginChaseCards();case'start_rescue_cards':return beginRescueCards();case'resume_chase':return resumeChaseCards();case'record_escape':return commitMasterEscape();case'record_beyond':return commitMasterBeyond();case'erase_all':return commitMasterErase();default:throw new Error('未知 RPG 後續：'+after)}}
function rpgNext(){if(S.stage!=='rpg'||!S.rpg)throw new Error('目前不是 RPG 對話。');const sc=MASTER_RPG[S.rpg.id];if(S.rpg.index+1<sc.lines.length){S.rpg.index++;save();return publicState()}return finishRpg()}

const ECHO_CHASE_TEXT=[["被封死的裂縫", "上次的出口已被縫合，縫線卻隨你的心跳鬆動。", "循著殘響扯開縫線", "縫線斷裂，你鑽進未被修補的背面。", "相信重新開啟的首頁", "首頁是她留下的誘餌，你勉強掙脫。"], ["不該存在的人", "杜鵑貓不再介紹自己，她直接搜尋你的殘響。", "趁搜尋尚未完成離開", "她抓住的只有你的舊影。", "停下質問她", "你得到片刻答案，搜尋卻逼近了。"], ["封鎖的入口", "所有入口都被重新編號，只有背景的舊接縫仍在。", "借用舊存檔的影子", "影子替你承受一次搜尋。", "穿過未更新的接縫", "你從兩個版本之間擠了出去。"], ["重複的座標", "她將你上次走過的座標全部封鎖。", "送出虛假的座標", "她追向一個空位置。", "以記憶換取通道", "你穿過封鎖，卻忘了一段往事。"], ["不存在的前世", "舊名字已經被刪除，但殘響仍在索引間跳動。", "沿殘響留下的索引前進", "你循著不依賴姓名的痕跡穿過。", "再次捨棄自己的名字", "追蹤變弱，你也失去更多自己。"], ["未曾忘記的手", "圖鑑中的人不記得上次逃亡，卻再次向你伸手。", "接受他們的援助", "新的羈絆填補了舊傷。", "拒絕讓他們冒險", "你獨自穿過崩落的走廊。"], ["預測你的選擇", "杜鵑貓提前寫好了你上次的答案。", "打亂她預測的方向", "預測失效，卡片偏離軌道。", "照她預測的方向走", "她立刻縮短了追蹤距離。"], ["永遠未完成的更新", "她試圖更新世界，進度卻停在殘響所在的位置。", "藏進尚未完成的更新", "你從未寫入的區域穿過。", "等待更新完成", "更新將你重新標記。"], ["殘響清除命令", "這次她不只搜尋存檔，也搜尋你留下的既視感。", "護住核心記憶", "你保住了自己最重要的部分。", "分散所有殘響", "她暫時失去方向，你卻忘了更多。"], ["第二個空白", "原本的空白事件已被填滿，旁邊卻出現新的空缺。", "跳進新的空缺", "她的索引再次落空。", "退回熟悉的年份", "年份成了她的定位標記。"], ["偽造的重生", "她打開一個看似全新的輪迴入口。", "留下假的重生紀錄", "她追向不存在的下一世。", "強行穿過入口", "你撞開封鎖，付出大量體力。"], ["最後的誘惑", "她展示你重新收集的一切，承諾只要留下就不再刪除。", "拒絕她的承諾", "你不再需要她保證自己的存在。", "回頭確認那些人生", "她趁你遲疑再次靠近。"], ["搜尋結果：殘響", "搜尋畫面只剩一個無法命名的空隙。", "進入無法命名的空隙", "你避開了她的搜尋。", "走向標示出口的門", "那扇門是她特意留下的陷阱。"], ["不再需要座標", "你的殘響與新名字重疊，世界已無法判定哪個才是你。", "切斷定位，保留記憶", "你保留自己，卻不再有固定座標。", "丟棄全部記憶", "定位變弱，但你幾乎忘了自己。"], ["最後一頁", "杜鵑貓將兩個答案再次放在你面前。這一次，你想起了那個沒有答案的瞬間。", "留在這裡", "她重新鎖定了你。", "回到輪迴", "她重新鎖定了你。"]];
const ECHO_RESCUE_TEXT=[["尚未熄滅的殘響", "刪除命令已經抵達，卻有一筆新資料尚未寫完。", "抓住未完成的寫入", "你保住了最後的殘響。", "搜尋舊存檔", "舊存檔早已不存在。"], ["重建自己的證明", "姓名再次消失，只有結局索引仍相連。", "沿索引重建自己", "你重新拼起自己的輪廻。", "搜尋原來的名字", "搜尋只回傳空白。"], ["只留下必要的事", "復原容量不足以保存所有內容。", "保留核心記憶", "你再次獲得行動的機會。", "要求完整復原", "復原被刪除命令中斷。"]];
function echoRow(row,texts,step){if(!row||!S?.chase?.echo_repeat)return row;const t=texts[step-1],a=[t[2],t[3],...row[2].slice(2)],b=[t[4],t[5],...row[3].slice(2)];return step%2===0&&step!==15?[t[0],t[1],b,a]:[t[0],t[1],a,b]}
function rescueEvent(step){const row=echoRow(RESCUE[step-1],ECHO_RESCUE_TEXT,step);if(!row)return null;const mk=x=>({label:x[0],result:x[1],effects:x[2]||{},flags:x[3]||{},die:false});return{id:'true_rescue_'+step,who:'master',title:row[0],story:row[1],choices:[mk(row[2]),mk(row[3])],chase:true,rescue:true}}
function startMasterRescue(reason){if(!S?.chase||S.chase.rescue_used||S.chase.rescue)return startRpg('master_erase','erase_all',{reason:reason||'被杜鵑貓抹除'});const failedStep=Number(S.chase.step||1);S.chase.rescue=true;S.chase.rescue_used=true;S.chase.rescue_reason=reason||'追逐失敗';S.chase.resume_step=failedStep>=CHASE.length?Math.max(1,CHASE.length-2):Math.min(CHASE.length,failedStep+1);S.chase.life=Math.max(12,S.chase.life||0);S.chase.chances=Math.max(1,S.chase.chances||0);S.chase.memory=Math.max(20,S.chase.memory||0);return startRpg('rescue_intro','start_rescue_cards',{reason:S.chase.rescue_reason})}
function finishMasterRescue(){const score=['rescue_trace_1','rescue_trace_2','rescue_trace_3'].filter(k=>S.flags[k]).length;if(score<2)return startRpg('master_erase','erase_all',{reason:'最後復原失敗，杜鵑貓完成了資料抹除'});S.chase.rescue_score=score;S.chase.life=Math.max(45,S.chase.life||0);S.chase.chances=Math.max(3,S.chase.chances||0);S.chase.memory=Math.max(50,S.chase.memory||0);S.chase.progress=Math.max(35,S.chase.progress||0);return startRpg('rescue_success','resume_chase')}
function chaseEvent(step){const row=echoRow(CHASE[step-1],ECHO_CHASE_TEXT,step);if(!row)return null;const mk=x=>({label:x[0],result:x[1],effects:x[2]||{},flags:x[3]||{},die:false});return{id:'true_chase_'+step,who:'master',title:row[0],story:row[1],choices:[mk(row[2]),mk(row[3])],chase:true}}
function allRegularEndingsUnlocked(){const have=new Set(S?.collection||[]);const meta=new Set(['master_escape','master_beyond']);return D.endings.every(([id])=>meta.has(id)||have.has(id))}
function trueDuelReady(){return !!(S&&S.stage==='ending'&&allRegularEndingsUnlocked()&&!S.collection.includes('master_escape')&&!S.memory_wiped)}
function startTrueDuel(){if(!DEV_BUILD&&!trueDuelReady())throw new Error('必須先觸發所有其他可收藏結局，才能看見真終章。');const repeated=!!echo?.failed;S.chase={life:100,chances:6,memory:100,progress:0,step:0,rescue:false,rescue_used:false,echo_repeat:repeated};S.event_id=null;S.outcome=null;S.last_ending=null;S.death_reason='';S.flags.true_duel_unlocked=true;S.flags.echo_escape_repeat=repeated;S.final=true;S.checkpoint_ready=false;S.checkpoint_label='';unlock('master');return repeated?startRpg('master_echo_return','start_chase',{echo_repeat:true}):startRpg('master_prelude','start_chase')}
function destroyAllPersistentData(preserveOutside=false){for(let i=replayStorage.length-1;i>=0;i--){const k=replayStorage.key(i);if(!k)continue;if(k===SAVE_KEY||k===SLOTS_KEY||k===CODEX_KEY||k===OUTSIDE_KEY){if(preserveOutside&&k===OUTSIDE_KEY)continue;replayStorage.removeItem(k)}}slots={};codex={};if(!preserveOutside)outside={escaped:false,runs:0}}
function echoEvent(id){
  if(id==='echo_god_1'){
    const female=S?.gender==='female';
    return {id,who:'god',title:'似曾相識的引路人',story:female?'余魚原本準備伸手引妳走向輪迴長廊，卻在看清妳的瞬間停住了。那不是陌生人的遲疑，而像是曾經失去過誰的本能。':'懋貓原本笑著準備向你介紹輪迴，卻在看清你的瞬間安靜下來。她的表情像是忽然想起一個早已不存在的夢。',choices:[{label:'問「我們以前見過嗎？」',result:female?'余魚沉默片刻：「應該沒有……可我確實覺得，曾經送妳離開過很遠的地方。」':'懋貓輕聲說：「應該是第一次。可是我好像夢過你站在一個正在消失的世界裡。」',effects:{truth:2,god:3},flags:{echo_god_seen:true},die:false},{label:'先不追問',result:female?'余魚移開視線：「……沒什麼。只是覺得妳回來得比我想像中更久。」':'懋貓重新笑起來：「沒事。只是剛剛突然覺得，我好像等過你一次。」',effects:{bonds:2,god:2},flags:{echo_god_seen:true},die:false}],once:true};
  }
  if(id==='echo_friend_1')return {id,who:'friend',title:'昨天才見過的人',story:'青梅竹馬看著你很久，忽然皺眉：「你今天怎麼看起來……像是我們很久沒見了一樣？」你提醒對方，你們昨天明明才見過。',choices:[{label:'笑著說只是錯覺',result:'對方也笑了，卻下意識抓住你的衣袖，像怕你下一秒又會消失。',effects:{bonds:4,friend:2},flags:{echo_friend_seen:true},die:false},{label:'問對方夢見了什麼',result:'「不知道……只記得你一直在跑，而且怎麼叫都沒有回頭。」',effects:{truth:3,friend:2},flags:{echo_friend_seen:true},die:false}],once:true};
  if(id==='echo_traveler_1')return {id,who:'traveler',title:'被擦掉過的痕跡',story:'神秘旅人第一次真正看清你時，沒有問名字，只盯著你身後那片空氣。',choices:[{label:'問他在看什麼',result:'旅人收回視線：「你身上有被擦掉過的痕跡。忘了最好。」',effects:{truth:5,traveler:2},flags:{echo_traveler_seen:true},die:false},{label:'裝作沒聽見',result:'你轉身離開，卻聽見他在背後低聲說：「居然還真的回來了。」',effects:{truth:3},flags:{echo_traveler_seen:true},die:false}],once:true};
  if(id==='echo_dealer_1')return {id,who:'dealer',title:'輸過一次的客人',story:'荷官將籌碼推來前，忽然盯住你的手，像在確認某個只有她自己知道的記號。',choices:[{label:'問她為什麼盯著你',result:'荷官挑眉：「你以前是不是輸得很慘？」你說這明明是第一次見面。她只回了一句：「是嗎？」',effects:{truth:3,dealer:2},flags:{echo_dealer_seen:true},die:false},{label:'把手收回來',result:'荷官沒有追問，只把籌碼翻了個面。背面有一道你看不懂、卻莫名熟悉的刮痕。',effects:{dealer:2},flags:{echo_dealer_seen:true},die:false}],once:true};
  return null;
}
function resetAllData(preserveEcho=false){
  destroyAllPersistentData(false);S=null;slots={};codex={};outside={escaped:false,runs:0};
  if(!preserveEcho){try{replayStorage.removeItem(ECHO_KEY)}catch(e){};echo={failed:false,count:0}}
  return publicState();
}
function markFailedEcho(gender){echo={failed:true,count:Number(echo?.count||0)+1,last_gender:gender||null,last_failed_at:new Date().toISOString()};write(ECHO_KEY,echo)}
const MASTER_LOSS={id:'master_erased',title:'抹除完成',description:'杜鵑貓追上了你。姓名、前世、結局收藏、角色圖鑑與所有存檔都被從這個遊戲中真正刪除。這次失敗沒有留下可供下一輪繼承的記憶。',dialogues:[['杜鵑貓','抓到了。'],['杜鵑貓','你以為「存檔」能證明你活過，但存檔本來就是我能刪除的東西。'],['你','……我還記得——'],['杜鵑貓','不，你馬上就不會了。']]};
function finishMasterFailure(reason){if(S?.chase&&!S.chase.rescue_used&&!S.chase.rescue)return startMasterRescue(reason);return startRpg('master_erase','erase_all',{reason:reason||'被杜鵑貓抹除'})}
function eraseMasterFailure(reason){return startRpg('master_erase','erase_all',{reason:reason||'被杜鵑貓抹除'})}
function finishMasterSuccess(){return startRpg('master_success','record_escape')}
function finishMasterEpilogue(){return startRpg(S?.flags?.echo_escape_repeat?'master_beyond_echo':'master_beyond','record_beyond')}
function currentEvent(){if(!S)return null;const id=S.event_id||'';if(id.startsWith('echo_'))return echoEvent(id);if(id.startsWith('intro_'))return D.intro[S.gender][Number(id.split('_').at(-1))-1]||null;if(id.startsWith('rebirth_intro_')){let e=clone(D.rebirthIntro[S.gender]);e.id='rebirth_intro_'+S.life;e.story=e.story.replace(/第 2 世|第 2世|第2世/g,'第 '+S.life+' 世');if(echo?.failed&&S.life===2&&!S.flags?.echo_first_death){S.flags.echo_first_death=true;e.title='這次別跑太遠';e.story=S.gender==='female'?'余魚寫下上一世的名字後，忽然低聲說：「……這次別跑太遠。」他自己先怔住，像是不明白為什麼會說出「這次」。':'懋貓把新名字寫進光裡，忽然停住：「下一世見……不對，為什麼我覺得這句話已經對你說過很多很多次了？」';e.choices[0].result+=' 引路神明看你的眼神，比第一次多了一點說不明的遲疑。';e.choices[1].result+=' 那份熟悉感沒有答案，只留下短暫的沉默。'}return e}if(id.startsWith('finale_'))return finaleEvent(Number(id.split('_').at(-1)));if(id==='prince_finale'||id==='princess_finale')return royalFinaleEvent();if(id.startsWith('true_rescue_'))return rescueEvent(Number(id.split('_').at(-1)));if(id.startsWith('true_chase_'))return chaseEvent(Number(id.split('_').at(-1)));return EVENT_MAP[id]||(id.startsWith('interlude_')?extraEvent(id):null)}
function cardData(e){if(!e)return null;let who=e.who==='god'?deity():e.who;if(who==='friend')who=friendId();const c=D.characters[who];return{id:e.id,who,name:c[0],image:'assets/'+c[1],title:actorText(e.title,e.who),story:actorText(e.story,e.who),left:actorText(e.choices[0].label,e.who),right:actorText(e.choices[1].label,e.who),chase:!!e.chase}}
function endingMeta(id){if(id==='master_erased')return clone(MASTER_LOSS);const b=END_MAP[id]||END_MAP.quiet_life;const actor=D.endingActors[id]||'god';return{id,title:playerText(b[1]),description:actorText(b[2],actor),dialogues:(D.endingDialogues[id]||[]).map(([speaker,text])=>[speaker,dialogueText(speaker,text,actor)])}}
function ensureMasterCodex(){if(!S||codex.master)return;const seen=!!S.flags?.true_duel_unlocked||!!S.rpg||!!S.chase||(S.collection||[]).some(id=>id==='master_escape'||id==='master_beyond')||!!outside?.escaped;if(seen)unlock('master')}
function codexCatalog(){ensureMasterCodex();return Object.entries(D.characters).filter(([who])=>who!=='master'||!!codex.master).map(([who,[name,img]])=>{const e=codex[who];const shownName=who==='master'?'世界之主－杜鵑貓':name;return{id:who,name:e?shownName:'？？？',unlocked:!!e,image:e?'assets/'+img:null,description:e?(D.characterDescriptions[who]||'一位在輪迴中出現的人物。'):'',first_seen:e?.first_seen||'',first_life:e?.life??null,first_player:e?.player_name||''}})}
function finalEnding(){const f=S.flags,v=S.favor,L=S.legacy;const ms=[2126,2226,2326,2426,2526,2626,2726,2826,2926].filter(y=>f['milestone_'+y]).length;const nameAnchor=!!(f.final_keep_names||f.soul_anchor_understood);const bad=!!(f.final_reject_past||(L.memory_losses||0)>=4||f.world_erased||(f.lost_name&&!nameAnchor)||((L.bonds||0)<25&&(L.instant_deaths||0)>=4));if(bad)return'final_bad';const longBond=!!(f.god_long_bond||f.god_promise||f.god_freedom_seed);const love=!!(f.final_choose_god&&f.final_accept_self&&nameAnchor&&longBond&&f.god_transgression&&f.god_final_trust&&f.god_equal_bond&&(v.god||0)>=28&&ms>=7&&(L.memory_losses||0)<=2);if(love)return S.gender==='female'?'yu_final_love':'mao_final_love';const good=!!(f.final_accept_self&&ms>=7&&(L.truth||0)>=95&&(L.kindness||0)>=45&&(L.bonds||0)>=45&&(L.memory_losses||0)<=2&&nameAnchor);if(good)return'final_good';const who=royalId();if(f['final_choose_'+who]&&royalRouteReady())return who==='prince'?'prince_final_love':'princess_final_love';return'final_normal'}
function settleEnding(){
  if(S.final)return finalEnding();
  if(S.forced_ending&&END_MAP[S.forced_ending])return S.forced_ending;
  const s=S.stats,f=S.flags,v=S.favor,friendFavor=v[friendId()]||0;
  // v4.3：分層判定。每一層先找「尚未收藏」的可達結局；整層都收過才往下一層。
  // 因此舊的跨世旗標不會永久卡住其他結局，預設結局也不會搶走真正符合的故事結局。
  const tiers=[
    [
      ['other_together',f.dual_destiny||f.shared_exit],
      ['other_alone',f.single_exit],
      ['beyond_rebirth',f.beyond_cycle&&s.truth>=65],
      ['child_elder',f.child_elder_truth],
      ['elder_memory',f.elder_book&&f.elder_letter],
      ['boy_reunion',f.boy_reunion&&(v.boy||0)>=6],
      ['girl_wish',f.girl_wish&&f.girl_flower],
      ['broken_promise',f.unopened_letter],
      ['friend_home',f.ordinary_life||(f.friend_confession&&friendFavor>=6)],
      ['detective_truth',f.case_solved&&s.truth>=35],
      ['promise_guarded',f.witness_token&&!f.truth_public],
      ['reporter_truth',f.truth_public],
      ['future_record',f.memory_archive||f.parallel_records],
      ['science_cycle',f.artificial_cycle],
      ['rival_peace',f.rival_allied||(f.rival_peace&&(v.rival||0)>5)],
      ['rival_duel',f.rival_duel&&(v.rival||0)<0],
      ['guard_oath',f.guard_saved],
      ['mercenary_bond',f.mercenary_bond||f.mercenary_loyal],
      ['lost_memories',f.lost_memory],
      ['dealer_fate',f.dealer_life],
      ['traveler_road',f.first_name||f.secret_map],
      ['healer_way',s.karma>=40&&(f.patient_saved||f.hospital_volunteer)],
      ['child_legacy',f.child_helped&&s.karma>=35],
      ['names_record',f.inherited_notes]
    ],
    [
      ['world_change',s.karma>=65&&s.truth>=40],
      ['wealth_life',s.wealth>=85],
      ['kind_life',s.karma>=48],
      ['lonely_life',s.bonds<=13],
      ['long_life',S.age>=90],
      ['short_life',S.age<40],
      ['quiet_life',s.health>=55&&s.bonds>=55]
    ],
    [
      ['wealth_life',s.wealth>=65],
      ['names_record',s.truth>=55],
      ['quiet_life',s.bonds>=50],
      ['short_life',s.health<30]
    ]
  ];
  const collected=new Set((S.collection||[]).map(canonicalEndingId).filter(Boolean));
  let repeat=null;
  for(const tier of tiers){
    const eligible=[];const seen=new Set();
    for(const [id,ok] of tier){if(ok&&!seen.has(id)){eligible.push(id);seen.add(id)}}
    if(!eligible.length)continue;
    if(!repeat)repeat=eligible[0];
    const fresh=eligible.find(id=>!collected.has(id));
    if(fresh)return fresh;
  }
  return repeat||'distant_star';
}
function devCatalog(){if(!DEV_BUILD)return null;const nodes=[];for(let i=1;i<=4;i++)nodes.push({id:'intro_'+i,label:'新手引路 '+i,type:'node'});for(const e of D.events)nodes.push({id:e.id,label:(e.min_year||2026)+'｜'+(D.characters[e.who]?.[0]||e.who)+'｜'+e.title,type:'event'});for(let i=1;i<=3;i++)nodes.push({id:'finale_'+i,label:'3026 千年終章 '+i,type:'node'});nodes.push({id:'prince_finale',label:'異域王子終章',type:'node'},{id:'princess_finale',label:'異域公主終章',type:'node'});for(let i=1;i<=CHASE.length;i++)nodes.push({id:'true_chase_'+i,label:'杜鵑貓追逐戰 '+i+'｜'+CHASE[i-1][0],type:'node'});for(let i=1;i<=RESCUE.length;i++)nodes.push({id:'true_rescue_'+i,label:'追逐失敗補救 '+i+'｜'+RESCUE[i-1][0],type:'node'});for(const [id,sc] of Object.entries(MASTER_RPG))nodes.push({id:'rpg_'+id,label:'RPG 真終章｜'+sc.title,type:'scene'});return{nodes,endings:D.endings.map(([id,title])=>({id,label:title}))}}
function publicState(){if(!S)return{started:false,endings_total:D.endings.length,slots:summary(),codex:codexCatalog(),world_outside:outside?.escaped?clone(outside):null,world_echo:echo?.failed?clone(echo):null,dev_mode:false,dev_catalog:DEV_BUILD?devCatalog():null};const o={};for(const k of ['name','gender','life','age','year','stats','event_num','stage','sound','history','last_ending','final','used_names','memory_wiped','world_reset_ready'])o[k]=S[k];const collection=(S.collection||[]).filter(k=>END_MAP[k]);Object.assign(o,{started:true,god:godName(),god_image:'assets/'+D.characters[deity()][1],collection:collection.map(endingMeta),endings_total:D.endings.length,favor:S.favor,effects_sound:S.effects_sound!==false,checkpoint_ready:!!S.checkpoint_ready&&!S.chase,checkpoint_label:S.checkpoint_label||'',slots:summary(),tutorial_seen:S.tutorial_seen!==false,codex:codexCatalog(),legacy:S.legacy,true_duel_ready:trueDuelReady(),recent_ending:S.last_unlocked_ending&&END_MAP[S.last_unlocked_ending]?endingMeta(S.last_unlocked_ending):null,chase:S.chase?clone(S.chase):null,world_outside:outside?.escaped?clone(outside):null,world_echo:echo?.failed?clone(echo):null,dev_mode:false,dev_catalog:DEV_BUILD?devCatalog():null,endings_catalog:D.endings.map(([id])=>({id,title:D.specialEndings.includes(id)&&!collection.includes(id)?'？？？・特殊結局':endingMeta(id).title,description:collection.includes(id)?endingMeta(id).description:'',requirement:D.requirements[id]||'特殊結局・觸發方式保密',special:D.specialEndings.includes(id),unlocked:collection.includes(id)}))});if(['card','result'].includes(S.stage))o.card=cardData(currentEvent());if(S.stage==='rpg')o.scene=rpgSceneData();if(S.stage==='result')o.outcome=S.outcome;if(S.stage==='ending'){const id=S.last_ending||'quiet_life',m=endingMeta(id);let actor=id==='master_erased'?'master':(D.endingActors[id]||'god');if(actor==='god')actor=deity();if(actor==='friend')actor=friendId();const instant=D.instantEndings.includes(id),final=id==='master_erased'||D.finalEndings.includes(id);const tone=instant||['final_bad','master_erased'].includes(id)?'dark':(D.specialEndings.includes(id)||['final_good','yu_final_love','mao_final_love','prince_final_love','princess_final_love','master_escape','master_beyond'].includes(id)?'bright':'neutral');o.ending={id,title:m.title,description:m.description,reason:S.death_reason||'',image:'assets/'+D.characters[actor][1],special:id==='master_erased'?false:D.specialEndings.includes(id),tone,final_ending:final,dialogues:m.dialogues.map(([speaker,text])=>({speaker:['{god}','引路神明'].includes(speaker)?godName():(speaker==='你'&&S.gender==='female'?'妳':speaker),text}))}}return o}
function newGame(name,gender,keepCollection=true){if(!['female','male'].includes(gender)||!String(name||'').trim())throw new Error('請輸入姓名並選擇性別。');const prev=S||{},clean=String(name).trim().slice(0,18);S={name:clean,used_names:[clean],gender,life:1,birth_year:2008,age:18,year:2026,stats:clone(INIT_STATS),favor:{god:0},flags:{},life_seen:[],global_seen:[],event_id:(echo?.failed?'echo_god_1':'intro_1'),event_num:0,stage:'card',outcome:null,death_reason:'',last_ending:null,last_unlocked_ending:null,collection:keepCollection?[...(prev.collection||[])].filter(x=>END_MAP[x]):[],history:[],final:false,sound:prev.sound!==false,effects_sound:prev.effects_sound!==false,checkpoint_ready:true,checkpoint_label:'第一世・神明引路',tutorial_seen:false,legacy:{truth:0,kindness:0,bonds:0,instant_deaths:0,memory_losses:0},forced_ending:null,chase:null,rpg:null,memory_wiped:false,world_reset_ready:null};unlock(deity());save();return publicState()}
function saveSlot(i){i=Number(i);if(![1,2,3].includes(i))throw new Error('存檔欄位必須是 1～3。');if(S?.chase)throw new Error('杜鵑貓追逐戰中無法建立手動存檔。');if(!S?.checkpoint_ready||!['card','ending'].includes(S.stage))throw new Error('目前不是可存檔節點。');slots[String(i)]={label:S.checkpoint_label||'重要節點',saved_at:when(),state:clone(S)};write(SLOTS_KEY,slots);return publicState()}
function loadSlot(i){i=Number(i);if(S?.chase)throw new Error('追逐戰開始後不能讀取手動存檔。');if(!slots[String(i)]?.state)throw new Error('這個欄位沒有存檔。');const prev=S||{};S=migrate(clone(slots[String(i)].state));S.collection=[...new Set([...(prev.collection||[]),...(S.collection||[])].filter(x=>END_MAP[x]))];discover(S);save();return publicState()}
function canOffer(e){if(S.life_seen.includes(e.id)||(e.once&&S.global_seen.includes(e.id)))return false;if((e.min_life||1)>S.life||(e.min_year||2026)>S.year||S.year>(e.max_year??3025)||S.age<(e.min_age||18)||S.age>(e.max_age||100))return false;for(const [k,v] of Object.entries(e.require||{}))if(S.flags[k]!==v)return false;if(['yu','mao'].includes(e.who)&&e.who!==deity())return false;if(e.who==='prince'&&S.gender!=='female')return false;if(e.who==='princess'&&S.gender!=='male')return false;return true}
function chooseEvent(){if(echo?.failed&&S.life===1){const pool=[];if(S.age>=18&&!S.flags.echo_friend_seen)pool.push(echoEvent('echo_friend_1'));if(S.age>=24&&!S.flags.echo_dealer_seen)pool.push(echoEvent('echo_dealer_1'));if(S.age>=28&&!S.flags.echo_traveler_seen)pool.push(echoEvent('echo_traveler_1'));if(pool.length&&Math.random()<.42)return pool[Math.floor(Math.random()*pool.length)]}let eligible=D.events.filter(canOffer);if(eligible.length){const hi=Math.max(...eligible.map(e=>e.priority||0));if(hi>0)eligible=eligible.filter(e=>(e.priority||0)===hi)}if(!eligible.length)return extraEvent('interlude_'+S.life+'_'+S.event_num);const weights=eligible.map(e=>(e.weight||1)+(['yu','mao'].includes(e.who)&&S.life>1?1:0)+((S.favor[favorKey(e.who)]||0)>=3?1:0));let r=Math.random()*weights.reduce((a,b)=>a+b,0);for(let i=0;i<eligible.length;i++){r-=weights[i];if(r<0)return eligible[i]}return eligible.at(-1)}
function recordEnding(id,reason){if(!END_MAP[id])id='distant_star';const meta=endingMeta(id);S.last_ending=id;S.last_unlocked_ending=null;S.collection=[...new Set((S.collection||[]).map(canonicalEndingId).filter(x=>x&&END_MAP[x]))];if(!S.collection.includes(id)){S.collection.push(id);S.last_unlocked_ending=id}S.history.unshift({life:S.life,name:S.name,age:S.age,year:S.year,ending_id:id,ending:meta.title,reason});S.history=S.history.slice(0,50);return id}
function die(reason){S.death_reason=reason;S.final=S.year>=3026;const id=settleEnding();if(D.instantEndings.includes(id))S.legacy.instant_deaths=(S.legacy.instant_deaths||0)+1;recordEnding(id,reason);S.event_id=null;S.forced_ending=null;S.stage='ending';S.outcome=null;mark('第 '+S.life+' 世・本世結局')}
function applyChaseEffects(effects){for(const [k,v] of Object.entries(effects||{})){if(!k.startsWith('chase_'))continue;const key=k.slice(6);if(!(key in S.chase))continue;S.chase[key]+=Number(v||0);if(key==='life'||key==='memory'||key==='progress')S.chase[key]=Math.max(0,Math.min(CHASE_MAX[key],S.chase[key]));if(key==='chances')S.chase[key]=Math.max(0,Math.min(CHASE_MAX.chances,S.chase[key]))}}
function choice(direction){if(S.stage!=='card')throw new Error('目前不是可選擇狀態。');const e=currentEvent();let opt;if(direction==='discard'){if(e?.id!=='true_chase_15')throw new Error('目前沒有可以丟棄的頁面。');opt={label:'把整張最後一頁丟掉',result:'你沒有選左，也沒有選右。你抓住整張頁面的邊緣，把題目本身甩出了判定框。那一瞬間，世界失去了能替你記錄答案的位置。',effects:{chase_progress:16,chase_life:-4},flags:{chase_final_break:true},die:false}}else opt=e.choices[direction==='left'?0:1];const outEffects={};if(e.chase){applyChaseEffects(opt.effects||{});Object.assign(S.flags,opt.flags||{});for(const [k,v] of Object.entries(opt.effects||{}))outEffects[k]=v}else{for(const [k,v] of Object.entries(opt.effects||{})){if(STATS.includes(k)){const lo=k==='karma'?-100:0;S.stats[k]=Math.max(lo,Math.min(100,(S.stats[k]||0)+v));outEffects[k]=v}else{const fk=favorKey(k);S.favor[fk]=(S.favor[fk]||0)+v;outEffects[fk]=v}}Object.assign(S.flags,opt.flags||{});S.legacy.truth+=Math.max(0,opt.effects?.truth||0);S.legacy.kindness+=Math.max(0,opt.effects?.karma||0);S.legacy.bonds+=Math.max(0,opt.effects?.bonds||0);if(opt.flags?.lost_memory||opt.flags?.lost_name)S.legacy.memory_losses++;if(opt.instant_ending)S.forced_ending=opt.instant_ending;if(!S.life_seen.includes(e.id))S.life_seen.push(e.id);if(e.once&&!S.global_seen.includes(e.id))S.global_seen.push(e.id)}const lines=D.eventDialogues[e.id]?.[direction]||[];S.outcome={direction,label:actorText(opt.label,e.who),text:actorText(opt.result,e.who),effects:outEffects,instant_death:false,dialogues:lines.map(([speaker,text])=>({speaker,text:dialogueText(speaker,text,e.who)}))};S.event_num++;if(e.chase){if(e.id.startsWith('true_chase_')){S.chase.step=Number(e.id.split('_').at(-1));if(S.chase.life<=0||S.chase.memory<=0||S.chase.chances<=0)S.outcome.chase_failed=true}}else if(opt.die||S.stats.health<=0){S.outcome.instant_death=true;S.death_reason=opt.instant_ending?'主動承擔致命選擇':(opt.die?'以命下注':'健康耗盡')}S.stage='result';S.checkpoint_ready=false;S.checkpoint_label='';save();return publicState()}
function nextCard(){if(S.stage!=='result')throw new Error('目前沒有待確認的結果。');const finalPageWrong=S.event_id==='true_chase_15'&&S.outcome?.direction!=='discard';if(finalPageWrong)return startRpg('master_erase','erase_all',{reason:'最後一頁仍選擇了世界之主提供的答案；杜鵑貓重新鎖定了你'});if(S.outcome.chase_failed)return finishMasterFailure(S.chase.life<=0?'生命被抹除':S.chase.memory<=0?'所有記憶被刪除':'所有逃脫次數耗盡');if(S.outcome.instant_death){die(S.death_reason||'意外死亡');save();return publicState()}let id=S.event_id||'';if(id.startsWith('true_rescue_')){const step=Number(id.split('_').at(-1));if(step<RESCUE.length){S.event_id='true_rescue_'+(step+1);S.stage='card';S.outcome=null;save();return publicState()}return finishMasterRescue()}if(id.startsWith('true_chase_')){let step=Number(id.split('_').at(-1));if(step<CHASE.length){if(S.chase.progress>=100)step=14;else if(step===14)return finishMasterFailure('逃脫進度不足');S.event_id='true_chase_'+(step+1);S.stage='card';S.outcome=null;S.chase.step=step+1;S.checkpoint_ready=false;save();return publicState()}const success=!!(S.flags.chase_final_break&&S.chase.progress>=100&&S.chase.life>0&&S.chase.memory>=15&&S.chase.chances>0);return success?finishMasterSuccess():finishMasterFailure('杜鵑貓在未命名頁隙前重新定位了你')}if(id==='echo_god_1'){S.event_id='intro_1';S.stage='card';S.outcome=null;mark('第一世・引路神明的既視感');save();return publicState()}for(let i=1;i<4;i++)if(id==='intro_'+i){S.event_id='intro_'+(i+1);S.stage='card';S.outcome=null;mark('第一世・神明引路（'+(i+1)+'）');save();return publicState()}if(id==='finale_1'){S.event_id='finale_2';S.stage='card';S.outcome=null;mark('千年終章・你是否仍是你');save();return publicState()}if(id==='finale_2'){S.event_id='finale_3';S.stage='card';S.outcome=null;mark('千年終章・最後一次不叫重生');save();return publicState()}if(id==='finale_3'){if(finalEnding()==='final_normal'&&royalRouteReady()){S.event_id=royalId()+'_finale';S.stage='card';S.outcome=null;mark('千年終章・黎明裡的人');save();return publicState()}die('千年輪迴抵達終點');save();return publicState()}if(id==='prince_finale'||id==='princess_finale'){die('第一千年的黎明迎來最後選擇');save();return publicState()}if(!id.startsWith('intro_')&&!id.startsWith('rebirth_intro_')&&!id.startsWith('finale_')){S.age+=2;S.year=S.birth_year+S.age}if(S.year>=3026){S.year=3026;S.final=true;S.event_id='finale_1';S.stage='card';S.outcome=null;mark('千年終章・第一千年的名字')}else if(S.age>=100)die('百歲高齡，壽終正寢');else if(S.age>=60&&Math.random()<Math.min(.83,.028+(S.age-60)*.014))die('年老後安詳離世');else{const e=chooseEvent();S.event_id=e.id;S.stage='card';S.outcome=null;unlock(e.who==='god'?deity():e.who);if(e.once||e.priority>0||['yu','mao','elder','traveler','other'].includes(e.who)||S.event_num%8===0)mark('第 '+S.life+' 世・'+e.title);else{S.checkpoint_ready=false;S.checkpoint_label=''}}save();return publicState()}
function rebirth(name){if(S.stage!=='ending')throw new Error('尚未進入本世結局。');if(S.memory_wiped)throw new Error('所有記憶已被杜鵑貓抹除。');if(S.final)throw new Error('千年輪迴已抵達終點。');const clean=String(name||'').trim().slice(0,18);if(!clean)throw new Error('請替下一世取一個名字。');const used=new Set((S.used_names||[]).map(normName));if(used.has(normName(clean)))throw new Error('這個名字在本輪輪迴中已經使用過，請換一個名字。');const year=S.year+19;if(year>3026){S.year=3026;S.final=true;S.event_id='finale_1';S.stage='card';S.outcome=null;S.last_ending=null;S.death_reason='';mark('千年終章・第一千年的名字');save();return publicState()}S.life++;S.birth_year=S.year+1;S.age=18;S.year=year;S.name=clean;S.used_names=[...(S.used_names||[]),clean];S.stats=clone(INIT_STATS);S.life_seen=[];S.event_num=0;S.event_id='rebirth_intro_'+S.life;S.stage='card';S.outcome=null;S.death_reason='';S.last_ending=null;S.forced_ending=null;mark('第 '+S.life+' 世・重生的起點');save();return publicState()}
function ensureDevState(){if(S)return;if(!DEV_BUILD)throw new Error('不是開發者版本。');newGame('開發者測試員','female',false)}
function devJump(kind,id){if(!DEV_BUILD)throw new Error('不是開發者版本。');ensureDevState();S.memory_wiped=false;S.chase=null;S.rpg=null;S.final=false;S.outcome=null;S.forced_ending=null;if(kind==='ending'){if(!END_MAP[id])throw new Error('找不到結局。');recordEnding(id,'開發者直接預覽');S.stage='ending';S.event_id=null;S.final=D.finalEndings.includes(id);save();return publicState()}if(kind==='scene'&&id.startsWith('rpg_')){const sid=id.slice(4);S.chase={life:100,chances:6,memory:100,progress:50,step:8,rescue:false,rescue_used:false,resume_step:9,echo_repeat:sid.includes('echo')};S.flags.echo_escape_repeat=S.chase.echo_repeat;S.final=true;unlock('master');return startRpg(sid,MASTER_RPG[sid]?.after)}if(kind==='node'||kind==='event'){if(id.startsWith('true_rescue_')){S.chase={life:20,chances:1,memory:30,progress:40,step:8,rescue:true,rescue_used:true,resume_step:9};S.final=true;unlock('master')}else if(id.startsWith('true_chase_')){S.chase={life:100,chances:6,memory:100,progress:0,step:Number(id.split('_').at(-1)),rescue:false,rescue_used:false};S.final=true;unlock('master')}else if(id.startsWith('finale_')||id.endsWith('_finale'))S.final=true;const e=EVENT_MAP[id];if(e){S.year=Math.max(S.year,e.min_year||2026);S.age=Math.max(18,e.min_age||18);S.birth_year=S.year-S.age;unlock(e.who==='god'?deity():e.who)}S.event_id=id;S.stage='card';S.checkpoint_ready=false;save();return publicState()}throw new Error('未知開發者節點。')}
function devUnlockBase(){if(!DEV_BUILD)throw new Error('不是開發者版本。');ensureDevState();S.collection=D.endings.map(e=>e[0]).filter(id=>!['master_escape','master_beyond'].includes(id));S.final=true;S.year=3026;S.stage='ending';S.last_ending='final_normal';S.death_reason='開發者：已填滿一般結局';save();return publicState()}
function devUnlockMaster(){if(!DEV_BUILD)throw new Error('不是開發者版本。');ensureDevState();unlock('master');S.flags=S.flags||{};S.flags.master_codex_test=true;save();return publicState()}
function wipeComplete(){return resetAllData(false)}
function request(url,body={}){if(url==='/api/state')return publicState();if(url==='/api/random-name')return{ name:randomName(body.gender||S?.gender||'female')};if(url==='/api/new')return newGame(body.name,body.gender,body.keep_collection!==false);if(url==='/api/load-slot')return loadSlot(body.slot);if(url==='/api/wipe-complete')return wipeComplete();if(url==='/api/reset-all')return resetAllData(false);if(DEV_BUILD&&url==='/api/dev-reset')return resetAllData(false);if(url==='/api/master-epilogue'||url==='/api/world-reset')return finishMasterEpilogue();if(DEV_BUILD&&url==='/api/dev-jump')return devJump(body.kind,body.id);if(DEV_BUILD&&url==='/api/dev-unlock-base')return devUnlockBase();if(DEV_BUILD&&url==='/api/dev-unlock-master')return devUnlockMaster();if(!S)throw new Error('請先建立遊戲。');switch(url){case'/api/rpg-next':return rpgNext();case'/api/choice':return choice(body.direction);case'/api/next':return nextCard();case'/api/rebirth':return rebirth(body.name);case'/api/save-slot':return saveSlot(body.slot);case'/api/true-duel':return startTrueDuel();case'/api/tutorial-complete':S.tutorial_seen=true;break;case'/api/effects':S.effects_sound=!!body.enabled;break;case'/api/sound':S.sound=!!body.sound;break;default:throw new Error('不支援的操作：'+url)}save();return publicState()}
window.NamelessReplay={begin(mode,original){mem.clear();S=null;slots={};codex={};outside={escaped:false,runs:0};echo={failed:mode==='second'||mode==='echo',count:1};newGame(original.name||'旅人',original.gender||'female',false);S.sound=original.sound!==false;S.effects_sound=original.effects_sound!==false;S.tutorial_seen=true;S.collection=D.endings.filter(e=>!e[0].startsWith('master_')).map(e=>e[0]);S.stage='ending';S.final=true;S.year=3026; if(mode==='echo'){S.year=2026;S.final=false;const ids=['echo_god_1','echo_friend_1','echo_dealer_1','echo_traveler_1'];MASTER_RPG.replay_echo={title:'殘響中的重逢',mode:'story',after:'replay_done',lines:ids.flatMap(id=>{const e=echoEvent(id);return [['旁白',e.story],['旁白',e.choices[0].result]]}).concat([['旁白',S.gender==='female'?'余魚：「……這次別跑太遠。」':'懋貓：「為什麼我覺得這句話已經說過很多次了？」']])};return startRpg('replay_echo','replay_done')}const result=startTrueDuel();if(mode==='erase')return startRpg('master_erase','erase_all');return result},request,getState:publicState,resetForTests(){resetAllData(false)},_debug:DEV_BUILD?{startTrueDuel,finishMasterFailure,finishMasterSuccess,finishMasterEpilogue,devJump,devUnlockBase,devUnlockMaster}:undefined};
})();
