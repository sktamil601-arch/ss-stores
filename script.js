import{initializeApp}from"https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import{getFirestore,collection,doc,onSnapshot,setDoc,addDoc,updateDoc,deleteDoc,query,orderBy,serverTimestamp}from"https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import{getAuth,signInWithEmailAndPassword,signOut,onAuthStateChanged}from"https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

/* ====== 1. PASTE YOUR FIREBASE DETAILS HERE (see setup steps) ====== */
const CFG={apiKey:"AIzaSyBnUZzGg_aE3hi4QKxyUSMkajHKYxiYTvc",authDomain:"ss-stores-123.firebaseapp.com",projectId:"ss-stores-123",appId:"1:63888681583:web:8d3b02e0c0dd1f71237b9a"};
/* =================================================================== */

const PH="9790542835",WA="91"+PH;
const toEmail=p=>p.replace(/\D/g,"").slice(-10)+"@ssstores.app"; /* owner phone -> login email */
const CATS=[["Rice & Grains","🌾","Rice, wheat, rava and other grains"],["Dals & Pulses","🥣","Quality dals, pulses and lentils"],["Cooking Oils","🫗","Everyday cooking oils and essentials"],["Spices & Masala","🌶️","Spices, masala and cooking ingredients"],["Biscuits & Snacks","🍪","Biscuits, snacks and tasty treats"],["Beverages","🥤","Drinks, tea, coffee and refreshments"],["Cleaning Essentials","🧹","Cleaning products for your home"],["Personal Care","🧴","Daily personal care essentials"],["Daily Essentials","🛒","Everything you need for everyday life"]];
const SEED=[["Ponni Rice","🍚",0,62,"1 kg"],["Wheat Flour","🌾",0,52,"1 kg"],["Rava","🌾",0,48,"500 g"],["Toor Dal","🥣",1,165,"1 kg"],["Urad Dal","🥣",1,150,"1 kg"],["Moong Dal","🥣",1,140,"1 kg"],["Sunflower Oil","🫗",2,145,"1 L"],["Gingelly Oil","🫗",2,420,"500 ml"],["Chilli Powder","🌶️",3,45,"100 g"],["Turmeric Powder","🌶️",3,30,"100 g"],["Sambar Powder","🌶️",3,55,"100 g"],["Marie Biscuits","🍪",4,30,"1 pack"],["Mixture","🥨",4,40,"200 g"],["Tea Powder","🍵",5,130,"250 g"],["Coffee Powder","☕",5,95,"100 g"],["Dish Wash Gel","🧹",6,99,"500 ml"],["Floor Cleaner","🧹",6,110,"500 ml"],["Bath Soap","🧼",7,38,"1 pc"],["Shampoo Sachets","🧴",7,12,"1 pc"],["Iodised Salt","🧂",8,25,"1 kg"],["Sugar","🍬",8,48,"1 kg"]];

