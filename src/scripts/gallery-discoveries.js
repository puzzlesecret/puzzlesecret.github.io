import {RADIO_TRACK} from './gallery-radio.js';
import {readDiscoveryState,persistDiscoveryState,storeCardMarkers,CARD_KEY_PREFIX} from './gallery-collection-state.js';
const STORE = 'ps_gallery_discoveries_v1';
import { GALLERY_HALL as HALL } from './gallery-hall.js';
import { GRANDFATHER_CLOCK_FACE } from './gallery-grandfather-clock.js';
import { DISCOVERY_IDS as IDS, COLLECTIBLES, discoveryCardSVG } from './gallery-collectible-art.js';
import { buildCollectorCabinet, downloadKeepsake, addCabinetClose } from './gallery-collection.js';
import './gallery-collection.css';
export { discoveryCardSVG } from './gallery-collectible-art.js';
const TITLES = Object.fromEntries(IDS.map(id=>[id,COLLECTIBLES[id].title]));
const NEXT = { steam: 'clock', clock: 'mirror', mirror: 'frame', frame: 'chart', chart: 'radio' };
const NOTE = 'THE SEA FRAME OPENS AT THE LOWER CORNER.';
const COURSE = 'From B4: east 2 squares, north 1, west 1. North is the top of the chart.';
export function buildGalleryDiscoveries({ ctx, mats, tap, kettle, kettleHit, clock, radioVisual, frameHit, stoveVisual, recoverPaper, collectionExtras, onCollectionChange }) {
    const { THREE: T, scene, canvasTex, box, OBSTACLES, camera } = ctx;
    const raw=readDiscoveryState();
    let storageOK=raw.storageOK,pendingReveal=new Set();
    const earned=new Set(raw.earned);
    storeCardMarkers(earned);
    let dial = Number.isInteger(raw.dial) && raw.dial >= 550 && raw.dial <= 950 && raw.dial % 10 === 0 ? raw.dial : 550;
    let clockClosed=raw.clockReturned===true;
    let kettleMode = 'home', boil = 0, radioOn = false, current = null, returnFocus = null, navigationVisit=0,clockAmount = earned.has('clock')&&!clockClosed ? 1 : 0, frameAmount = earned.has('frame') ? 1 : 0, drawerAmount = earned.has('chart') ? 1 : 0, steamView = 0;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const save = () => {
        const result=persistDiscoveryState(earned,{dial,clockReturned:clockClosed});
        for(const id of result.earned)earned.add(id);
        storageOK=result.cardsSaved;
        return storageOK;
    };
    const B = (w, h, d, mat, x, y, z, parent = scene) => box(w, h, d, mat, x, y, z, 0, parent);
    const paper = new T.MeshStandardMaterial({ color: 0xe9ddc3, roughness: .95 });
    const ink = new T.MeshStandardMaterial({ color: 0x546856, roughness: .8 });
    const ghost = new T.MeshBasicMaterial({ visible: false });
    function label(text, w = 512, h = 256, reverse = false) { return canvasTex(w, h, (g) => { g.fillStyle = '#e9ddc3'; g.fillRect(0, 0, w, h); g.strokeStyle = '#84704d'; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = '#3d3325'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${Math.round(h * .105)}px Georgia`; if (reverse) {
        g.translate(w, 0);
        g.scale(-1, 1);
    } const lines = text.split('\n'); lines.forEach((s, i) => g.fillText(s, w / 2, h * (.5 + (i - (lines.length - 1) / 2) * .16), w - 42)); }); }
    function panel(texture, w, h, parent, x, y, z, ry = 0) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: texture, roughness: .8, side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; }
    function hit(parent, w, h, d, x, y, z, id, name) { const m = B(w, h, d, ghost, x, y, z, parent); tap(m, 'gdiscovery', name, { discovery: id }); return m; }
    // A normal landscape behind clear glass; the ship is a separate etched layer.
    const painting = new T.Group();
    painting.name = 'Landscape with etched glass';
    painting.position.set(3.94, 1.52, 2.12);
    painting.rotation.y = -Math.PI / 2;
    scene.add(painting);
    B(.86, .70, .055, mats.woodDark, 0, 0, 0, painting);
    const landscape = canvasTex(640, 480, (g, w, h) => {
        const sky = g.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#8fa6b4');
        sky.addColorStop(.6, '#e2c8a1');
        sky.addColorStop(1, '#546b62');
        g.fillStyle = sky;
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#d9cfb2';
        g.beginPath();
        g.arc(490, 105, 38, 0, Math.PI * 2);
        g.fill();
        for (let n = 0; n < 4; n++) {
            g.fillStyle = ['#81918c', '#677f76', '#4e695d', '#3c5549'][n];
            g.beginPath();
            g.moveTo(0, 230 + n * 47);
            for (let x = 0; x <= w; x += 10)
                g.lineTo(x, 230 + n * 47 + Math.sin(x / (85 - n * 12) + n) * 36);
            g.lineTo(w, h);
            g.lineTo(0, h);
            g.fill();
        }
        g.fillStyle = '#d5c5a7';
        g.beginPath();
        g.moveTo(295, 300);
        g.bezierCurveTo(420, 360, 200, 400, 320, 480);
        g.lineTo(420, 480);
        g.bezierCurveTo(270, 400, 480, 365, 295, 300);
        g.fill();
        g.strokeStyle = 'rgba(42,52,45,.14)';
        for (let y = 2; y < h; y += 5) {
            g.beginPath();
            g.moveTo(0, y);
            g.lineTo(w, y);
            g.stroke();
        }
    });
    panel(landscape, .77, .61, painting, 0, 0, .032);
    const clearGlass=new T.Mesh(new T.PlaneGeometry(.77,.61),new T.MeshStandardMaterial({color:0xe5eee8,transparent:true,opacity:.045,roughness:.1,metalness:.12,depthWrite:false}));clearGlass.position.z=.036;clearGlass.raycast=()=>{};painting.add(clearGlass);
    const etch = canvasTex(640, 480, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#f6f1df'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(145, 310); g.lineTo(495, 310); g.lineTo(440, 367); g.lineTo(210, 367); g.closePath(); g.moveTo(320, 90); g.lineTo(320, 310); g.moveTo(305, 112); g.lineTo(175, 290); g.lineTo(305, 290); g.closePath(); g.moveTo(338, 144); g.lineTo(467, 290); g.lineTo(338, 290); g.closePath(); g.stroke(); g.beginPath(); g.arc(525, 402, 25, 0, Math.PI * 2); g.moveTo(525, 382); g.lineTo(525, 402); g.lineTo(541, 410); g.stroke(); });
    const glass = panel(etch, .77, .61, painting, 0, 0, .039);
    glass.name = 'Steam revealed ship engraving';
    glass.material.transparent = true;
    glass.material.opacity = 0;
    glass.material.depthWrite = false;
    glass.raycast = () => { };
    hit(painting, .88, .72, .06, 0, 0, .04, 'steam', 'The landscape glass');
    const steam = new T.Group();
    steam.name = 'Kettle steam';
    scene.add(steam);
    const puffTexture = canvasTex(64, 64, (g, w, h) => { const a = g.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2); a.addColorStop(0, 'rgba(245,242,225,.60)'); a.addColorStop(1, 'rgba(245,242,225,0)'); g.fillStyle = a; g.fillRect(0, 0, w, h); });
    for (let i = 0; i < 10; i++) {
        const p = new T.Sprite(new T.SpriteMaterial({ map: puffTexture, transparent: true, opacity: 0, depthWrite: false }));
        p.scale.set(.18, .23, 1);
        steam.add(p);
    }
    const home = kettle.position.clone(), originalKettleRaycast = kettleHit.raycast, noRay = () => { }, heldTarget = new T.Vector3(), offset = new T.Vector3(0, .13, 0), clockOffset = new T.Vector3();
    const hot = stoveVisual.kettleRest.getWorldPosition(new T.Vector3());
    // The back note is on the clock itself, not substituted for its existing face.
    const clockBase = clock.position.clone(), clockYaw = clock.rotation.y;
    const backNote = panel(label('THE SEA FRAME\nOPENS AT THE\nLOWER CORNER.', 512, 384, true), .37, .43, clock, 0, 1.17, -.157, Math.PI);
    backNote.name = 'Reversed note on clock back';
    hit(clock, .14, .27, .12, -.18, .15, .19, 'clock', 'Pull the clock’s lower corner');
    // Existing Volume2 cover is the cabinet door and keeps its Planned label.
    const cover = frameHit.parent, coverWorld = cover.position.clone(), pivot = new T.Group();
    pivot.name = 'Crooked cover hinge';
    pivot.position.copy(coverWorld);
    pivot.rotation.y = Math.PI / 2;
    pivot.translateX(-.45);
    pivot.position.x += .28;
    scene.add(pivot);
    cover.removeFromParent();
    pivot.add(cover);
    cover.position.set(.45, 0, 0);
    cover.rotation.set(0, 0, -.06);
    const cabinet = new T.Group();
    cabinet.name = 'Cabinet behind planned sea cover';
    cabinet.position.copy(coverWorld).add(new T.Vector3(.10, 0, 0));
    cabinet.rotation.y = Math.PI / 2;
    scene.add(cabinet);
    B(.78, .97, .11, mats.woodDark, 0, 0, -.025, cabinet);
    B(.70, .86, .02, paper, 0, 0, .035, cabinet);
    for (const y of [-.43, -.05, .43])
        B(.73, .025, .14, mats.wood, 0, y, .07, cabinet);
    panel(label('A PRACTICE COURSE\nHarbour B4\nEast 2 · North 1 · West 1'), .61, .29, cabinet, 0, .20, .055);
    const cabinetBoat = B(.20, .035, .075, ink, 0, -.25, .09, cabinet);
    cabinetBoat.rotation.z = .04;
    hit(cabinet, .63, .32, .02, 0, .20, .10, 'frame', 'Read the cabinet course note');
    hit(cover, .14, .16, .11, .29, -.42, .11, 'frame', 'Loose lower corner of the sea frame');
    // A narrow coffee table sits outside the existing paper field and stair aisle.
    const table = new T.Group();
    table.name = 'Coffee table compass chart';
    table.position.set(-.45, 0, 1.64);
    scene.add(table);
    B(.84, .055, .62, mats.wood, 0, .53, 0, table);
    for (const x of [-.34, .34])
        for (const z of [-.22, .22])
            B(.05, .50, .05, mats.woodDark, x, .25, z, table);
    OBSTACLES.push({ x: -.45, z: 1.64, r: .45 });
    const chartTex = canvasTex(640, 640, (g, w, h) => {
        g.fillStyle = '#ddd8bb';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#b8c9c2';
        g.fillRect(75, 75, 490, 490);
        g.strokeStyle = '#7d8d7c';
        g.lineWidth = 2;
        for (let i = 0; i <= 5; i++) {
            const a = 75 + i * 98;
            g.beginPath();
            g.moveTo(a, 75);
            g.lineTo(a, 565);
            g.moveTo(75, a);
            g.lineTo(565, a);
            g.stroke();
        }
        g.font = '28px Georgia';
        g.fillStyle = '#374e49';
        g.textAlign = 'center';
        for (let i = 0; i < 5; i++) {
            g.fillText('ABCDE'[i], 124 + i * 98, 55);
            g.fillText(String(i + 1), 42, 138 + i * 98);
        }
        g.fillStyle = '#7f9573';
        for (const [x, y] of [[.3, .6], [3.5, 3.5], [3.7, 1.1]]) {
            g.beginPath();
            g.ellipse(124 + x * 98, 124 + y * 98, 40, 23, -.4, 0, Math.PI * 2);
            g.fill();
        }
        g.fillStyle = '#344b49';
        g.font = '24px Georgia';
        g.fillText('N ↑', 520, 36);
        g.fillText('Harbour B4', 205, 615);
        g.beginPath();
        g.arc(222, 418, 12, 0, Math.PI * 2);
        g.fill();
    });
    const chart = panel(chartTex, .73, .54, table, 0, .560, 0);
    chart.rotation.x = -Math.PI / 2;
    chart.name = 'Five by five practice chart';
    const boat = new T.Group();
    boat.name = 'Movable practice boat';
    table.add(boat);
    B(.085, .027, .035, ink, 0, 0, 0, boat);
    B(.006, .075, .006, mats.woodDark, 0, .04, 0, boat);
    const sail = panel(label(' '), .045, .05, boat, .019, .046, 0);
    sail.rotation.y = Math.PI / 2;
    let boatCell = earned.has('chart') ? 'C3' : 'B4';
    const drawer = new T.Group();
    drawer.name = 'Chart table prize compartment';
    table.add(drawer);
    B(.62, .065, .43, mats.woodDark, 0, .435, .04, drawer);
    panel(label('EVENING PROGRAMME\nDial 740'), .43, .24, drawer, 0, .471, .04).rotation.x = -Math.PI / 2;
    hit(table, .84, .16, .62, 0, .58, 0, 'chart', 'The coffee-table compass chart');
    // A physical hand mirror rests next to the chart, or reflects the back note.
    const mirror = new T.Group();
    mirror.name = 'Hand mirror';
    mirror.position.set(-.64, .62, 1.78);
    mirror.rotation.set(-1.2, 0, .25);
    scene.add(mirror);
    const rim = new T.Mesh(new T.TorusGeometry(.11, .014, 8, 32), mats.woodDark);
    mirror.add(rim);
    const mirrorFace = new T.Mesh(new T.CircleGeometry(.096, 32), new T.MeshStandardMaterial({ color: 0xb9d0cd, metalness: .65, roughness: .16, side: T.DoubleSide }));
    mirrorFace.position.z = .004;
    mirror.add(mirrorFace);
    B(.025, .14, .018, mats.woodDark, 0, -.16, 0, mirror);
    const reflectedNote = label('THE SEA FRAME\nOPENS AT THE\nLOWER CORNER.');
    hit(mirror, .25, .38, .06, 0, -.055, .025, 'mirror', 'The hand mirror');
    // Native dialog provides focus containment and inert background without new movement handlers.
    const style = document.createElement('style');
    style.textContent = `
    #gDiscovery{margin:auto;width:min(560px,calc(100vw - 24px));max-height:calc(100dvh - 32px);box-sizing:border-box;overflow:auto;border:1px solid #806644;border-radius:8px;padding:24px;background:#e9ddc3;color:#30291e;box-shadow:0 18px 65px #0009;font:18px/1.5 Georgia,serif}
    #gDiscovery::backdrop{background:#17181188}#gDiscovery h2{font:normal 29px/1.15 Georgia,serif;margin:0 0 14px}#gDiscovery p{margin:10px 0}#gDiscovery button,#gDiscovery a{font:inherit;color:inherit;border:1px solid #8a7351;background:#f6ecd8;border-radius:4px;padding:10px 14px;min-height:44px;cursor:pointer;text-decoration:none}#gDiscovery button:disabled{opacity:.55;cursor:default}#gDiscovery :focus-visible{outline:3px solid #365d55;outline-offset:3px}#gDiscovery .gd-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:16px}#gDiscovery .gd-status{font-style:italic;color:#445e50;min-height:1.5em}#gDiscovery .gd-art{width:100%;height:auto;display:block;border:1px solid #ac9874;margin:12px 0}#gDiscovery .gd-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;background:#d1d9c7;padding:8px;margin:12px 0}#gDiscovery .gd-grid button{padding:8px 0;background:#f3ecd8}#gDiscovery .gd-grid button[aria-pressed=true]{background:#4d6b61;color:#fff}#gDiscovery input[type=range]{width:100%;accent-color:#45645c;min-height:44px}#gDiscovery output{font-size:34px;display:block;text-align:center}#gDiscovery .gd-small{font-size:15px;color:#63563e}#gDiscovery .gd-note{background:#f8edcf;border:1px solid #b8a47a;padding:14px}#gDiscovery .gd-music-credit{color:inherit}#gDiscovery .gd-music-credit a{border:0;background:none;padding:0;min-height:0;text-decoration:underline}#gDiscovery .gd-collection{display:grid;grid-template-columns:1fr 1fr;gap:12px}#gDiscovery .gd-collection button{padding:4px}#gDiscovery svg{max-width:100%;height:auto}#gDiscovery .gd-close{margin-left:auto}
    @media(max-width:480px){#gDiscovery{padding:18px;font-size:17px}#gDiscovery h2{font-size:26px}}
  `;
    document.head.append(style);
    const dialog = document.createElement('dialog');
    dialog.id = 'gDiscovery';
    dialog.setAttribute('aria-labelledby', 'gdTitle');
    document.body.append(dialog);
    const el = (tag, text, cls) => { const n = document.createElement(tag); if (text != null)
        n.textContent = text; if (cls)
        n.className = cls; return n; };
    const button = (text, fn) => { const b = el('button', text); b.type = 'button'; b.addEventListener('click', fn); return b; };
    function close() { navigationVisit++;ctx.cancelGalleryWalk?.();if (dialog.open)
        dialog.close(); current = null; const f = returnFocus?.isConnected ? returnFocus : document.getElementById('gHud')?.querySelector('button:last-child'); f?.focus({ preventScroll: true }); returnFocus = null; }
    dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
    dialog.addEventListener('keydown', e => {
        if(e.key==='Tab'){
            const nodes=[...dialog.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled)')].filter(n=>n.getClientRects().length);
            const first=nodes[0],last=nodes.at(-1),active=document.activeElement;
            if(first&&((e.shiftKey&&(active===first||!dialog.contains(active)))||(!e.shiftKey&&(active===last||!dialog.contains(active))))){e.preventDefault();(e.shiftKey?last:first).focus();}
        }
        e.stopPropagation();
    });
    dialog.addEventListener('keyup', e => e.stopPropagation());
    dialog.addEventListener('click', e => { if (e.target === dialog) {
        const r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
            close();
    } });
    function shell(title) {
        navigationVisit++;ctx.cancelGalleryWalk?.();
        if (!dialog.open)
            returnFocus = document.activeElement;
        dialog.classList.remove('gd-cabinet','gd-reward');
        dialog.replaceChildren();
        const h = el('h2', title);
        h.id = 'gdTitle';
        h.tabIndex=-1;dialog.append(h);
        if (!dialog.open)
            dialog.showModal();
        return dialog;
    }
    const para = (text, cls) => { const n = el('p', text, cls); dialog.append(n); return n; };
    function actions(items) { const row = el('div', null, 'gd-actions'); for (const [text, fn] of items)
        row.append(button(text, fn)); const x = button('Back to the room', close); x.className = 'gd-close'; row.append(x); dialog.append(row); row.querySelector('button')?.focus({ preventScroll: true }); return row; }
    function picture(svg) { const n = el('div', null, 'gd-art'); n.innerHTML = svg; dialog.append(n); return n; }
    function award(id) { const fresh=!earned.has(id);earned.add(id);save();if(fresh){pendingReveal.add(id);ctx.showCaption('New keepsake: '+TITLES[id]+'.',5500);onCollectionChange?.(earned.size);}return fresh; }
    const NOTES = { steam: 'A ship is engraved in the glass. A small clock is scratched beside it. The glass hid the drawing until the steam reached it.', clock: 'There is a note on the back of the case. Its writing runs the other way. A hand mirror rests by the chart.', mirror: NOTE, frame: COURSE, chart: 'A programme slip in the table reads: Evening programme · Dial 740.', radio: 'A slow 1940s-style big-band performance fills the receiver. Your station is marked; you can stop or replay it whenever you like.' };
    const collectorCabinet=buildCollectorCabinet({getEarned:()=>[...earned],mergeEarned:ids=>{let count=0;for(const id of ids)if(IDS.includes(id)&&!earned.has(id)){earned.add(id);count++;}const saved=save();return {count,saved};},openCard:prize,explore:id=>open(id),close,shell,dialog,getStorageStatus:()=>storageOK,getExtras:collectionExtras,onChange:onCollectionChange});
    async function download(id,status,control){if(!earned.has(id))return;control.disabled=true;try{const format=await downloadKeepsake(id);if(status.isConnected)status.textContent=format==='PNG'?'Your keepsake image is ready.':'Saved as a vector image for this browser.';}catch{if(status.isConnected)status.textContent='The image could not be saved. Try again.';}finally{if(control.isConnected)control.disabled=false;}}
    function prize(id) {
      if(!earned.has(id))return;
      const fresh=pendingReveal.delete(id);current=id;shell(fresh?'A new keepsake':'Your keepsake');dialog.classList.add('gd-cabinet','gd-reward');addCabinetClose(dialog,close);
      const layout=el('div',null,'gc-reward-layout'+(fresh?' gc-reveal':'')),art=el('div',null,'gc-reward-art gc-card-art');art.innerHTML=discoveryCardSVG(id);
      const copy=el('div',null,'gc-reward-copy'),label=el('p',fresh?(earned.size===6?'Collection complete. Gallery seal earned.':'Added to your collection'):'Collected keepsake','gc-earned-label');label.setAttribute('role','status');copy.append(label,el('h3',TITLES[id]),el('p',NOTES[id],'gd-note'));
      const status=el('p',storageOK?'': 'Kept for this visit. Save a collection backup: browser storage is unavailable.','gc-message');status.setAttribute('role','status');copy.append(status);
      const row=el('div',null,'gd-actions'),saveButton=button('Save prize card',()=>download(id,status,saveButton));saveButton.className='gc-primary';row.append(saveButton,button('My collection',collection));
      const pin=button(collectorCabinet.isPinned(id)?'Unpin this card':'Feature this card',()=>{const saved=collectorCabinet.pin(id);pin.textContent=collectorCabinet.isPinned(id)?'Unpin this card':'Feature this card';status.textContent=saved?(collectorCabinet.isPinned(id)?'Featured in your cabinet.':'Card unpinned.'):'Featured for this visit. Browser storage is unavailable.';});pin.setAttribute('aria-pressed',String(collectorCabinet.isPinned(id)));pin.addEventListener('click',()=>pin.setAttribute('aria-pressed',String(collectorCabinet.isPinned(id))));row.append(pin);
      const journey=el('div',null,'gd-actions gc-journey-actions');
      if(id==='clock'||id==='mirror')journey.append(button('Return the clock to its place',()=>returnClock(true)));
      if(id!=='radio')journey.append(button('Look at the discovery in the room',()=>viewReveal(id)));
      if(id==='chart')journey.append(button('Replay the voyage',()=>{drawerClosed=true;boatCell='B4';render('chart');}));
      if(NEXT[id])journey.append(button('Follow the clue',()=>{close();open(NEXT[id]);}));
      if(id==='radio'){musicCredit(copy);journey.append(button(radioOn?'Stop music':'Play the station',()=>{setRadio(!radioOn);prize(id);}));}
      if(earned.size===6)row.append(button('View the Gallery seal',collectorCabinet.completion));
      journey.append(button('Back to the room',close));copy.append(row,journey);layout.append(art,copy);dialog.append(layout);dialog.querySelector('h2').focus({preventScroll:true});dialog.scrollTop=0;
    }
    function collection(){current='cards';collectorCabinet.open();}
    window.addEventListener('storage',event=>{if(event.key!==STORE&&!event.key?.startsWith(CARD_KEY_PREFIX)&&event.key!==null)return;const data=readDiscoveryState();for(const id of data.earned)earned.add(id);storeCardMarkers(earned);onCollectionChange?.(earned.size);if(dialog.open&&current==='cards'&&dialog.querySelector('.gc-hero'))collection();});
    onCollectionChange?.(earned.size);
    function menu() { current = 'menu'; shell('Small things worth finding'); para('Look at the ordinary things twice. Each discovery holds a note, a reveal or a prize card.'); const list = el('div', null, 'gd-collection'); for (const id of IDS) {
        const title = { steam: 'Kettle and landscape', clock: 'Clock’s lower corner', mirror: 'Hand mirror', frame: 'Crooked sea frame', chart: 'Coffee-table chart', radio: 'Radio dial' }[id], b = button((earned.has(id) ? '✓ ' : '') + title, () => { close(); open(id); });
        b.setAttribute('aria-label', title);
        b.setAttribute('aria-description', earned.has(id) ? 'Prize card already found' : 'Not yet found');
        list.append(b);
    } dialog.append(list); actions([['My prize cards', collection]]); }
    let radioState={status:'idle',playing:false};
    const radioMessage=()=>!radioOn?'The receiver is quiet.':radioState.status==='failed'?'The station could not load. Reload the room to try again.':radioState.status==='loading'?'Tuning in… loading the programme.':radioState.audible?'Now playing: In Your Arms — Kevin MacLeod.':radioState.playing?'The programme is paused while sound is off.':'The programme is ready. Enable sound to listen.';
    function musicCredit(parent=dialog){
      const p=el('p',null,'gd-small gd-music-credit');
      const title=el('a',RADIO_TRACK.title);title.href=RADIO_TRACK.source;
      const license=el('a','CC BY 4.0');license.href=RADIO_TRACK.license;
      p.append(title,' — Kevin MacLeod (incompetech.com). ',license,'. Modern 1940s-style big band, played through radio filtering.');parent.append(p);
      const status=el('p',radioMessage(),'gd-status');status.dataset.radioStatus='';status.setAttribute('role','status');parent.append(status);
    }
    function setRadio(on) {
      radioOn=!!on;
      ctx.playGalleryRadio(radioOn,state=>{radioState=state;const status=dialog.querySelector('[data-radio-status]');if(status)status.textContent=radioMessage();});
    }
    function render(id) {
        current = id;
        if (id === 'steam') {
            shell('The kettle and the glass');
            para('A normal landscape in a wooden frame. The glass is close enough for a small cloud of steam.');
            if (kettleMode === 'hot')
                para(boil < 6 ? 'The kettle is warming. You can watch from the room, or let it finish heating.' : 'Steam curls over the glass. A ship appears in the mist.', 'gd-status');
            else
                para(kettleMode === 'carried' ? 'You have the kettle. The circular plate on the stove is clear.' : 'The kettle has a handle, and the stove has a clear circular plate.', 'gd-status');
            const items = [];
            if (kettleMode === 'home')
                items.push(['Pick up the kettle', () => { kettleMode = 'carried'; render(id); }]);
            if (kettleMode === 'carried')
                items.push(['Place it on the hotplate', placeOnStove]);
            if (kettleMode === 'hot' && boil < 6)
                items.push(['Let it finish heating', () => { boil = 6; finishSteam(); }]);
            if (earned.has('steam'))
                items.push(['Inspect the ship and prize card', () => prize('steam')]);
            if (kettleMode === 'hot')
                items.push(['Watch the steam in the room',()=>{close();aim(3.55,1.3,2.5);}]);
            if (kettleMode !== 'home')
                items.push(['Return the kettle to its table', () => { kettleMode = 'home'; boil = 0; render(id); }]);
            actions(items);
            return;
        }
        if (id === 'clock') {
            shell('The clock’s loose lower corner');
            para('The hands keep their time even when the case is moved. The lower corner feels loose. A small pull leaves room to see its back.');
            actions(earned.has(id) ? [['Inspect the note and prize card', () => prize(id)], [clockClosed ? 'Pull the case forward' : 'Return the clock to its place', () => { if(!clockClosed)returnClock(true);else{clockClosed=false;save();render(id);} }]] : [['Pull the clock forward', () => { clockClosed = false; award(id); prize(id); }]]);
            return;
        }
        if (id === 'mirror') {
            shell('A hand mirror');
            para(earned.has('clock') ? 'The clock’s back note is written in reverse. The mirror is just the thing for it.' : 'A note behind the clock may give this mirror a job. Try the clock’s lower corner.');
            if (earned.has('clock')) {
                const n = el('canvas');
                n.width = 512;
                n.height = 180;
                const g = n.getContext('2d');
                g.fillStyle = '#eee2c7';
                g.fillRect(0, 0, 512, 180);
                g.translate(512, 0);
                g.scale(-1, 1);
                g.fillStyle = '#3b3327';
                g.font = '22px Georgia';
                g.textAlign = 'center';
                g.fillText('THE SEA FRAME OPENS', 256, 72);
                g.fillText('AT THE LOWER CORNER.', 256, 108);
                n.className = 'gd-art';
                n.setAttribute('role', 'img');
                n.setAttribute('aria-label', 'The reversed writing on the clock note');
                dialog.append(n);
            }
            actions(earned.has('clock') ? [['Hold mirror to the note', () => { mirrorAtClock = true; clockClosed = false; award(id); prize(id); }]] : [['Find the clock corner', () => { close(); open('clock'); }]]);
            return;
        }
        if (id === 'frame') {
            shell('The slightly crooked sea frame');
            para('The sea cover sits a little out of true. Its lower corner has a small grip. There may be something behind it.');
            actions(earned.has(id) ? [['Read the cabinet note and prize card', () => prize(id)], [cabinetClosed ? 'Open the cabinet' : 'Close the cabinet', () => { cabinetClosed = !cabinetClosed; render(id); }]] : [['Pull the frame’s lower corner', () => { cabinetClosed = false; award(id); prize(id); }]]);
            return;
        }
        if (id === 'chart') {
            shell('A small compass voyage');
            para('Place the model boat at the end of the practice course. Columns A–E run left to right; rows 1–5 run from the top. North is up.');
            para(earned.has('frame') ? COURSE : 'Harbour B4 is marked. A course note is kept behind the crooked sea frame.', 'gd-note');
            const grid = el('div', null, 'gd-grid');
            grid.setAttribute('role', 'group');
            grid.setAttribute('aria-label', 'Choose the boat’s destination');
            for (let row = 1; row <= 5; row++)
                for (const col of 'ABCDE') {
                    const cell = col + row;
                    const b = button(cell, () => { boatCell = cell; status.textContent='The boat is at '+cell+'.'; for (const n of grid.children)
                        n.setAttribute('aria-pressed', String(n.textContent === cell)); });
                    b.setAttribute('aria-label', 'Boat destination ' + cell);
                    b.setAttribute('aria-pressed', String(cell === boatCell));
                    grid.append(b);
                }
            dialog.append(grid);
            const status = para('The boat is at ' + boatCell + '.', 'gd-status');
            status.setAttribute('role', 'status');
            actions([['Check the course', () => { if (boatCell === 'C3') {
                        drawerClosed=false;award('chart');
                        prize('chart');
                    }
                    else
                        status.textContent = 'That is not the end of this course. Start at B4 and follow the three compass legs.'; }], ...(earned.has('chart') ? [['Read the programme slip', () => prize('chart')]] : []), ['Find the course note', () => { close(); open('frame'); }]]);
            return;
        }
        if (id === 'radio') {
            shell('The evening programme');
            musicCredit();
            para(earned.has('chart') ? 'The programme slip says: Dial 740.' : 'The radio has a numbered dial. There may be a programme setting in the chart table.', 'gd-note');
            const label = el('label', 'Radio station dial');
            label.htmlFor = 'gdDial';
            dialog.append(label);
            const range = el('input');
            range.id = 'gdDial';
            range.type = 'range';
            range.min = '550';
            range.max = '950';
            range.step = '10';
            range.value = String(dial);
            const output = el('output', String(dial));
            output.htmlFor = 'gdDial';
            range.addEventListener('input', () => { dial = Number(range.value); output.textContent = String(dial); save(); if (radioOn && dial !== 740)
                {setRadio(false);status.textContent='The receiver is quiet. Tune the programme setting to hear it again.';} });
            dialog.append(range, output);
            const status = para('', 'gd-status');
            status.setAttribute('role', 'status');
            actions([['Tune the station', () => { if (dial === 740) {
                        setRadio(true);
                        award(id);
                        prize(id);
                    }
                    else
                        status.textContent = 'No programme here. Look for the setting in the chart table’s compartment.'; }], ['Stop music', () => { setRadio(false); status.textContent = 'The receiver is quiet.'; }], ...(earned.has(id) ? [['View prize card', () => prize(id)]] : [])]);
            return;
        }
    }
    let cabinetClosed = false, drawerClosed=false, mirrorAtClock = earned.has('mirror')&&!clockClosed;
    function returnClock(showFront=false){
        clockClosed=true;mirrorAtClock=false;
        mirror.position.set(-.64,.62,1.78);mirror.rotation.set(-1.2,0,.25);mirror.scale.setScalar(1);
        mirrorFace.material.map=null;mirrorFace.material.needsUpdate=true;
        save();
        if(showFront){viewReveal('clock');ctx.showCaption('The clock is back in its place. Its face and front door are in view.',5500);}
    }
    function finishSteam() {
        award('steam');
        if (current === 'steam' && dialog.open)
            prize('steam');
    }
    function aim(x,y,z){const p=ctx.player.pos,dx=x-p.x,dz=z-p.z;ctx.setView(Math.atan2(-dx,-dz),Math.atan2(y-1.6,Math.hypot(dx,dz)));}
    function viewReveal(id){
        close();const visit=++navigationVisit;
        const stand=id==='steam'?[2.3,1.45]:id==='frame'?[-2.05,.3]:id==='clock'||id==='mirror'?[-3.05,HALL.standZ]:[-1.25,2.45];
        const target=id==='steam'?[3.55,1.3,2.5]:id==='frame'?[-3.8,1.6,.3]:id==='mirror'?[-3.02,1.3,HALL.propZ-.5]:id==='clock'?[HALL.clockX,GRANDFATHER_CLOCK_FACE.y,HALL.propZ-GRANDFATHER_CLOCK_FACE.z]:[-.45,.6,1.64];
        ctx.goThen(...stand,()=>{if(visit===navigationVisit)aim(...target);});
    }
    function placeOnStove(){
        close();
        const visit=++navigationVisit;
        ctx.goThen(2.3,1.45,()=>{
            if(visit!==navigationVisit)return;
            if(kettleMode==='carried'){kettleMode='hot';boil=0;}
            aim(3.55,1.3,2.5);render('steam');
        });
    }
    function open(id, corner = false) {
        if (!IDS.includes(id))
            return;
        if(dialog.open)close();
        ctx.cancelGalleryWalk?.();const visit=++navigationVisit;
        const pos = id === 'steam' ? (kettleMode === 'home' ? [.05, -1.75] : [2.3, 1.45]) : id === 'clock' ? [-3.05, HALL.standZ] : id === 'frame' ? [-2.05, .3] : id === 'radio' ? [-2.9, HALL.standZ] : [-1.25, 2.45];
        const look = id === 'steam' ? (kettleMode === 'home' ? [.9, .8, -1.52] : [3.55, 1.3, 2.5]) : id === 'clock' ? [HALL.clockX+.1, 1.2, HALL.propZ-.3] : id === 'frame' ? [-3.8, 1.6, .3] : id === 'radio' ? [HALL.radioX, 1, HALL.propZ] : [-.45, .6, 1.64];
        const show = () => { if(visit!==navigationVisit)return;if (id === 'steam' && !recoverPaper())
            return; const p = ctx.player.pos, dx = look[0] - p.x, dz = look[2] - p.z; ctx.setView(Math.atan2(-dx, -dz), Math.atan2(look[1] - 1.6, Math.hypot(dx, dz))); if (corner && (id === 'clock' || id === 'frame')) {
            if (id === 'clock')
                clockClosed = false;
            else
                cabinetClosed = false;
            award(id);
            prize(id);
        }
        else
            render(id); };
        ctx.goThen(pos[0], pos[1], show);
    }
    function approach(value, target, dt) { return reduced.matches ? target : value + (target - value) * (1 - Math.exp(-Math.min(.1, Math.max(0, dt)) * 6)); }
    function tick(dt, time) {
        const step = Number.isFinite(dt) ? Math.max(0, Math.min(.1, dt)) : 0;
        if (kettleMode === 'hot') {
            const wasWarming=boil<6;
            boil = Math.min(6, boil + step);
            if (wasWarming && boil >= 6)
                finishSteam();
        }
        const target = kettleMode === 'hot' ? hot : kettleMode === 'carried' ? heldTarget.set(.29, -.48, -.62).applyQuaternion(camera.quaternion).add(camera.position) : home;
        kettle.position.lerp(target, reduced.matches ? 1 : Math.min(1, step * 8));
        kettleHit.position.copy(kettle.position).add(offset);
        kettleHit.raycast = kettleMode === 'carried' ? noRay : originalKettleRaycast;
        steamView = approach(steamView, kettleMode === 'hot' && boil >= 6 ? 1 : 0, step);
        glass.material.opacity = earned.has('steam') ? .88 : steamView * .88;
        steam.children.forEach((p, i) => { const u = reduced.matches ? i / 10 : ((time * .30 + i / 10) % 1); p.position.set(hot.x - .1 + u * .8, hot.y + .20 + u * .60, hot.z - .1 - u * .8); p.material.opacity = steamView * (1 - u) * .85; p.scale.setScalar(.16 + u * .28); });
        clockAmount = approach(clockAmount, earned.has('clock') && !clockClosed ? 1 : 0, step);
        clock.position.copy(clockBase).add(clockOffset.set(.15 * clockAmount, 0, -.46 * clockAmount));
        clock.rotation.y = clockYaw + clockAmount * 1.8;
        frameAmount = approach(frameAmount, earned.has('frame') && !cabinetClosed ? 1 : 0, step);
        pivot.rotation.y = Math.PI / 2 - frameAmount * 1.35;
        cover.rotation.z = -.06 * (1 - frameAmount);
        drawerAmount = approach(drawerAmount, earned.has('chart')&&!drawerClosed ? 1 : 0, step);
        drawer.position.z = .35 * drawerAmount;
        boat.position.set((boatCell.charCodeAt(0) - 65 - 2) * .146, .585, (Number(boatCell[1]) - 3) * .108);
        if (mirrorAtClock) {
            mirror.position.set(-3.02, 1.3, HALL.propZ-.5);
            mirror.rotation.set(0, Math.PI+.05, 0);
            mirror.scale.setScalar(1.5);
            mirrorFace.material.map = reflectedNote;
            mirrorFace.material.needsUpdate = true;
            mirrorAtClock = false;
        }
        radioVisual.setState(dial,radioOn);

    }
    return { open, menu, collection, tick, placeOnStove, returnClock, get isOpen() { return dialog.open; }, get earned() { return [...earned]; }, inspect: () => ({ earned: [...earned], kettleMode, boil, dial, radioOn, clockAmount, frameAmount, drawerAmount, steamView, boatCell }) };
}
