// Add to the existing Sanctum Wall Register project. Uses its existing AUTH.
// doPost router: if (b && b.tab === 'rockRegister') return rockRegisterPost_(b);
// Separate storage: never append basement marks to the other registers.
var ROCK_REGISTER_TAB = 'Basement Visitors';
function rockRegisterJson_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
function rockRegisterValid_(mark) {
  return /^[A-Z]{2,3}$/.test(mark) && !('ASS FAG FUK FCK FUX FKU KKK NIG NGR CUM TIT SEX DIK DCK COK KOK PIS VAG HOE JIZ FAP KYS FU FK KY XX WTF'.split(' ').indexOf(mark) >= 0);
}
function rockRegisterPage_(sheet, before) {
  if (!sheet || sheet.getLastRow() < 2) return { ok:true, register:'basement-v1', entries:[], total:0, nextCursor:null };
  var rows = sheet.getRange(2,1,sheet.getLastRow()-1,4).getValues();
  var visible = [], total = 0;
  for (var i=rows.length-1;i>=0;i--) {
    var row = rows[i], number=i+2, mark=String(row[2]||'');
    if (row[3] || !rockRegisterValid_(mark)) continue;
    total++;
    if (!before || number < before) visible.push({ row:number, initials:mark });
  }
  var page=visible.slice(0,50);
  return { ok:true, register:'basement-v1', entries:page.map(function(r){return r.initials;}), total:total,
    nextCursor:visible.length>page.length ? String(page[page.length-1].row) : null };
}
function rockRegisterPost_(body) {
  if (!body || typeof AUTH !== 'string' || !AUTH || body.auth !== AUTH) return rockRegisterJson_({ok:false,reason:'forbidden'});
  if (body.action !== 'sign' && body.action !== 'list') return rockRegisterJson_({ok:false,reason:'bad_request'});
  var before=null;
  if (body.cursor != null) {
    if (!/^[2-9]\d*$|^1\d+$/.test(String(body.cursor)) || Number(body.cursor)>10000000) return rockRegisterJson_({ok:false,reason:'bad_page'});
    before=Number(body.cursor);
  }
  var ss=SpreadsheetApp.getActiveSpreadsheet(), sheet=ss.getSheetByName(ROCK_REGISTER_TAB);
  if (body.action === 'list') return rockRegisterJson_(rockRegisterPage_(sheet,before));
  // Distinct field prevents an old router from treating this as a wall carving.
  var mark=String(body.mark||''), key=String(body.entryId||'');
  if (!rockRegisterValid_(mark) || !/^[a-f0-9]{64}$/.test(key)) return rockRegisterJson_({ok:false,reason:'bad_request'});
  var lock=LockService.getScriptLock();
  if (!lock.tryLock(5000)) return rockRegisterJson_({ok:false,reason:'busy'});
  try {
    // Reacquire after the lock: another browser may have created the tab.
    sheet=ss.getSheetByName(ROCK_REGISTER_TAB);
    if (!sheet) { sheet=ss.insertSheet(ROCK_REGISTER_TAB);sheet.appendRow(['Timestamp','Entry id','Initials','Hidden']);sheet.setFrozenRows(1); }
    var rows=sheet.getLastRow()>1 ? sheet.getRange(2,1,sheet.getLastRow()-1,4).getValues() : [];
    for (var i=0;i<rows.length;i++) if(String(rows[i][1])===key) {
      var saved=String(rows[i][2]);
      if(!rockRegisterValid_(saved)) return rockRegisterJson_({ok:false,reason:'unavailable'});
      return rockRegisterJson_(Object.assign(rockRegisterPage_(sheet,null),{stored:true,storedInitials:saved,duplicate:true}));
    }
    // Daily service cap is global, not a stored network/browser address.
    var today=new Date().toISOString().slice(0,10), count=0;
    rows.forEach(function(r){var d=new Date(r[0]);if(!isNaN(d.getTime())&&d.toISOString().slice(0,10)===today)count++;});
    if(count>=500) return rockRegisterJson_({ok:false,reason:'slow_down'});
    sheet.appendRow([new Date().toISOString(),key,mark,'']);
    SpreadsheetApp.flush();
    return rockRegisterJson_(Object.assign(rockRegisterPage_(sheet,null),{stored:true,storedInitials:mark,duplicate:false}));
  } finally { lock.releaseLock(); }
}