const ready=!CFG.apiKey.startsWith("PASTE");
let db,auth;if(ready){const app=initializeApp(CFG);db=getFirestore(app);auth=getAuth(app)}
let P=[],COST={},S={fee:25,free:500},O=[],A=[],user=null,loaded=false,cart={},q="",cat="All",tab="inv",open=null,tm="",work=false,wf={},wa="",savedAmt=0,loc=null,payMode="cod",upiLink="",upiAmt=0,editId=null,dupAsk=null;
let view=location.hash==="#admin"?"admin":"shop";
if(!ready){P=SEED.map((s,i)=>({id:"p"+(i+1),name:s[0],emoji:s[1],cat:CATS[s[2]][0],price:s[3],unit:s[4],inStock:i!==5&&i!==12,ord:i}));loaded=true} /* sample products shown until Firebase is connected */
const $=document.getElementById("app");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const off=p=>p.mrp>p.price?Math.round((p.mrp-p.price)/p.mrp*100):0;
const prof=p=>{const c=COST[p.id],t=[];if(off(p))t.push(off(p)+"% off MRP");if(c!=null&&c!==""&&p.price>0){const g=p.price-c;t.push("Profit ₹"+g+" per item ("+Math.round(g/p.price*100)+"%)")}return t.join(" · ")||"Add MRP and purchase price to see discount and profit"};
const norm=t=>String(t||"").toLowerCase().replace(/\s+/g,"");
const findDup=(n,u,skip)=>P.find(p=>p.id!==skip&&norm(p.name)===norm(n)&&norm(p.unit)===norm(u));
const editModal=()=>{const p=P.find(x=>x.id===editId);if(!p)return"";return`<div class="ov" data-a="ecancel"><div class="dr"><h2>Edit product</h2><div class="f"><label for="en">Name</label><input id="en" value="${esc(p.name)}"><label for="ee">Emoji</label><input id="ee" value="${esc(p.emoji||"")}" maxlength="4"><label for="eu">Unit</label><input id="eu" value="${esc(p.unit||"")}"><label for="ec">Category</label><select id="ec" class="fi">${CATS.map(c=>`<option${c[0]===p.cat?" selected":""}>${esc(c[0])}</option>`).join("")}</select></div><div class="err" id="eerr"></div><button class="big" data-a="esave">Save changes</button><button class="ghost" data-a="ecancel" style="width:100%;margin-top:10px">Cancel</button></div></div>`};
const dupModal=()=>`<div class="ov" data-a="dupno"><div class="dr"><div style="font-size:48px;text-align:center">⚠️</div><h2 style="text-align:center">Duplicate item</h2><p style="text-align:center;margin:8px 0 12px">${esc(dupAsk.msg)}</p><div class="ci"><span class="e">${pic(dupAsk.ex)}</span><div class="t">${esc(dupAsk.ex.name)}<small>${esc(dupAsk.ex.unit)} · ${rs(dupAsk.ex.price)} · ${dupAsk.ex.inStock?"In stock":"Sold out"}</small></div></div><button class="big" data-a="dupyes">${esc(dupAsk.cta)}</button><button class="ghost" data-a="dupno" style="width:100%;margin-top:10px">Cancel</button></div></div>`;
const svOf=a=>(a||[]).reduce((x,i)=>x+(num(i.mrp)>num(i.price)?(num(i.mrp)-num(i.price))*num(i.qty):0),0);
const num=v=>Number.isFinite(+v)?+v:0,rs=n=>"₹"+num(n),val=i=>document.getElementById(i).value.trim(),showErr=(i,t)=>{document.getElementById(i).textContent=t};
const cnt=()=>P.reduce((n,p)=>n+(cart[p.id]||0),0),tot=()=>P.reduce((t,p)=>t+p.price*(cart[p.id]||0),0),fees=s=>s>=S.free?0:S.fee;
const pic=p=>p.img?`<img src="${esc(p.img)}" alt="${esc(p.name)}">`:esc(p.emoji||"🛒");
const prune=()=>P.forEach(p=>{if(!p.inStock&&cart[p.id])delete cart[p.id]});
const toast=m=>{tm=m;render();setTimeout(()=>{tm="";render()},1800)};
const shrink=f=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,480/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext("2d").drawImage(im,0,0,c.width,c.height);res(c.toDataURL("image/jpeg",.75))};im.onerror=rej;im.src=r.result};r.readAsDataURL(f)});

/* ---------- live data (shared by every visitor) ---------- */
function soft(){const t=document.activeElement&&document.activeElement.tagName;if(view==="admin"&&user&&(t==="INPUT"||t==="SELECT"))return;render()}
if(ready){
 onSnapshot(collection(db,"products"),s=>{P=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.ord||0)-(b.ord||0));loaded=true;soft()},()=>{loaded=true;toast("Could not load products")});
 onSnapshot(doc(db,"settings","store"),s=>{if(s.exists())S={...S,...s.data()};soft()});
 let u1,u2,u3;
 onAuthStateChanged(auth,u=>{user=u;u1&&u1();u2&&u2();u3&&u3();O=[];A=[];COST={};
  if(u){u3=onSnapshot(collection(db,"costs"),s=>{COST={};s.docs.forEach(d=>{COST[d.id]=d.data().cost});soft()},()=>{});u1=onSnapshot(query(collection(db,"orders"),orderBy("at","desc")),s=>{O=s.docs.map(d=>d.data());soft()},()=>{});
        u2=onSnapshot(query(collection(db,"applications"),orderBy("at","desc")),s=>{A=s.docs.map(d=>d.data());soft()},()=>{})}
  render()});
}

