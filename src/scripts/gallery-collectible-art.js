export const DISCOVERY_IDS = Object.freeze(['steam','clock','mirror','frame','chart','radio']);
export const COLLECTIBLES = Object.freeze({
  steam:{title:'The ship on glass',object:'Kettle & glass',lines:['The ship','on glass'],caption:'A little warmth. A hidden world.',accent:'#9dc9bd'},
  clock:{title:'The clock’s other side',object:'Grandfather clock',lines:['The clock’s','other side'],caption:'Every old thing has another story.',accent:'#e6b978'},
  mirror:{title:'A reflected note',object:'Hand mirror',lines:['A reflected','note'],caption:'A different way of looking.',accent:'#c4c5ed'},
  frame:{title:'Behind the crooked frame',object:'The sea frame',lines:['Behind the','crooked frame'],caption:'There is more beyond the picture.',accent:'#9dc4dc'},
  chart:{title:'A small voyage',object:'Compass & chart',lines:['A small','voyage'],caption:'Small journeys leave their mark.',accent:'#9dd2c1'},
  radio:{title:'Evening on the air',object:'Walnut radio',lines:['Evening','on the air'],caption:'A room, a tune, a moment kept.',accent:'#e6ba86'},
});
export const escapeCardText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
let serial=0;
function scene(id,p){
 const wood=`url(#${p}wood)`,gold=`url(#${p}gold)`,glass=`url(#${p}glass)`;
 const stars='<g fill="#c8d7cb" opacity=".42"><circle cx="130" cy="87" r="2"/><circle cx="577" cy="116" r="2"/><circle cx="556" cy="62" r="1.4"/><circle cx="187" cy="145" r="1.4"/></g>';
 const wall='<path d="M0 500h640v100H0z" fill="#15363b"/><path d="M0 503h640M90 504l-30 96M550 504l45 96" stroke="#8aa39a" stroke-opacity=".25"/>';
 const wave='<path d="M18 400q50-18 100 0t100 0t100 0t100 0t100 0t100 0M0 425q50-18 100 0t100 0t100 0t100 0t100 0t100 0M30 453q50-18 100 0t100 0t100 0t100 0t100 0" fill="none" stroke="#9fc6bc" stroke-opacity=".32" stroke-width="2"/>';
 if(id==='clock')return `${stars}${wall}<ellipse cx="328" cy="545" rx="166" ry="22" fill="#061c21" opacity=".7"/>
 <g stroke="#352b23" stroke-width="3"><path d="M222 512V150Q222 54 320 45Q418 54 418 150V512Z" fill="${wood}"/>
 <path d="M206 512h228v32H206zM216 489h208v23H216zM234 245h172v228H234z" fill="${wood}"/>
 <path d="M215 142Q216 42 320 31Q424 42 425 142" fill="none" stroke="${gold}" stroke-width="8"/>
 <path d="M229 248h182M229 465h182" stroke="${gold}" stroke-width="5"/>
 <path d="M253 270h134v177H253z" fill="#0b2025"/><path d="M262 276h116v165H262z" fill="${glass}"/>
 <path d="M281 275v104M359 275v104" stroke="#b79b63" stroke-width="2"/>
 <rect x="269" y="330" width="22" height="65" rx="8" fill="${gold}"/><rect x="349" y="330" width="22" height="65" rx="8" fill="${gold}"/>
 <path d="M320 264v144" stroke="#c5aa72" stroke-width="5"/><circle cx="320" cy="414" r="30" fill="${gold}"/><circle cx="320" cy="414" r="23" fill="none" stroke="#795e35" stroke-width="2"/>
 <path d="M267 284l95 135" stroke="#d1dfd7" stroke-width="9" opacity=".13"/>
 <circle cx="320" cy="169" r="76" fill="#d3b47a"/><circle cx="320" cy="169" r="68" fill="#efe5ce" stroke="#6f603f" stroke-width="2"/>
 <g stroke="#69654d" stroke-width="2">${Array.from({length:12},(_,i)=>`<path d="M320 105v8" transform="rotate(${i*30} 320 169)"/>`).join('')}</g>
 <g fill="#3d4033" stroke="none" font-family="Georgia,serif" font-size="15" text-anchor="middle"><text x="320" y="126">XII</text><text x="365" y="174">III</text><text x="320" y="222">VI</text><text x="275" y="174">IX</text></g>
 <path d="M320 169l-28-22M320 169l35-31" stroke="#273b37" stroke-width="5" stroke-linecap="round"/><circle cx="320" cy="169" r="6" fill="${gold}"/>
 <path d="M251 478h138v17H251z" fill="#8d643d"/><circle cx="397" cy="368" r="4" fill="${gold}"/>
 <path d="M240 263v193M400 263v193" stroke="#aa8150" stroke-width="3"/></g>`;
 if(id==='radio')return `${stars}${wall}<path d="M106 456h432v24H106zM132 480h18v95h-18zM491 480h18v95h-18z" fill="${wood}" stroke="#2b2922" stroke-width="3"/>
 <ellipse cx="321" cy="459" rx="218" ry="17" fill="#0b2025"/>
 <path d="M123 430V230Q123 143 207 143H435Q519 143 519 230V430Z" fill="${wood}" stroke="#382c22" stroke-width="6"/>
 <path d="M138 419V231Q138 160 207 160H435Q504 160 504 231V419Z" fill="none" stroke="#b1915a" stroke-width="3"/>
 <path d="M154 407V241Q154 190 208 190h119v217Z" fill="#9a865c" stroke="#3c3527" stroke-width="5"/>
 <path d="M164 398V240q0-41 44-41h110v199z" fill="url(#${p}weave)"/>
 <rect x="345" y="214" width="136" height="68" rx="5" fill="#e3d3a5" stroke="#392f23" stroke-width="6"/>
 <path d="M356 246h115" stroke="#77633d" stroke-width="2"/>
 ${Array.from({length:10},(_,i)=>`<path d="M${360+i*12} 229v${i%3?9:16}" stroke="#756342" stroke-width="2"/>`).join('')}
 <path d="M422 220v49" stroke="#9d4e32" stroke-width="3"/>
 <circle cx="374" cy="350" r="27" fill="${gold}" stroke="#3d3022" stroke-width="5"/><circle cx="450" cy="350" r="27" fill="${gold}" stroke="#3d3022" stroke-width="5"/>
 <circle cx="374" cy="350" r="18" fill="#4e3929"/><circle cx="450" cy="350" r="18" fill="#4e3929"/>
 <path d="M374 350l-8-11M450 350l9-11" stroke="#d3b475" stroke-width="3"/>
 <circle cx="412" cy="307" r="5" fill="#efba64"/><path d="M152 437h40v12h-40zM449 437h40v12h-40z" fill="#493527"/>
 <g fill="none" stroke="#d5bc84" stroke-width="3" opacity=".5"><path d="M538 239q33 27 0 54M553 219q58 46 0 94M102 250q-24 20 0 40"/></g>`;
 if(id==='steam')return `${stars}<path d="M160 68h334v337H160z" fill="${wood}" stroke="#b89b65" stroke-width="5"/><path d="M177 86h300v300H177z" fill="${glass}"/>
 <circle cx="411" cy="143" r="32" fill="#e2d4aa" opacity=".6"/><path d="M177 277q70-85 140-15t160-15v139H177z" fill="#4d7973"/><path d="M177 320q80-55 150-12t150-11v89H177z" fill="#285451"/>
 <g fill="none" stroke="#e4ead5" stroke-width="3" opacity=".7"><path d="M246 296h151l-27 28h-95zM320 169v127M312 182l-55 96h55zM330 204l54 74h-54z"/></g>
 <path d="M98 515h249v31H98zM121 546v39M324 546v39" fill="${wood}" stroke="#302a24" stroke-width="3"/>
 <ellipse cx="235" cy="505" rx="100" ry="15" fill="#0a2227"/>
 <path d="M164 402q-25 52-8 87q57 37 123 0q17-34-8-87z" fill="${gold}" stroke="#695330" stroke-width="4"/>
 <path d="M270 421q26-1 43-32l22 4q-11 58-57 72" fill="${gold}" stroke="#695330" stroke-width="4"/>
 <path d="M163 428q-39-50-16-72q17-15 35 7" fill="none" stroke="#334445" stroke-width="13"/>
 <path d="M172 402q47-20 93 0z" fill="#d7bd82" stroke="#695330" stroke-width="3"/><path d="M211 384h24v14h-24z" fill="#695330"/>
 <g fill="none" stroke="#d7e4d5" stroke-linecap="round"><path d="M322 375q-29-41 2-72t-9-72" stroke-width="17" opacity=".12"/><path d="M307 369q-19-35 10-62t-6-69" stroke-width="5" opacity=".3"/></g>`;
 if(id==='mirror')return `${stars}${wall}<path d="M94 530h450v22H94z" fill="${wood}"/>
 <g transform="rotate(-13 327 300)"><path d="M300 403v118q28 20 55 0V403" fill="${gold}" stroke="#5a4c35" stroke-width="5"/>
 <ellipse cx="327" cy="260" rx="124" ry="164" fill="${gold}" stroke="#765d37" stroke-width="5"/><ellipse cx="327" cy="260" rx="108" ry="146" fill="${glass}" stroke="#ead5a1" stroke-width="3"/>
 <ellipse cx="327" cy="260" rx="116" ry="156" fill="none" stroke="#635637" stroke-width="2"/>
 <path d="M258 260l132-99M258 300l132-99" stroke="#e6f4e8" stroke-width="18" opacity=".15"/>
 <path d="M275 304h105M281 321h91M288 338h77" stroke="#c1c6c5" stroke-width="4" opacity=".4"/>
 <path d="M310 445h34M310 487h34" stroke="#71583a" stroke-width="3"/>
 ${Array.from({length:16},(_,i)=>`<circle cx="327" cy="103" r="3" fill="#f2dca4" transform="rotate(${i*22.5} 327 260)"/>`).join('')}</g>
 <path d="M416 442l96 15-19 65-95-15z" fill="#d9cdb1" stroke="#ab966b" stroke-width="2"/><path d="M427 462l62 10M423 474l49 8M420 486l55 9" stroke="#6a7464" stroke-width="3"/>`;
 if(id==='frame')return `${stars}${wall}<path d="M177 147h312v340H177z" fill="#734f33" stroke="#bb995c" stroke-width="6"/><path d="M195 166h275v298H195z" fill="#122a2e"/>
 <path d="M197 294h270M197 423h270" stroke="#a47e4e" stroke-width="10"/>
 <path d="M287 373h108l-25 27h-65z" fill="#bb9060"/><path d="M339 321v52M332 327l-34 38h34z" stroke="#cfb781" fill="#c0c5ad" stroke-width="3"/>
 <path d="M281 190h109v75H281z" fill="#d5c3a0"/><path d="M296 210h80M296 226h63M296 242h71" stroke="#5a6e60" stroke-width="3"/>
 <g transform="rotate(-8 192 320)"><path d="M93 124l145 32v352L93 474z" fill="${wood}" stroke="#c6a064" stroke-width="6"/>
 <path d="M109 146l111 25v310l-111-23z" fill="#254c55"/><path d="M110 324l110 21v133l-110-23z" fill="#416a6d"/>
 <path d="M111 351l109 21M111 386l109 21M111 422l109 21" stroke="#a7c3ba" stroke-opacity=".4" stroke-width="3"/><circle cx="184" cy="235" r="26" fill="#d2c69e" opacity=".7"/></g>`;
 return `${stars}${wave}<path d="M105 169l421-25 27 340-422 30z" fill="#d7c8a6" stroke="#776749" stroke-width="5"/>
 <g fill="none" stroke="#8b9475" stroke-width="1" opacity=".5">${Array.from({length:7},(_,i)=>`<path d="M${147+i*54} 170l25 322M118 ${200+i*43}l413-26"/>`).join('')}</g>
 <path d="M171 267q45-90 104-49t64 64q28 40-23 72t-66 49q-49 16-78-36t-1-100M393 356q59-47 83-16t-17 66q-46 14-66-50" fill="#789482" stroke="#536f5c" stroke-width="3"/>
 <path d="M205 365q35-40 100-28t84-47" fill="none" stroke="#9b5b3f" stroke-width="4" stroke-dasharray="7 9"/>
 <g transform="translate(413 225)"><circle r="73" fill="${gold}" stroke="#5a5c42" stroke-width="4"/><circle r="60" fill="#e4d7b3" stroke="#8d8055" stroke-width="3"/>
 <path d="M0-52L13-11 45 0 12 12 0 51-12 12-47 0-12-12z" fill="#536f66"/><path d="M0-52v104M-47 0h92" stroke="#b6a374" stroke-width="2"/><circle r="6" fill="${gold}"/></g>
 <path d="M177 425h76l-16 22h-44z" fill="#66452d"/><path d="M212 374v51M205 382l-28 35h28z" fill="#ede3c8" stroke="#75674b" stroke-width="3"/>`;
}

