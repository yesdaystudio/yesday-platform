// Payment/account behavior must not depend on analytics availability or latency.
export async function runOptionalAnalytics(work,timeoutMs=1500) {
 let timer
 try {await Promise.race([Promise.resolve().then(work),new Promise(resolve=>{timer=setTimeout(resolve,timeoutMs)})])} catch {} finally {clearTimeout(timer)}
}