/* ---------- views ---------- */
const nav=()=>"";
const ms=t=>{if(!S.free)return"";const p=Math.min(100,Math.round(t/S.free*100)),ok=t>=S.free;return`<div class="ms"><div class="mt">${ok?"🎉 You unlocked <b>FREE delivery</b>!":`🛵 Add <b>${rs(S.free-t)}</b> more for <b>FREE delivery</b>`}</div><div class="mbar"><u style="width:${p}%"></u></div><div class="mk"><span>₹0</span><span>${ok?"✅ ":""}Free delivery ${rs(S.free)}</span></div></div>`};
const C=(e,t,d)=>`<div class="icard"><span>${e}</span><h3>${t}</h3><p>${d}</p></div>`;
const info=()=>`<section id="delivery" class="delivery-section"><p class="section-label">CONVENIENT SHOPPING</p><h2>Home Delivery</h2><p class="delivery-description">Can’t visit the shop? We provide home delivery every day after 6:00 PM.</p><div class="delivery-info">${[["🕕","Delivery Time","Every day after 6:00 PM"],["📞","Order by Phone","Call us to place your order"],["📍","Nearby Delivery","Delivery available around the shop"]].map(x=>`<div class="delivery-card"><div class="delivery-icon">${x[0]}</div><h3>${x[1]}</h3><p>${x[2]}</p></div>`).join("")}</div><a href="tel:${PH}" class="primary-button">📞 Call to Order</a></section>
<section class="location-section"><p class="section-label">FIND US</p><h2>Visit SS Stores</h2><p class="location-text">📍 Pavanandhiyar Main Road,<br>Opposite to Park,<br>Kamarajapuram, Sembakkam,<br>Chennai - 73</p><div class="location-buttons"><a href="https://www.google.com/maps/search/?api=1&amp;query=sakthi%20sarveswara+Stores+Kamarajapuram+Sembakkam+Chennai" target="_blank" rel="noopener" class="maps-button">📍 Click here to get shop location</a></div></section>
<section id="contact" class="section contact-section"><p class="section-label">GET IN TOUCH</p><h2>Contact Us</h2><p class="section-description">We’re here to help with your everyday grocery needs.</p><div class="contact-info"><div class="contact-card"><div class="contact-icon">📞</div><h3>Call Us</h3><a href="tel:${PH}">${PH}</a></div><div class="contact-card"><div class="contact-icon">🕐</div><h3>Store Hours</h3><p>Every day<br>7:00 AM - 9:00 PM</p></div><div class="contact-card"><div class="contact-icon">🛵</div><h3>Home Delivery</h3><p>Every day<br>After 6:00 PM</p></div></div></section>
<section id="work-with-us" class="section work-section"><p class="section-label">JOIN OUR TEAM</p><h2>Work With Us</h2>${work?`<p class="section-description">Interested in working with SS Stores? Fill in your details below.</p><div class="job-form"><div class="form-group"><label for="wn">Full Name</label><input id="wn" placeholder="Enter your full name" autocomplete="name"></div><div class="form-row"><div class="form-group"><label for="wp">Phone Number</label><input id="wp" type="tel" placeholder="Enter your phone number"></div><div class="form-group"><label for="wa">Age</label><input id="wa" type="number" placeholder="Enter your age" min="18" max="70"></div></div><div class="form-group"><label for="wr">Area</label><input id="wr" placeholder="Enter your area"></div><div class="form-group"><label for="we">Experience / Qualifications</label><textarea id="we" rows="4" placeholder="Tell us about your experience or qualifications"></textarea></div><div class="form-group"><label for="wv">Availability</label><select id="wv"><option value="">Select availability</option><option value="Full Time">Full Time</option><option value="Part Time">Part Time</option><option value="Flexible">Flexible</option></select></div><div class="err" id="ape"></div><button class="primary-button" data-a="apply">Apply Now</button><button class="ghost" data-a="wclose" style="width:100%;margin-top:10px">Close</button></div>`:`<p class="section-description" style="margin-bottom:20px">Interested in working with SS Stores? Tap the button to apply.</p><button class="primary-button" data-a="wopen">Work With Us</button>`}</section>
<footer><h3>SS Stores</h3><p>Sakthi Sarveswara Stores</p><p>© 2026 SS Stores. All Rights Reserved.</p></footer>`;

function cartView(){
 const items=P.filter(p=>cart[p.id]);
 let h=`<div class="ov"><div class="dr"><div class="row"><h2 class="sp">Your cart</h2><button class="ghost" data-a="close">Close</button></div>`;
 if(!items.length)return h+`<div class="empty">Your cart is empty. Add something fresh.</div></div></div>`;
 h+=ms(tot())+items.map(p=>`<div class="ci"><span class="e">${pic(p)}</span><div class="t">${esc(p.name)}<small>${esc(p.unit)} · ${rs(p.price)}${off(p)?` <s>${rs(p.mrp)}</s>`:""}</small></div><div class="step"><button data-a="dec" data-v="${p.id}" aria-label="Remove one">−</button><span>${cart[p.id]}</span><button data-a="inc" data-v="${p.id}" aria-label="Add one">+</button></div></div>`).join("");
 const t=tot(),fee=fees(t),sv=items.reduce((a,p)=>a+(p.mrp>p.price?(p.mrp-p.price)*cart[p.id]:0),0),mt=t+sv;
 return h+`<div class="sum"><span>Items</span><span>${sv?`<s class="mrp">${rs(mt)}</s> `:""}${rs(t)}</span></div>${sv?`<div class="savebox">🎉 You save ${rs(sv)} on this order!</div>`:""}<div class="sum"><span>Delivery</span><span>${fee?rs(fee):"Free"}</span></div><div class="sum tot"><span>Total</span><span>${rs(t+fee)}</span></div><div class="f"><input id="cn" placeholder="Your name" autocomplete="name"><input id="cp" placeholder="Phone number" inputmode="tel" autocomplete="tel"><input id="ca" placeholder="Delivery address" autocomplete="street-address"></div><button class="ghost locbtn" id="locb" data-a="loc">${loc?"✅ Location added (tap to update)":"📍 Share my location"}</button><p class="subt" id="locst" style="text-align:left;margin:6px 0 4px">${loc?"Your location will be sent to the store with your order.":"Optional, but it helps us find your home faster. Used only for this delivery."}</p><div class="payopt"><b>Payment</b><label class="po"><input type="radio" name="pay" value="cod"${payMode==="cod"||!S.upi?" checked":""}> Cash on delivery</label>${S.upi?`<label class="po"><input type="radio" name="pay" value="upi"${payMode==="upi"?" checked":""}> Pay by UPI (GPay, PhonePe, Paytm)</label>`:""}</div><div class="err" id="ce"></div><button class="big" data-a="order">Order Now · ${rs(t+fee)}</button></div></div>`}

