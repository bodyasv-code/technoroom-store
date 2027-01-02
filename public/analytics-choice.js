export const CONSENT_KEY='technoroom-analytics-consent-v4';

export function analyticsChoice(win) {
  try {
    const current=win.localStorage.getItem(CONSENT_KEY);
    const data=JSON.parse(current || win.localStorage.getItem('technoroom-analytics-consent-v3')
      || win.localStorage.getItem('technoroom-analytics-consent-v2'));
    const age=Date.now()-data?.at;
    if(!Number.isFinite(data?.at)||age<0||age>=180*86400000)return null;
    // A previous opt-in did not cover internal search reports.
    if(data.choice==='denied')return 'denied';
    return current && data.choice==='granted' ? 'granted' : null;
  }catch{return null;}
}