export function discoveryCardSVG(id,{locked=false}={}){
 if(!DISCOVERY_IDS.includes(id))return '';
 const m=COLLECTIBLES[id],p=`gc${id}${++serial}`,n=String(DISCOVERY_IDS.indexOf(id)+1).padStart(2,'0');
 return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1120" viewBox="0 0 800 1120" role="img" aria-label="${escapeCardText(locked?'Undiscovered keepsake':m.title)}">
 <defs><linearGradient id="${p}gold" x2="1" y2="1"><stop stop-color="#775a31"/><stop offset=".25" stop-color="#e8cb86"/><stop offset=".5" stop-color="#ac844b"/><stop offset=".75" stop-color="#f6df9e"/><stop offset="1" stop-color="#a78049"/></linearGradient>
 <linearGradient id="${p}wood"><stop stop-color="#4a3023"/><stop offset=".22" stop-color="#a07847"/><stop offset=".48" stop-color="#67432c"/><stop offset=".76" stop-color="#997045"/><stop offset="1" stop-color="#422e24"/></linearGradient>
 <linearGradient id="${p}glass" x2=".8" y2="1"><stop stop-color="#183c48"/><stop offset=".48" stop-color="#91b6b2"/><stop offset=".51" stop-color="#aac8be"/><stop offset=".64" stop-color="#547c81"/><stop offset="1" stop-color="#17333e"/></linearGradient>
 <radialGradient id="${p}light"><stop stop-color="${m.accent}" stop-opacity=".24"/><stop offset="1" stop-color="#102b32" stop-opacity="0"/></radialGradient>
 <pattern id="${p}weave" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#776b4d"/><path d="M0 2h9M2 0v9M7 0v9" stroke="#c0b08a" stroke-width="1.5"/><path d="M0 7h9" stroke="#302e24" stroke-width="2"/></pattern>
 <clipPath id="${p}arch"><path d="M64 826V338Q64 178 400 176Q736 178 736 338V826Z"/></clipPath></defs>
 <rect width="800" height="1120" rx="30" fill="#102c32"/><rect x="15" y="15" width="770" height="1090" rx="20" fill="none" stroke="url(#${p}gold)" stroke-width="5"/>
 <rect x="29" y="29" width="742" height="1062" rx="12" fill="none" stroke="#9f8754" stroke-width="1"/>
 <g stroke="#d9bc7e" fill="none" stroke-width="2"><path d="M45 130V47h84M671 47h84v83M45 990v83h84M671 1073h84v-83"/><path d="M51 104l53-53M696 51l53 53M51 1016l53 53M696 1069l53-53"/></g>
 <text x="400" y="100" fill="#e9d59f" text-anchor="middle" font-family="Georgia,serif" font-size="29">The Keeper’s Gallery</text>
 <path d="M265 132h92m86 0h92M385 132l15-11 15 11-15 11z" stroke="#b69b66" fill="none" stroke-width="2"/>
 <g clip-path="url(#${p}arch)"><rect x="64" y="176" width="672" height="650" fill="#183e45"/><ellipse cx="400" cy="430" rx="395" ry="350" fill="url(#${p}light)"/>
 ${locked?`<g fill="none" stroke="#7a958d" stroke-width="3"><circle cx="400" cy="490" r="119"/><circle cx="400" cy="490" r="106"/><path d="M360 468v-28a40 40 0 0180 0v28M347 468h106v96H347z"/></g><text x="400" y="670" text-anchor="middle" fill="#c4d1be" font-family="Georgia,serif" font-size="28">A story still waiting</text>`:`<g transform="translate(80 210)">${scene(id,p)}</g>`}</g>
 <path d="M64 826V338Q64 178 400 176Q736 178 736 338V826Z" fill="none" stroke="url(#${p}gold)" stroke-width="3"/>
 <circle cx="400" cy="826" r="29" fill="#17383d" stroke="#c5a96b" stroke-width="2"/><text x="400" y="836" text-anchor="middle" font-family="Georgia,serif" font-size="25" fill="#e6ca87">${n}</text>
 <g fill="#f2e7cb" text-anchor="middle" font-family="Georgia,serif" font-size="45">${(locked?['Not yet','discovered']:m.lines).map((line,i)=>`<text x="400" y="${919+i*53}">${escapeCardText(line)}</text>`).join('')}</g>
 <text x="400" y="1024" text-anchor="middle" fill="#c3d0bf" font-family="Georgia,serif" font-size="22">${escapeCardText(locked?'Look at the ordinary things twice.':m.caption)}</text>
 <path d="M245 1054h310" stroke="#718c7f"/><text x="400" y="1080" text-anchor="middle" fill="#cfb77d" font-family="Georgia,serif" font-size="17">${locked?'The Gallery collection':`Keepsake ${n} of 06 · The Gallery collection`}</text></svg>`;
}

export function gallerySealSVG(){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220" width="200" height="220" role="img" aria-label="Complete Gallery collection seal"><path d="M58 130L43 215l57-33 57 33-15-85" fill="#628e83" stroke="#d9b76e" stroke-width="3"/><circle cx="100" cy="90" r="80" fill="#193f45" stroke="#d9b76e" stroke-width="6"/><circle cx="100" cy="90" r="67" fill="none" stroke="#9e895b" stroke-width="2"/><path d="M100 33l14 35 38 3-29 24 9 37-32-20-32 20 9-37-29-24 38-3z" fill="#d9b76e"/><text x="100" y="155" fill="#efdfb7" text-anchor="middle" font-family="Georgia,serif" font-size="16">Six stories found</text></svg>`;}