function shop(){
 prune();
 const list=P.filter(p=>(cat==="All"||p.cat===cat)&&p.name.toLowerCase().includes(q.toLowerCase())),c=CATS.find(x=>x[0]===cat),n=cnt();
 const card=p=>{const k=cart[p.id]||0,b=!p.inStock?`<button class="plus" disabled aria-label="Sold out">+</button>`:k?`<div class="step"><button data-a="dec" data-v="${p.id}" aria-label="Remove one">−</button><span>${k}</span><button data-a="inc" data-v="${p.id}" aria-label="Add one">+</button></div>`:`<button class="plus" data-a="inc" data-v="${p.id}" aria-label="Add ${esc(p.name)}">+</button>`;
  return`<div class="pc${p.inStock?"":" out"}"><span class="org">${p.inStock?"In stock":"Sold out"}</span>${off(p)?`<span class="off">${off(p)}% OFF</span>`:""}<div class="im">${pic(p)}</div><div class="in"><div class="nm">${esc(p.name)}</div><div class="un">${esc(p.unit)}</div><div class="pr"><div class="pp"><b>${rs(p.price)}</b>${off(p)?`<s class="mrp">${rs(p.mrp)}</s>`:""}</div>${b}</div></div></div>`};
 const catCards=CATS.map(x=>`<button class="product-card${x[0]===cat?" on":""}" data-a="cat" data-v="${esc(x[0])}"><div class="product-icon">${x[1]}</div><h3>${esc(x[0])}</h3><p>${esc(x[2])}</p></button>`).join("");
 return`<header class="header"><div class="logo"><span>ss</span><div><h1>SS Stores</h1><p>Sakthi Sarveswara Stores</p></div></div><nav><a href="#home">Home</a><a href="#products">Products</a><a href="#delivery">Delivery</a><a href="#contact">Contact</a><a href="#work-with-us">Work With Us</a></nav><div class="hbtns"><button class="ib" data-a="cart" aria-label="Open cart">🛒${n?`<span class="dot">${n}</span>`:""}</button><button class="ib" data-a="admin" aria-label="Owner login">👤</button></div></header>
${ready?"":`<div class="notice">⚙️ Firebase is not set up yet. Open script.js and paste your Firebase details at the top.</div>`}
<main><section id="home" class="hero"><div class="hero-content"><p class="welcome">WELCOME TO SS STORES</p><h2>Your Everyday<br>Grocery Store</h2><p class="hero-description">Quality provision and grocery essentials for your everyday needs.</p><div class="hero-buttons"><a href="#products" class="primary-button">Explore Products</a><a href="tel:${PH}" class="secondary-button">📞 Call Store</a></div></div></section>
<section class="delivery-badge"><div class="ic">🛵</div><div><strong>Home Delivery Available</strong><p>Daily after 6:00 PM</p></div></section>
<section id="products" class="section"><p class="section-label">SHOP WITH US</p><h2>Our Products</h2><p class="section-description">Everyday essentials for your home, all in one place.</p>
<div class="product-grid">${catCards}</div>
<div class="sbox"><span aria-hidden="true">🔍</span><input id="q" type="search" placeholder="Search for rice, dal, oil, soap…" value="${esc(q)}" aria-label="Search products"></div>
<div class="sh" id="items"><h3>${cat==="All"?"All Products":esc(cat)}</h3><div class="r"><span>${list.length} items</span>${cat!=="All"?`<button class="ghost" data-a="cat" data-v="All">Show all</button>`:""}</div></div>${c?`<p class="subt">${esc(c[2])}</p>`:""}
${!loaded&&ready?`<div class="empty">Loading products…</div>`:!list.length?`<div class="empty">${P.length?"Nothing matches your search. Try another word or category.":"Products will appear here soon."}</div>`:`<div class="grid">${list.map(card).join("")}</div>`}</section>
${info()}</main>
${n?`<button class="bar" data-a="cart"><span>${n} item${n>1?"s":""}</span><span>View cart · ${rs(tot())}</span><i class="mb"><u style="width:${S.free?Math.min(100,Math.round(tot()/S.free*100)):100}%"></u></i></button>`:""}
${open==="cart"?cartView():""}
${open==="wa"?`<div class="ov" data-a="close"><div class="dr"><div class="empty"><div style="font-size:54px">💬</div><h2>Almost done</h2>${savedAmt?`<p style="font-weight:700;color:var(--green);margin-bottom:8px">🎉 You saved ${rs(savedAmt)} on this order!</p>`:""}${upiLink?`<div class="upibox"><p><b>Step 1: Pay ${rs(upiAmt)} by UPI</b></p><p>UPI ID: <b>${esc(S.upi)}</b></p><button class="ghost" data-a="copyupi">Copy UPI ID</button><button class="ghost" data-a="copyamt">Copy amount</button><p class="subt" style="text-align:center;margin:6px 0">Open GPay, PhonePe or Paytm, choose "Pay to UPI ID", paste the ID and enter ${rs(upiAmt)}.</p><a class="secondary-button" href="${esc(upiLink)}">Or try opening your UPI app</a></div><p style="margin-bottom:10px"><b>Step 2:</b> send the order on WhatsApp.</p>`:`<p style="margin-bottom:14px">Tap the button to send this to the store owner on WhatsApp.</p>`}<a class="primary-button" target="_blank" rel="noopener" href="${esc(wa)}">Send on WhatsApp</a><br><button class="ghost" data-a="close" style="margin-top:10px">Close</button></div></div></div>`:""}`}

