// Server-only relay. Browser IDs, relay authorization and sheet timestamps are
// never returned as public entries. Different visitors may share the same initials.
const initialPattern=/^[A-Z]{2,3}$/;
export function validRegisterCursor(value) {
  return value===null || (typeof value==='string' && /^(?:[2-9]\d*|1\d+)$/.test(value) && Number(value)<=10000000);
}
export function sanitizeRegisterPage(value, blocked) {
  if(!value || value.ok!==true || value.register!=='basement-v1' || !Array.isArray(value.entries) || value.entries.length>50
    || !Number.isSafeInteger(value.total) || value.total<value.entries.length || !validRegisterCursor(value.nextCursor)) throw new Error('Invalid register page');
  if(value.entries.some(mark=>typeof mark!=='string'||!initialPattern.test(mark)||blocked.has(mark)) || (value.nextCursor!==null&&!value.entries.length)) throw new Error('Invalid register initials');
  return {entries:value.entries.slice(),total:value.total,nextCursor:value.nextCursor};
}
export function createBasementRegister({hook,auth,blocked,fetcher=globalThis.fetch}) {
  return async function relay({action,entryId,initials,cursor=null}) {
    if(!hook || !auth) throw new Error('Register not configured');
    if(!validRegisterCursor(cursor)) throw new Error('Invalid register cursor');
    const response=await fetcher(hook,{method:'POST',redirect:'follow',headers:{'content-type':'application/json'},
      body:JSON.stringify({tab:'rockRegister',action,auth,...(action==='sign'?{entryId,mark:initials}:{}),cursor}),signal:AbortSignal.timeout(8000)});
    if(!response.ok) throw new Error('Register unavailable');
    const value=await response.json(), page=sanitizeRegisterPage(value,blocked);
    if(cursor!==null&&page.nextCursor!==null&&Number(page.nextCursor)>=Number(cursor))throw new Error('Nonadvancing register page');
    if(action==='sign') {
      if(value.stored!==true || typeof value.storedInitials!=='string' || !initialPattern.test(value.storedInitials) || blocked.has(value.storedInitials)) throw new Error('Signature not confirmed');
      return {...page,storedInitials:value.storedInitials};
    }
    return page;
  };
}