function adminView(){
 if(!user)return`<div class="wrap"><div class="login"><div class="brand"><div class="leaf">ss</div>SS Stores</div><h2 style="margin:14px 0 2px">Owner login</h2><p style="color:var(--mu);margin-top:0">Sign in with your phone number to manage stock and prices.</p><div class="f"><input id="lp" placeholder="Phone number" inputmode="tel" autocomplete="username"><input id="lw" type="password" placeholder="Password" autocomplete="current-password"></div><div class="err" id="le"></div><button class="big" data-a="login">Sign in</button><button class="ghost" data-a="shop" style="width:100%;margin-top:10px">Back to store</button></div></div>${nav()}`;
 let h=`<div class="wrap"><div class="top"><div class="brand"><div class="leaf">ss</div>Owner dashboard</div><div class="sp"></div><button class="ghost" data-a="shop">View store</button><button class="ghost" data-a="logout">Log out</button></div><div class="tabs"><button class="tab${tab==="inv"?" on":""}" data-a="tab" data-v="inv">Inventory</button><button class="tab${tab==="ord"?" on":""}" data-a="tab" data-v="ord">Orders (${O.length})</button><button class="tab${tab==="app"?" on":""}" data-a="tab" data-v="app">Applications (${A.length})</button></div>`;
 if(tab==="app")return h+(A.length?A.map(o=>`<div class="ord"><b>${esc(o.name)}</b> · ${esc(o.phone)}<br>Age ${esc(o.age)} · ${esc(o.area)} · ${esc(o.avail)}<br><span style="color:var(--mu)">${esc(o.exp)}</span><br><span style="color:var(--mu)">${esc(o.when)}</span></div>`).join(""):`<div class="empty">No job applications yet.</div>`)+`</div>${nav()}`;
 if(tab==="ord")return h+(O.length?O.map(o=>`<div class="ord"><b>${esc(o.name)}</b> · ${esc(o.phone)}<br><span style="color:var(--mu)">${esc(o.addr)}</span><br>${(o.items||[]).map(i=>`${esc(i.name)} × ${num(i.qty)} — ${num(i.mrp)>num(i.price)?`<s>${rs(num(i.mrp)*num(i.qty))}</s> `:""}${rs(num(i.price)*num(i.qty))}`).join("<br>")}${svOf(o.items)?`<br><b style="color:var(--green)">Customer saved ${rs(svOf(o.items))}</b>`:""}<br><b>Total ${rs(o.total)}</b> · ${o.pay==="upi"?"UPI (check your UPI app)":"Cash on delivery"} <span style="color:var(--mu)">· ${esc(o.when)}</span>${o.loc?`<br><a class="btn" style="margin-top:8px;padding:10px 16px;font-size:13px" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&amp;destination=${num(o.loc.lat)},${num(o.loc.lng)}">📍 Open customer location (directions)</a>`:""}</div>`).join(""):`<div class="empty">No orders yet. New customer orders show up here.</div>`)+`</div>${nav()}`;
 const inN=P.filter(p=>p.inStock).length;
 h+=`<div class="sumbox"><div><b style="font-size:16px;color:var(--g2)">${inN} in stock · ${P.length-inN} sold out</b><p style="margin:2px 0 0">Switch a product off to stop customers buying it. Changes show on every phone straight away.</p></div></div>
<div class="ab"><b class="full">Delivery settings</b><label for="sf">Delivery fee ₹</label><label for="sx">Free delivery from ₹</label><input class="fi" id="sf" type="number" min="0" value="${S.fee}"><input class="fi" id="sx" type="number" min="0" value="${S.free}"><button class="big full" data-a="sset">Save delivery settings</button></div>
<div class="ab"><b class="full">Payment options</b><label for="up">UPI ID (example: shop@okaxis)</label><label for="un2">Name shown in the UPI app</label><input class="fi" id="up" value="${esc(S.upi||"")}" placeholder="UPI ID"><input class="fi" id="un2" value="${esc(S.upiName||"")}" placeholder="Shop name"><p class="subt full" style="text-align:left;margin:0">Customers can always choose Cash on delivery. They see the UPI option only when a UPI ID is saved here.</p><button class="big full" data-a="pset">Save payment settings</button></div>
<div class="ab"><b class="full">Add a new product</b><input class="fi full" id="an" placeholder="Product name"><input class="fi" id="ae" placeholder="Emoji, e.g. 🥭" maxlength="4"><input class="fi" id="au" placeholder="Unit, e.g. 1 kg"><select class="fi" id="ac">${CATS.map(c=>`<option>${esc(c[0])}</option>`).join("")}</select><input class="fi" id="am" type="number" min="1" placeholder="MRP ₹"><input class="fi" id="ap" type="number" min="1" placeholder="Sale price ₹"><input class="fi" id="ak" type="number" min="0" placeholder="Purchase price ₹ (only you see)"><label class="fi full" for="af">📷 Product photo (optional)</label><input class="fi full" id="af" type="file" accept="image/*"><button class="big full" data-a="addp">Add product</button></div>`;
 if(loaded&&!P.length)h+=`<div class="empty">No products yet.<br><button class="big" data-a="seed" style="margin-top:10px">Add sample products</button></div>`;
 return h+P.map(p=>`<div class="ar"><div class="h"><div class="e">${pic(p)}</div><div class="t"><b>${esc(p.name)}</b><span>${esc(p.cat)} · ${esc(p.unit)}</span></div><span class="st ${p.inStock?"y":"n"}">${p.inStock?"In stock":"Sold out"}</span><button class="sw" role="switch" aria-checked="${!!p.inStock}" aria-label="In stock: ${esc(p.name)}" data-a="tog" data-v="${p.id}"></button></div><div class="pe"><label class="ph">📷 Photo<input type="file" accept="image/*" data-photo="${p.id}" hidden></label>${p.img?`<button class="ghost" data-a="rmimg" data-v="${p.id}">Remove photo</button>`:""}<button class="ghost" data-a="edit" data-v="${p.id}">Edit</button><button class="ghost" data-a="del" data-v="${p.id}">Delete</button></div><div class="pe3"><label>MRP ₹<input id="pm-${p.id}" type="number" min="1" value="${p.mrp||""}"></label><label>Sale price ₹<input id="pr-${p.id}" type="number" min="1" value="${p.price}"></label><label>Purchase ₹ (only you)<input id="pc-${p.id}" type="number" min="0" value="${COST[p.id]??""}"></label></div><div class="pe"><span class="prof">${prof(p)}</span><button data-a="price" data-v="${p.id}">Update prices</button></div></div>`).join("")+`</div>${editId?editModal():""}${dupAsk?dupModal():""}${nav()}`}

function render(){
 const f=document.activeElement,id=f&&f.id,pos=f&&f.selectionStart,sy=scrollY,pg0=document.querySelector(".product-grid"),sl=pg0?pg0.scrollLeft:0;
 $.innerHTML=(view==="admin"?adminView():shop())+(tm?`<div class="toast" role="status">${esc(tm)}</div>`:"");
 {const pg=document.querySelector(".product-grid");if(pg)pg.scrollLeft=sl}
 for(const k in wf){const w=document.getElementById(k);if(w&&w!==document.activeElement)w.value=wf[k]}
 if(id){const n=document.getElementById(id);if(n&&n.tagName==="INPUT"&&n.type!=="file"){n.focus();try{n.setSelectionRange(pos,pos)}catch{}}}
 scrollTo(0,sy)}
function go(v){view=v;open=null;history.replaceState(null,"",v==="admin"?"#admin":location.pathname);scrollTo(0,0);render()}
addEventListener("hashchange",()=>{const v=location.hash==="#admin"?"admin":"shop";if(v!==view){view=v;open=null;render()}});

/* ---------- events ---------- */
const wcap=e=>{const i=e.target.id;if(i&&(i.length===2&&(i[0]==="w"||i[0]==="c")||/^(an|ae|au|ac|am|ap|ak|en|ee|eu|ec)$/.test(i)))wf[i]=e.target.value};
$.addEventListener("input",e=>{wcap(e);if(e.target.id==="q"){q=e.target.value;render()}});
$.addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.target.id==="lw"||e.target.id==="lp")){const b=$.querySelector('[data-a="login"]');b&&b.click()}});
$.addEventListener("change",async e=>{wcap(e);if(e.target.name==="pay")payMode=e.target.value;const id=e.target.dataset&&e.target.dataset.photo;
 if(id&&user&&e.target.files[0]){try{await updateDoc(doc(db,"products",id),{img:await shrink(e.target.files[0])});toast("Photo updated")}catch{toast("Could not save photo")}}});

$.addEventListener("click",async e=>{
 const t=e.target.closest("[data-a]");if(!t)return;
 if(t.classList.contains("ov")&&e.target!==t)return;
 const a=t.dataset.a,v=t.dataset.v,pr=P.find(x=>x.id===v);
 try{switch(a){
  case"admin":return go("admin");
  case"shop":return go("shop");
  case"scroll":{const el=document.getElementById(v);el&&el.scrollIntoView({behavior:"smooth"});return}
  case"cats":{if(view!=="shop")go("shop");const c=document.getElementById("cats");c&&c.scrollIntoView({behavior:"smooth",block:"center"});return}
  case"cat":{cat=(cat===v&&v!=="All")?"All":v;render();const el=document.getElementById("items");el&&el.scrollIntoView({behavior:"smooth",block:"start"});return}
  case"cart":view="shop";open="cart";break;
  case"close":open=null;break;
  case"inc":if(pr&&pr.inStock)cart[v]=(cart[v]||0)+1;break;
  case"dec":cart[v]=(cart[v]||0)-1;if(cart[v]<=0)delete cart[v];break;
  case"copyupi":{try{await navigator.clipboard.writeText(S.upi||"");toast("UPI ID copied")}catch(err){toast("UPI ID: "+S.upi)}return}
  case"copyamt":{try{await navigator.clipboard.writeText(String(upiAmt));toast("Amount copied")}catch(err){toast("Amount: "+upiAmt)}return}
  case"loc":{const b=document.getElementById("locb"),st=document.getElementById("locst");
   if(!navigator.geolocation){if(st)st.textContent="This phone or browser cannot share location. Please type your full address.";return}
   if(b)b.textContent="Getting your location…";
   try{const p=await new Promise((res,rej)=>navigator.geolocation.getCurrentPosition(res,rej,{enableHighAccuracy:true,timeout:15000,maximumAge:0}));
    loc={lat:+p.coords.latitude.toFixed(6),lng:+p.coords.longitude.toFixed(6)};if(b)b.textContent="✅ Location added (tap to update)";if(st)st.textContent="Your location will be sent to the store with your order."}
   catch(err){loc=null;if(b)b.textContent="📍 Share my location";if(st)st.textContent=err&&err.code===1?"Location permission was denied. Please allow it in your browser settings, or type your full address.":"Could not get your location. Please type your full address."}
   return}
  case"order":{const nm=val("cn"),ph=val("cp"),ad=val("ca");
   if(!nm||ph.replace(/\D/g,"").length<10||!ad)return showErr("ce","Enter your name, a 10-digit phone number and your address.");
   prune();const items=P.filter(p=>cart[p.id]).map(p=>({name:p.name,qty:cart[p.id],price:p.price,mrp:p.mrp||0}));
   if(!items.length){open=null;break}
   const s=items.reduce((x,i)=>x+i.price*i.qty,0),fe=fees(s),total=s+fe;
   const usingUpi=payMode==="upi"&&!!S.upi,payTxt=usingUpi?"UPI (customer pays ₹"+total+")":"Cash on delivery";upiLink=usingUpi?"upi://pay?pa="+S.upi.trim()+"&pn="+encodeURIComponent(S.upiName||"SS Stores")+"&am="+total+"&cu=INR&tn="+encodeURIComponent("SS Stores order"):"";upiAmt=total;
   const fit=(t,w)=>t.length>w?t.slice(0,w-1)+".":t.padEnd(w),row=(a,b,c,d,e)=>String(a).padEnd(2)+" "+b+" "+String(c).padStart(3)+" "+String(d).padStart(5)+" "+String(e).padStart(6),tr=(l,v)=>l.padEnd(18)+String(v).padStart(15),line="-".repeat(33);
   const sv=svOf(items);savedAmt=sv;
   const table=[row("#",fit("Item",13),"Qty","Rate","Amt"),line].concat(items.map((i,n)=>row(n+1,fit(i.name,13),i.qty,i.price,i.price*i.qty)),[line,tr("Items total","₹"+s),tr("Delivery",fe?"₹"+fe:"Free")],sv?[tr("You saved","₹"+sv)]:[],[line,tr("TOTAL","₹"+total)]).join("\n");
   const m="*New Order - SS Stores*\n\n*Customer*\nName: "+nm+"\nPhone: "+ph+"\nAddress: "+ad+(loc?"\nLocation: https://www.google.com/maps?q="+loc.lat+","+loc.lng:"")+"\nPayment: "+payTxt+"\n\n*Order details*\n```\n"+table+"\n```";
   wa=`https://wa.me/${WA}?text=${encodeURIComponent(m)}`;
   if(ready)addDoc(collection(db,"orders"),{name:nm,phone:ph,addr:ad,loc:loc||null,pay:usingUpi?"upi":"cod",items,total,when:new Date().toLocaleString(),at:serverTimestamp()}).catch(()=>{});
   cart={};wf={};loc=null;open="wa";break}
  case"wopen":work=true;render();{const s=document.getElementById("work-with-us");s&&s.scrollIntoView({behavior:"smooth"})}return;
  case"wclose":work=false;break;
  case"apply":{const g=val,o={name:g("wn"),phone:g("wp"),age:g("wa"),area:g("wr"),exp:g("we"),avail:g("wv"),when:new Date().toLocaleString(),at:serverTimestamp()};
   if(!o.name||o.phone.replace(/\D/g,"").length<10||!o.age||!o.area||!o.avail)return showErr("ape","Please fill in your name, a 10-digit phone number, age, area and availability.");
   if(+o.age<18||+o.age>70)return showErr("ape","Age must be between 18 and 70.");
   if(ready)addDoc(collection(db,"applications"),o).catch(()=>{});
   const m=`*Job application - SS Stores*\nName: ${o.name}\nPhone: ${o.phone}\nAge: ${o.age}\nArea: ${o.area}\nExperience / Qualifications: ${o.exp||"-"}\nAvailability: ${o.avail}`;
   wa=`https://wa.me/${WA}?text=${encodeURIComponent(m)}`;wf={};work=false;open="wa";break}
  case"login":{if(!ready)return showErr("le","Firebase is not set up yet.");
   try{await signInWithEmailAndPassword(auth,toEmail(val("lp")),document.getElementById("lw").value)}catch{return showErr("le","Wrong phone number or password. Please try again.")}return}
  case"logout":await signOut(auth);return;
  case"tab":tab=v;break;
  case"tog":await updateDoc(doc(db,"products",v),{inStock:!pr.inStock});return toast(pr.name+(pr.inStock?" marked sold out":" is now in stock"));
  case"price":{const n=parseInt(document.getElementById("pr-"+v).value,10),m=parseInt(document.getElementById("pm-"+v).value,10),k=document.getElementById("pc-"+v).value;
   if(!(n>0))return toast("Enter a sale price above 0");
   if(m&&m<n)return toast("MRP must be the same as or more than the sale price");
   await updateDoc(doc(db,"products",v),{price:n,mrp:m>0?m:0});
   if(k!==""&&parseFloat(k)>=0)await setDoc(doc(db,"costs",v),{cost:parseFloat(k)});
   return toast(pr.name+" prices updated")}
  case"edit":["en","ee","eu","ec"].forEach(k=>delete wf[k]);editId=v;break;
  case"ecancel":["en","ee","eu","ec"].forEach(k=>delete wf[k]);editId=null;break;
  case"esave":{const p0=P.find(x=>x.id===editId);if(!p0)return;const nm=val("en"),un=val("eu")||"1 pc";
   if(!nm)return showErr("eerr","Please enter a product name.");
   const upd={name:nm,emoji:val("ee")||"🛒",unit:un,cat:document.getElementById("ec").value};
   const run=async()=>{await updateDoc(doc(db,"products",p0.id),upd);["en","ee","eu","ec"].forEach(k=>delete wf[k]);dupAsk=null;editId=null;toast("Product updated")};
   const ex=findDup(nm,un,p0.id);if(ex){dupAsk={msg:"Another item with the same name and unit already exists. Save anyway?",ex,cta:"Save anyway",run};render();return}
   await run();return}
  case"dupyes":{const r=dupAsk&&dupAsk.run;if(r)await r();return}
  case"dupno":dupAsk=null;break;
  case"pset":{const u=val("up").replace(/\s/g,""),nme=val("un2");if(u&&!/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(u))return toast("UPI ID looks wrong. Example: shopname@okaxis");await setDoc(doc(db,"settings","store"),{upi:u,upiName:nme},{merge:true});return toast("Payment settings saved")}
  case"sset":{const fee=parseInt(val("sf"),10),free=parseInt(val("sx"),10);if(!(fee>=0)||!(free>=0))return toast("Enter valid amounts");await setDoc(doc(db,"settings","store"),{fee,free},{merge:true});return toast("Delivery settings saved")}
  case"addp":{const n=val("an"),p=parseInt(val("ap"),10),mm=parseInt(val("am"),10),kk=val("ak");if(!n||!(p>0))return toast("Enter a name and a sale price");if(mm&&mm<p)return toast("MRP must be the same as or more than the sale price");
   const d={name:n,emoji:val("ae")||"🛒",cat:document.getElementById("ac").value,price:p,mrp:mm>0?mm:0,unit:val("au")||"1 pc",inStock:true,ord:-Date.now()},f=document.getElementById("af").files[0];
   const run=async()=>{if(f)d.img=await shrink(f);const ref=await addDoc(collection(db,"products"),d);if(kk!==""&&parseFloat(kk)>=0)await setDoc(doc(db,"costs",ref.id),{cost:parseFloat(kk)});["an","ae","au","ac","am","ap","ak"].forEach(k=>delete wf[k]);dupAsk=null;toast("Product added")};
   const ex=findDup(d.name,d.unit,null);if(ex){dupAsk={msg:"An item with the same name and unit is already in your list. Do you still want to add it?",ex,cta:"Add anyway",run};render();return}
   await run();return}
  case"del":if(confirm("Delete this product?")){await deleteDoc(doc(db,"products",v));await deleteDoc(doc(db,"costs",v)).catch(()=>{});toast("Product deleted")}return;
  case"rmimg":await updateDoc(doc(db,"products",v),{img:""});return;
  case"seed":for(let i=0;i<SEED.length;i++){const s=SEED[i];await setDoc(doc(db,"products","p"+(i+1)),{name:s[0],emoji:s[1],cat:CATS[s[2]][0],price:s[3],unit:s[4],inStock:true,ord:i})}return toast("Sample products added");
 }}catch(err){console.error(err);return toast("Something went wrong. Please try again.")}
 render()});

render();